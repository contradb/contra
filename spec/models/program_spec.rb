require 'rails_helper'

describe Program, type: :model do
  describe 'factory' do
    it 'produces valid programs' do
      expect(FactoryBot.build(:program)).to be_valid
    end

    it ':dances transient attribute stuffs some dances into activities' do
      dance = FactoryBot.create(:dance)
      program = FactoryBot.create(:program, dances: [dance])
      expect(program.activities.length).to eq(1)
      expect(program.activities.first.dance.title).to eq(dance.title)
    end
  end

  describe 'validation' do
    it 'requires a title of 4..100 characters' do
      user = FactoryBot.create(:user)
      expect(Program.new(title: 'a' * 4, user: user)).to be_valid
      expect(Program.new(title: 'a' * 100, user: user)).to be_valid
      expect(Program.new(title: 'a' * 3, user: user)).to_not be_valid
      expect(Program.new(title: 'a' * 101, user: user)).to_not be_valid
    end
  end

  it 'returns all programs in case-insensitive alphabetical order' do
    titles = ["AAAA","BBBB","cccc","DDDD"]
    titles.each {|title| FactoryBot.create :program, title: title }
    expect(Program.all.pluck(:title)).to eq ["AAAA","BBBB","cccc","DDDD"]
  end

  describe "an individual program" do
    before (:each) do
      @program = FactoryBot.create(:program)
      expect(@program.activity_integrity?).to be true
    end
    after (:each) do
      expect(@program.activity_integrity?).to be true
    end

    it "starts with zero activities" do
      expect(@program.activities_length).to be == 0
    end

    it "sanity check append_new_activity & activities_length" do
      @program.append_new_activity(text: "a")
      @program.append_new_activity(text: "b")
      @program.append_new_activity(text: "c")

      expect(@program.activities_length).to be == 3
      expect(@program.activities_sorted.map(&:text)).to be == ["a","b","c"]
    end

    it "sorts activities by index" do
      @program.activities.create!(index: 2, text: "c")
      @program.activities.create!(index: 0, text: "a")
      @program.activities.create!(index: 1, text: "b")
      expect(@program.activities_sorted.map(&:text)).to eq(["a","b","c"])
    end

    it "reports broken integrity when indexes have a gap" do
      @program.activities.create!(index: 1, text: "b")
      expect(@program.activity_integrity?).to be(false)
      @program.reload
      @program.activities.first.update!(index: 0)
      expect(@program.activity_integrity?).to be(true)
    end

    it "rejects caller-supplied program and index attributes" do
      expect { @program.append_new_activity(program: @program) }
        .to raise_error('failed assertion')
      expect { @program.append_new_activity(index: 0) }
        .to raise_error('failed assertion')
    end

    it "can append a dance activity" do
      dance = FactoryBot.create(:dance)
      @program.append_new_activity(dance: dance)
      expect(@program.activities.first.dance).to eq(dance)
    end
  end

  describe '#activities_length' do
    it 'counts a gap as an activity' do
      program = FactoryBot.create(:program)
      program.activities.create!(index: 0, text: "a")
      program.activities.create!(index: 2, text: "c")
      expect(program.activities_length).to eq(3)
    end

    it 'is zero for a program with no activities' do
      expect(FactoryBot.create(:program).activities_length).to eq(0)
    end
  end

  describe 'resource limits' do
    it 'rejects more than MAX_ACTIVITIES activities' do
      program = FactoryGirl.build(:program)
      (Program::MAX_ACTIVITIES + 1).times {|i| program.activities.build(index: i, text: "activity #{i}")}
      expect(program).not_to be_valid
      expect(program.errors[:activities]).to be_present
    end

    it 'accepts MAX_ACTIVITIES activities' do
      program = FactoryGirl.build(:program)
      Program::MAX_ACTIVITIES.times {|i| program.activities.build(index: i, text: "activity #{i}")}
      expect(program).to be_valid
    end

    it 'rejects activity text over TEXT_MAX_LENGTH' do
      activity = Activity.new(program: FactoryGirl.create(:program), index: 0,
                              text: 'x' * (Activity::TEXT_MAX_LENGTH + 1))
      expect(activity).not_to be_valid
      expect(activity.errors[:text]).to be_present
    end

    it 'refuses to append activities past the limit' do
      program = FactoryGirl.create(:program)
      allow(program.activities).to receive(:count).and_return(Program::MAX_ACTIVITIES)
      expect { program.append_new_activity(text: 'one too many') }
        .to raise_error(ActiveRecord::RecordInvalid)
    end
  end

  it '#destroy also destroys activities but not dances' do
    user = FactoryBot.create(:user)
    dance = FactoryBot.create(:dance, user: user)
    program = FactoryBot.create(:program, dances: [dance], user: user)
    activity = program.activities.first
    program.destroy!
    expect(Dance.find_by(id: dance.id)).to be_a(Dance)
    expect(Activity.find_by(id: activity.id)).to be(nil)
  end
end
