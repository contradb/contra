# Records what the Rails app's copy of libfigure says about every dance in
# the database, so the Next.js copy can be checked against it.
#
#   bin/rails runner web/scripts/parity/dump_libfigure.rb OUT.json
#
# The output holds real dance text. Keep it out of git.
require 'jslibfigure'
require 'json'

out_path = ARGV[0] or abort 'usage: bin/rails runner dump_libfigure.rb OUT.json'

def attempt
  yield
rescue => e
  "ERROR: #{e.message.lines.first.to_s.strip}"
end

busiest_user = User.joins(:idioms).group('users.id').order(Arel.sql('count(*) desc')).first
dialects = {
  'default' => JSLibFigure.default_dialect,
  'test' => JSLibFigure.test_dialect,
  'shoulder_round' => JSLibFigure.shoulder_round_dialect,
  'busiest_user' => busiest_user ? busiest_user.dialect : JSLibFigure.default_dialect,
}

moves = JSLibFigure.moves
global = {
  'moves' => moves,
  'dancers' => JSLibFigure.dancers,
  'wrist_grips' => JSLibFigure.wrist_grips,
  'per_move' => moves.map do |move|
    [move, {
       'de_alias_move' => attempt { JSLibFigure.de_alias_move(move) },
       'aliases' => attempt { JSLibFigure.aliases(move) },
       'alias_filter' => attempt { JSLibFigure.alias_filter(move) },
       'related_moves' => attempt { JSLibFigure.related_moves(move) },
       'angles_for_move' => attempt { JSLibFigure.angles_for_move(move) },
       'formal_parameters' => attempt { JSLibFigure.formal_parameters(move) },
       'slug' => JSLibFigure.slugify_move(move),
     }]
  end.to_h,
  'degrees_to_words' => [90, 180, 270, 360, 450, 540, 630, 720, 810, 900].map do |degrees|
    [degrees, [JSLibFigure.degrees_to_words(degrees)] + moves.map {|move| JSLibFigure.degrees_to_words(degrees, move)}]
  end.to_h,
  'hey_length_meet_times' => ['full', 'half', 'less than half', 'between half and full', 'ladles%%1', 'ladles%%2', 'gentlespoons%%2', 'neighbors%%1'].map do |hey_length|
    [hey_length, attempt { JSLibFigure.hey_length_meet_times(hey_length) }]
  end.to_h,
  'per_dialect' => dialects.map do |name, dialect|
    [name, {
       'dialect' => dialect,
       'move_terms_and_substitutions' => JSLibFigure.move_terms_and_substitutions(dialect),
       'move_substitution' => moves.map {|move| JSLibFigure.move_substitution(move, dialect)},
     }]
  end.to_h,
}

dances = Dance.order(:id).map do |dance|
  figures = dance.figures
  {
    'id' => dance.id,
    'figures' => figures,
    'hook' => dance.hook,
    'preamble' => dance.preamble,
    'notes' => dance.notes,
    'aliases' => attempt { dance.aliases },
    'beats' => figures.map {|f| attempt { JSLibFigure.beats(f) }},
    'good_beats' => figures.map {|f| attempt { JSLibFigure.good_beats?(f) }},
    'per_dialect' => dialects.map do |name, dialect|
      dialect_for_figures = attempt { JSLibFigure.dialect_for_figures(dialect, figures) }
      [name, {
         'dialect_for_figures' => dialect_for_figures,
         'html' => figures.map {|f| attempt { JSLibFigure.figure_to_html(f, dialect_for_figures) }},
         'unsafe_text' => figures.map {|f| attempt { JSLibFigure.figure_to_unsafe_text(f, dialect) }},
         'safe_text' => figures.map {|f| attempt { JSLibFigure.figure_to_safe_text(f, dialect) }},
         'hook' => attempt { JSLibFigure.string_in_dialect(dance.hook, dialect) },
         'preamble_markdown' => attempt { JSLibFigure.lingo_lines_markdown(JSLibFigure.string_in_dialect(dance.preamble, dialect), dialect) },
         'notes_markdown' => attempt { JSLibFigure.lingo_lines_markdown(JSLibFigure.string_in_dialect(dance.notes, dialect), dialect) },
         'notes_lingo_html' => attempt { JSLibFigure.lingo_lines_html(dance.notes, dialect) },
         'translated_figures' => figures.map {|f| attempt { JSLibFigure.figure_translate_text_into_dialect(f, dialect) }},
       }]
    end.to_h,
  }
end

File.write(out_path, JSON.generate('global' => global, 'dances' => dances))
puts "wrote #{dances.length} dances to #{out_path}"
