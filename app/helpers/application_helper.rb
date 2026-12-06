class LinkStripper < Redcarpet::Render::HTML
  def link(link, title, content)
    content
  end
end


module ApplicationHelper
  MARKDOWN_OPTS = {escape_html: true, safe_links_only: true, hard_wrap: true}
  RENDER_OPTS = {autolink: true,  strikethrough: true}
  # renderMarkdownHtmlOk has to let some HTML through because the lingo-line
  # highlighter (JSLibFigure.lingo_lines_markdown) emits <u> and <s>, and
  # Redcarpet emits the rest of these tags for normal Markdown. Anything that
  # can run script or restyle the page (script/style/iframe/object/form tags,
  # on* handlers, javascript: URLs, class/style attributes) is stripped, so a
  # stored note or preamble cannot attack the people who read it.
  MARKDOWN_HTML_ALLOWED_TAGS = %w[
    a b blockquote br code del div em h1 h2 h3 h4 h5 h6 hr i img ins kbd li
    mark ol p pre q s samp small span strike strong sub sup table tbody td
    tfoot th thead time tr tt u ul var
  ].freeze
  MARKDOWN_HTML_ALLOWED_ATTRIBUTES = %w[alt href src title].freeze
  @@markdown =
    Redcarpet::Markdown.new(Redcarpet::Render::HTML.new(MARKDOWN_OPTS), RENDER_OPTS)
  @@markdown_html_ok =
    Redcarpet::Markdown.new(Redcarpet::Render::HTML.new(MARKDOWN_OPTS.merge(escape_html: false)), RENDER_OPTS)
  @@markdown_no_links =
    Redcarpet::Markdown.new(LinkStripper.new(MARKDOWN_OPTS), RENDER_OPTS.merge(autolink: false))


  def renderMarkdown(txt)
    ("<div class='contra-markdown-block'>"+@@markdown.render(txt)+"</div>").html_safe
  end

  def renderMarkdownHtmlOk(txt)
    safe_html = sanitize(@@markdown_html_ok.render(txt),
                         tags: MARKDOWN_HTML_ALLOWED_TAGS,
                         attributes: MARKDOWN_HTML_ALLOWED_ATTRIBUTES)
    content_tag(:div, safe_html, class: 'contra-markdown-block')
  end

  def renderMarkdownInline(txt)
    ("<span class='contra-markdown-inline'>"+@@markdown.render(txt)+"</span>").html_safe
  end

  def renderMarkdownInlineNoLinks(txt)
    ("<span class='contra-markdown-inline'>"+@@markdown_no_links.render(txt)+"</span>").html_safe
  end


  def guess_title_text(controller_name)
    looking_at_name = ActiveSupport::Inflector.singularize controller_name.to_s
    return "Contra" if looking_at_name.blank?

    # Read the view's instance variables directly. This used to be
    # eval("@titlebar || @#{looking_at_name}"), which made controller_name a
    # code-injection primitive; instance_variable_get cannot execute anything.
    looking_at = begin
                   instance_variable_get("@titlebar") ||
                     instance_variable_get("@#{looking_at_name}")
                 rescue NameError
                   return "Contra"
                 end
    if looking_at.respond_to?(:name) && looking_at.name.present?
      "#{looking_at.name} | #{looking_at_name.capitalize} | Contra"
    elsif looking_at.respond_to?(:title) && looking_at.title.present?
      "#{looking_at.title} | #{looking_at_name.capitalize} | Contra"
    elsif looking_at.is_a? String
      "#{looking_at} | #{looking_at_name.capitalize} | Contra"
    else
      "#{looking_at_name.capitalize} | Contra"
    end
  end

  def conditional_classes(test:, thens:, elses: nil, always: nil)
    if test
      always ? "#{always} #{thens}" : thens
    elsif elses
      always ? "#{always} #{elses}" : elses
    else
      always || ''
    end
  end
end
