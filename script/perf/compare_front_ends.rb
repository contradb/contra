#!/usr/bin/env ruby
# frozen_string_literal: true

# Side-by-side page performance for two running ContraDB builds.
#
#   PERF_OLD_URL=http://old.localhost:3001 \
#   PERF_NEW_URL=http://new.localhost:3000 \
#   PERF_HOST_RULES="MAP old.localhost 172.18.0.5, MAP new.localhost 172.18.0.4" \
#   PERF_EMAIL=admin@contradb.local PERF_PASSWORD=... \
#   bundle exec ruby script/perf/compare_front_ends.rb
#
# Both apps must point at the same seeded database. See script/perf/README.md
# for the Docker recipe and the measurement caveats.

require 'fileutils'
require 'json'
require 'selenium-webdriver'

OLD_URL = ENV.fetch('PERF_OLD_URL', 'http://localhost:3001')
NEW_URL = ENV.fetch('PERF_NEW_URL', 'http://localhost:3000')
EMAIL = ENV['PERF_EMAIL']
PASSWORD = ENV['PERF_PASSWORD']
REPS = Integer(ENV.fetch('PERF_REPS', '5'))
HOST_RULES = ENV['PERF_HOST_RULES']
OUT = ENV.fetch('PERF_OUT', 'tmp/perf_result.json')
MARKDOWN_OUT = ENV['PERF_MARKDOWN_OUT']
SKIP_LOGIN = ENV['PERF_SKIP_LOGIN'] == '1'

PAGES = {
  'search' => '/',
  'dance show' => '/dances/1',
  'program show' => '/programs/1',
  'program edit' => '/programs/1/edit',
  'figures' => '/figures',
  'dance edit' => '/dances/1/edit',
  'dialect' => '/dialect',
}.freeze

# The old baseline (a87d6d20) throws before painting its dance editor and
# dialect page, so timing those pages would flatter it. They stay in the
# payload table; override this list when comparing two working builds.
RUNTIME_PAGES = ENV
                 .fetch('PERF_RUNTIME_PAGES', 'search,dance show,program show,program edit,figures')
                 .split(',').map(&:strip).reject(&:empty?)

unknown_pages = RUNTIME_PAGES - PAGES.keys
abort "Unknown PERF_RUNTIME_PAGES: #{unknown_pages.join(', ')}" unless unknown_pages.empty?
abort 'Set PERF_EMAIL and PERF_PASSWORD, or PERF_SKIP_LOGIN=1 for public pages.' if !SKIP_LOGIN && (!EMAIL || !PASSWORD)

