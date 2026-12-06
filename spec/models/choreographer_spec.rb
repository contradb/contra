require 'rails_helper'

describe Choreographer do
  it "returns all choreographers in case-insensitive alphabetical order" do
    names = ["AAAA","BBBB","cccc","DDDD"]
    names.each {|name| FactoryGirl.create :choreographer, name: name }
    expect(Choreographer.all.pluck(:name)).to eq ["AAAA","BBBB","cccc","DDDD"]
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

  describe "the unknown choreographer" do
    it "cannot be destroyed" do
      # Advance the id sequence before forcing the sentinel id, so later
      # inserts cannot collide with the explicit id below.
      FactoryGirl.create(:choreographer).delete
      unknown = Choreographer.create!(id: 1, name: 'unknown')
      dance = FactoryGirl.create(:dance, choreographer: unknown)

      expect(unknown.destroy).to eq(false)
      expect(unknown.errors.full_messages.to_sentence).to match(/unknown choreographer cannot be destroyed/i)
      expect(Choreographer.exists?(1)).to eq(true)
      expect(dance.reload.choreographer_id).to eq(1)
    end
  end
end
