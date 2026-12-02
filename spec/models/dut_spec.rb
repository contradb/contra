require 'rails_helper'

describe Dut do
  it 'has a valid factory' do
    expect(FactoryGirl.build(:dut)).to be_valid
  end

  it 'requires a dance, a user and a tag' do
    expect(FactoryGirl.build(:dut, dance: nil)).to_not be_valid
    expect(FactoryGirl.build(:dut, user: nil)).to_not be_valid
    expect(FactoryGirl.build(:dut, tag: nil)).to_not be_valid
  end

  describe 'uniqueness' do
    let(:dut) { FactoryGirl.create(:dut) }

    it 'rejects the same user tagging the same dance with the same tag twice' do
      duplicate = FactoryGirl.build(:dut, dance: dut.dance, user: dut.user, tag: dut.tag)
      expect(duplicate).to_not be_valid
      expect(duplicate.errors[:user]).to be_present
    end

    it 'allows the same user to use a different tag on the same dance' do
      other_tag = FactoryGirl.create(:tag)
      expect(FactoryGirl.build(:dut, dance: dut.dance, user: dut.user, tag: other_tag)).to be_valid
    end

    it 'allows the same user and tag on a different dance' do
      other_dance = FactoryGirl.create(:dance)
      expect(FactoryGirl.build(:dut, dance: other_dance, user: dut.user, tag: dut.tag)).to be_valid
    end

    it 'allows a different user to apply the same tag to the same dance' do
      other_user = FactoryGirl.create(:user)
      expect(FactoryGirl.build(:dut, dance: dut.dance, user: other_user, tag: dut.tag)).to be_valid
    end
  end

  describe 'dependent destruction' do
    it 'is destroyed with its dance' do
      dut = FactoryGirl.create(:dut)
      expect { dut.dance.destroy! }.to change(Dut, :count).by(-1)
    end

    it 'is destroyed with its user' do
      dut = FactoryGirl.create(:dut)
      expect { dut.user.destroy! }.to change(Dut, :count).by(-1)
    end

    it 'is destroyed with its tag' do
      dut = FactoryGirl.create(:dut)
      expect { dut.tag.destroy! }.to change(Dut, :count).by(-1)
    end
  end
end