INIT_SCRIPT = <<~JS
  window.__perf = { lcp: 0, tbt: 0, cls: 0, longTasks: [] };
  try {
    new PerformanceObserver(function (list) {
      list.getEntries().forEach(function (entry) { window.__perf.lcp = entry.startTime; });
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch (error) {}
  try {
    new PerformanceObserver(function (list) {
      list.getEntries().forEach(function (entry) {
        window.__perf.longTasks.push(entry.duration);
        if (entry.duration > 50) window.__perf.tbt += entry.duration - 50;
      });
    }).observe({ type: 'longtask', buffered: true });
  } catch (error) {}
  try {
    new PerformanceObserver(function (list) {
      list.getEntries().forEach(function (entry) {
        if (!entry.hadRecentInput) window.__perf.cls += entry.value;
      });
    }).observe({ type: 'layout-shift', buffered: true });
  } catch (error) {}
JS

METRICS_JS = <<~JS
  const nav = performance.getEntriesByType('navigation')[0] || {};
  const resources = performance.getEntriesByType('resource');
  const sum = function (items, value) {
    return items.reduce(function (total, item) { return total + (value(item) || 0); }, 0);
  };
  const isScript = function (resource) { return resource.name.split('?')[0].endsWith('.js'); };
  const isCss = function (resource) { return resource.name.split('?')[0].endsWith('.css'); };
  const paint = performance.getEntriesByName('first-contentful-paint')[0] || {};
  return {
    ttfb: Math.round(nav.responseStart || 0),
    dcl: Math.round(nav.domContentLoadedEventEnd || 0),
    load: Math.round(nav.loadEventEnd || 0),
    fcp: Math.round(paint.startTime || 0),
    lcp: Math.round(window.__perf.lcp || 0),
    tbt: Math.round(window.__perf.tbt || 0),
    longTasks: (window.__perf.longTasks || []).length,
    cls: Math.round((window.__perf.cls || 0) * 1000) / 1000,
    requests: resources.length + 1,
    transferBytes: (nav.transferSize || 0) + sum(resources, function (r) { return r.transferSize; }),
    decodedBytes: (nav.decodedBodySize || 0) + sum(resources, function (r) { return r.decodedBodySize; }),
    scriptBytes: sum(resources.filter(isScript), function (r) { return r.transferSize; }),
    cssBytes: sum(resources.filter(isCss), function (r) { return r.transferSize; }),
    domNodes: document.getElementsByTagName('*').length
  };
JS

NUMERIC = %w[
  ttfb dcl load fcp lcp tbt longTasks cls requests transferBytes
  decodedBytes scriptBytes cssBytes domNodes heapMB
].freeze

def driver
  options = Selenium::WebDriver::Chrome::Options.new
  options.add_argument('--headless=new')
  options.add_argument('--window-size=1440,900')
  options.add_argument('--no-sandbox')
  options.add_argument('--disable-dev-shm-usage')
  options.add_argument('--disable-gpu')
  options.add_argument("--host-resolver-rules=#{HOST_RULES}") if HOST_RULES
  Selenium::WebDriver.for(:chrome, options: options)
end

# Mid-range mobile, cold cache: 150 ms RTT, 1.6 Mbps down, 750 kbps up, 4x CPU.
def apply_profile(driver)
  driver.execute_cdp('Network.enable')
  driver.execute_cdp('Network.setCacheDisabled', cacheDisabled: true)
  driver.execute_cdp(
    'Network.emulateNetworkConditions',
    offline: false,
    latency: 150,
    downloadThroughput: 204_800,
    uploadThroughput: 93_750,
    connectionType: 'cellular3g'
  )
  driver.execute_cdp('Emulation.setCPUThrottlingRate', rate: 4)
  driver.execute_cdp('Page.addScriptToEvaluateOnNewDocument', source: INIT_SCRIPT)
end

def login(driver, base)
  driver.navigate.to("#{base}/users/sign_in")
  driver.find_element(id: 'user_email').send_keys(EMAIL)
  driver.find_element(id: 'user_password').send_keys(PASSWORD)
  driver.find_element(css: 'input[type=submit]').click
  Selenium::WebDriver::Wait.new(timeout: 60).until do
    driver.current_url !~ %r{/users/sign_in}
  end
end

def settle(driver)
  Selenium::WebDriver::Wait.new(timeout: 60).until do
    driver.execute_script('return document.readyState') == 'complete'
  end
  sleep 1.5
end

def measure(driver, base, path)
  driver.navigate.to("#{base}#{path}")
  settle(driver)
  page = driver.execute_script(METRICS_JS)
  heap = driver.execute_cdp('Runtime.getHeapUsage')
  page['heapMB'] = (heap['usedSize'] / 1_048_576.0).round(1)
  page
end

def median(values)
  sorted = values.sort
  size = sorted.length
  size.odd? ? sorted[size / 2] : (sorted[size / 2 - 1] + sorted[size / 2]) / 2.0
end

def profile(label, base)
  warn "== #{label}: #{base} =="
  browser = driver
  begin
    login(browser, base) unless SKIP_LOGIN
    apply_profile(browser)

    # Warm the Rails/Sprockets caches before recording anything.
    PAGES.each_value { |path| measure(browser, base, path) }

    payload = PAGES.to_h do |page, path|
      metrics = measure(browser, base, path)
      values = {
        'requests' => metrics['requests'],
        'transferKB' => (metrics['transferBytes'] / 1024.0).round(1),
        'jsKB' => (metrics['scriptBytes'] / 1024.0).round(1),
        'cssKB' => (metrics['cssBytes'] / 1024.0).round(1),
        'decodedKB' => (metrics['decodedBytes'] / 1024.0).round(1),
      }
      warn "  payload #{page}: total=#{values['transferKB']}KB js=#{values['jsKB']}KB " \
           "css=#{values['cssKB']}KB req=#{values['requests']}"
      [page, values]
    end

    runtime = RUNTIME_PAGES.to_h do |page|
      samples = Array.new(REPS) do |index|
        metrics = measure(browser, base, PAGES.fetch(page))
        warn "  #{page} run #{index + 1}: load=#{metrics['load']} fcp=#{metrics['fcp']} " \
             "lcp=#{metrics['lcp']} tbt=#{metrics['tbt']} dom=#{metrics['domNodes']} " \
             "heap=#{metrics['heapMB']}"
        metrics
      end
      medians = NUMERIC.to_h { |key| [key, median(samples.map { |sample| sample[key] })] }
      medians['heapMB'] = medians['heapMB'].round(1)
      medians['cls'] = medians['cls'].round(3)
      medians['runs'] = samples.length
      [page, medians]
    end

    { 'payload' => payload, 'runtime' => runtime }
  ensure
    browser&.quit
  end
end

def delta(old_value, new_value)
  return 'n/a' if old_value.nil? || new_value.nil? || old_value.zero?

  format('%+d%%', ((new_value - old_value) / old_value.to_f * 100).round)
end

def markdown(result)
  lines = []
  lines << '## Page weight (gzip transfer, cold cache)'
  lines << ''
  lines << '| Page | Old total | New total | Change | Old JS | New JS | Old req | New req |'
  lines << '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'
  result['old']['payload'].each_key do |page|
    old = result['old']['payload'][page]
    new = result['new']['payload'][page]
    lines << "| #{page} | #{old['transferKB']} KB | #{new['transferKB']} KB | " \
             "#{delta(old['transferKB'], new['transferKB'])} | #{old['jsKB']} KB | " \
             "#{new['jsKB']} KB | #{old['requests']} | #{new['requests']} |"
  end

  runs = result['old']['runtime'].values.first&.fetch('runs', 0) || 0
  if runs.positive?
    lines << ''
    lines << "## Runtime (median of #{runs}, Fast 3G + 4x CPU)"
    lines << ''
    lines << '| Page | FCP old | FCP new | LCP old | LCP new | Load old | Load new | Heap old | Heap new |'
    lines << '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'
  end
  result['old']['runtime'].each_key do |page|
    old = result['old']['runtime'][page]
    new = result['new']['runtime'][page]
    lines << "| #{page} | #{format_seconds(old['fcp'])} | #{format_seconds(new['fcp'])} | " \
             "#{format_seconds(old['lcp'])} | #{format_seconds(new['lcp'])} | " \
             "#{format_seconds(old['load'])} | #{format_seconds(new['load'])} | " \
             "#{old['heapMB']} MB | #{new['heapMB']} MB |"
  end
  lines.join("\n")
end

def format_seconds(milliseconds)
  format('%.2f s', milliseconds / 1000.0)
end

warn 'condition: Fast 3G (150 ms, 1.6/0.75 Mbps), 4x CPU, cache disabled, gzip recommended'

result = {
  'old' => profile('old', OLD_URL),
  'new' => profile('new', NEW_URL),
}

FileUtils.mkdir_p(File.dirname(OUT))
File.write(OUT, JSON.pretty_generate(result))
warn "wrote #{OUT}"

table = markdown(result)
puts table
if MARKDOWN_OUT
  FileUtils.mkdir_p(File.dirname(MARKDOWN_OUT))
  File.write(MARKDOWN_OUT, "#{table}\n")
  warn "wrote #{MARKDOWN_OUT}"
end
