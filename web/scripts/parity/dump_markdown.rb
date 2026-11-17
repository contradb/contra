# Records how the Rails app renders every piece of user-written markdown,
# so the Next.js app's renderer can be checked against it.
#
#   bin/rails runner web/scripts/parity/dump_markdown.rb OUT.json
#
# The output holds real dance text. Keep it out of git.
require 'jslibfigure'
require 'json'

out_path = ARGV[0] or abort 'usage: bin/rails runner dump_markdown.rb OUT.json'
helpers = ApplicationController.helpers
dialect = JSLibFigure.default_dialect

# dance notes and preambles: markdown, with the user's HTML let through
blocks = Dance.order(:id).flat_map do |dance|
  [[:notes, dance.notes], [:preamble, dance.preamble]].reject {|_, text| text.blank?}.map do |field, text|
    {
      'where' => "dance #{dance.id} #{field}",
      'text' => text,
      'html' => helpers.renderMarkdownHtmlOk(JSLibFigure.lingo_lines_markdown(JSLibFigure.string_in_dialect(text, dialect), dialect)),
    }
  end
end

# program activities: markdown with HTML escaped, rendered two ways
activities = Activity.where.not(text: [nil, '']).order(:id).map do |activity|
  {
    'where' => "activity #{activity.id}",
    'text' => activity.text,
    'html' => helpers.renderMarkdown(activity.text),
    'inline_no_links_html' => helpers.renderMarkdownInlineNoLinks(activity.text),
  }
end

File.write(out_path, JSON.generate('blocks' => blocks, 'activities' => activities))
puts "wrote #{blocks.length} dance texts and #{activities.length} activity texts to #{out_path}"
