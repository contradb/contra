FactoryBot.define do
  factory :move_idiom, class: 'Idiom::Move' do
    type { 'Idiom::Move' }
    term { 'gyre' }
    substitution { 'darcy' }
  end
end
