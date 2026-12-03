# Chrome 158 rejects the wildcard origin that Capybara <= 3.40 sends to
# Storage.clearDataForOrigin during Capybara.reset_sessions! (capybara#2865).
# Clear cookies without an origin, then clear the app server's storage using its
# real origin. Remove this once Capybara ships a release with the fix.
require 'capybara/selenium/driver_specializations/chrome_driver'

module ClearStorageWithoutWildcardOrigin
  private

  def execute_cdp(cmd, params = {})
    return super unless cmd == 'Storage.clearDataForOrigin' && params[:origin] == '*'

    types = params[:storageTypes].to_s.split(',')
    super('Network.clearBrowserCookies') if types.delete('cookies')

    origin = Capybara.current_session.server&.base_url
    if origin && types.any?
      super(cmd, params.merge(origin: origin, storageTypes: types.join(',')))
    end
  end
end

if Gem.loaded_specs['capybara'].version <= Gem::Version.new('3.40.0')
  Capybara::Selenium::Driver::ChromeDriver.prepend(ClearStorageWithoutWildcardOrigin)
end
