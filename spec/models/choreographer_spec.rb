require 'rails_helper'

describe Choreographer do
  it "returns all choreographers in case-insensitive alphabetical order" do
    names = ["AAAA","BBBB","cccc","DDDD"]
    names.each {|name| FactoryGirl.create :choreographer, name: name }
    expect(Choreographer.all.pluck(:name)).to eq ["AAAA","BBBB","cccc","DDDD"]
  end

  describe 'validation' do
    it 'accepts names of 4 and 100 characters' do
      expect(FactoryGirl.build(:choreographer, name: 'a' * 4)).to be_valid
      expect(FactoryGirl.build(:choreographer, name: 'a' * 100)).to be_valid
    end

    it 'rejects names shorter than 4 or longer than 100 characters' do
      expect(FactoryGirl.build(:choreographer, name: 'a' * 3)).to_not be_valid
      expect(FactoryGirl.build(:choreographer, name: 'a' * 101)).to_not be_valid
    end
  end

  describe 'publish' do
    it 'exposes the four publish states' do
      expect(Choreographer.publishes).to eq({
        'never' => 0,
        'sometimes' => 5,
        'always' => 10,
        'deceased_and_unknown' => 9
      })
    end
  end

  context "website_label" do
    it "drops 'http://'" do
      website = "http://www.foo.com"
      choreographer = FactoryGirl.build_stubbed(:choreographer, website: String.new(website))
      expect(choreographer.website_label).to eq("www.foo.com")
      expect(choreographer.website).to eq(website)
    end

    it "drops 'https://'" do
      website = "https://www.foo.com"
      choreographer = FactoryGirl.build_stubbed(:choreographer, website: String.new(website))
      expect(choreographer.website_label).to eq("www.foo.com")
      expect(choreographer.website).to eq(website)
    end

    it "passes 'www.foo.com' intact" do
      website = "www.foo.com"
      choreographer = FactoryGirl.build_stubbed(:choreographer, website: String.new(website))
      expect(choreographer.website_label).to eq("www.foo.com")
      expect(choreographer.website).to eq(website)
    end
  end

  context "website_url" do
    it "passes 'http://www.foo.com'" do
      website = "http://www.foo.com"
      choreographer = FactoryGirl.build_stubbed(:choreographer, website: String.new(website))
      expect(choreographer.website_url).to eq(website)
    end

    it "passes 'https://www.foo.com'" do
      website = "https://www.foo.com"
      choreographer = FactoryGirl.build_stubbed(:choreographer, website: String.new(website))
      expect(choreographer.website_url).to eq(website)
    end

    it "adds 'http://' to 'www.foo.com'" do
      website = "www.foo.com"
      choreographer = FactoryGirl.build_stubbed(:choreographer, website: String.new(website))
      expect(choreographer.website_url).to eq("http://www.foo.com")
    end
  end

  describe '#destroy' do
    let!(:unknown) do
      choreographer = FactoryGirl.create(:choreographer, name: 'unknown')
      choreographer.update_column(:id, 1)
      choreographer
    end

    it 'moves its dances to the unknown choreographer' do
      choreographer = FactoryGirl.create(:choreographer, name: 'Bob Crawford')
      dance = FactoryGirl.create(:dance, choreographer: choreographer)

      choreographer.destroy!

      expect(dance.reload.choreographer_id).to eq(1)
    end

    it 'moves every one of its dances, not just the first' do
      choreographer = FactoryGirl.create(:choreographer, name: 'Bob Crawford')
      dances = 2.times.map do |i|
        FactoryGirl.create(:dance, choreographer: choreographer, title: "Dance #{i}")
      end

      choreographer.destroy!

      expect(dances.map { |dance| dance.reload.choreographer_id }).to eq([1, 1])
    end

    it 'can destroy the unknown choreographer without reattributing to itself' do
      dance = FactoryGirl.create(:dance, choreographer: unknown)

      expect { unknown.destroy! }.to change(Choreographer, :count).by(-1)
      expect(dance.reload.choreographer_id).to eq(1)
    end
  end
end
