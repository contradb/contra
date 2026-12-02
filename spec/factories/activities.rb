FactoryBot.define do
  factory :activity do
    index { 0 }
    program
    dance { nil }
    sequence(:text){|n| 'announcement #' + (n+1).to_s }
  end
end
