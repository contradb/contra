FactoryBot.define do
  factory :dancer_idiom, class: 'Idiom::Dancer' do
    type { 'Idiom::Dancer' }
    term { 'gentlespoons' }
    substitution { 'gents' }
  end
end
