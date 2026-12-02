require 'rails_helper'

describe Activity do
  it 'has a valid factory' do
    expect(FactoryGirl.build(:activity, index: 0)).to be_valid
  end

  it 'requires a program' do
    activity = FactoryGirl.build(:activity, index: 0, program: nil)
    expect(activity).to_not be_valid
    expect(activity.errors[:program]).to be_present
  end

  it 'allows an announcement with no dance' do
    expect(FactoryGirl.build(:activity, index: 0, dance: nil, text: 'break')).to be_valid
  end

  it 'can attach a dance' do
    dance = FactoryGirl.create(:dance)
    expect(FactoryGirl.build(:activity, index: 0, dance: dance)).to be_valid
  end

  it 'is the inverse of Program#activities' do
    program = FactoryGirl.create(:program)
    activity = program.activities.create!(index: 0, text: 'hello')

    expect(activity.program).to eq(program)
    expect(program.activities).to include(activity)
  end
end
