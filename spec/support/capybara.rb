def blur
  page.find('body').click
end

# The value of a <select>. AngularJS gave its options values like
# 'string:swing' and 'number:16'; the React editor uses plain 'swing' and '16'.
def select_value(select)
  select.value.sub(/\A(string|number):/, '')
end

# Give the user a dialect, as if they'd set it on the dialect page. (Stubbing
# User#dialect wouldn't work when the server isn't this Ruby process.)
def give_dialect(user, dialect)
  dialect['moves'].each do |term, substitution|
    Idiom::Move.create!(user: user, term: term, substitution: substitution)
  end
  dialect['dancers'].each do |term, substitution|
    Idiom::Dancer.create!(user: user, term: term, substitution: substitution)
  end
end
