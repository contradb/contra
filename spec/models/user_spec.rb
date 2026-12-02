require 'rails_helper'

describe User do
  describe 'validation' do
    it 'works' do
      expect(FactoryGirl.build(:user)).to be_valid
    end

    it 'does not allow slashes' do
      expect(FactoryGirl.build(:user, name: 'https://spam.com')).to_not be_valid
    end

    it 'accepts names of 4 and 100 characters' do
      expect(FactoryGirl.build(:user, name: 'a' * 4)).to be_valid
      expect(FactoryGirl.build(:user, name: 'a' * 100)).to be_valid
    end

    it 'rejects names shorter than 4 or longer than 100 characters' do
      expect(FactoryGirl.build(:user, name: 'a' * 3)).to_not be_valid
      expect(FactoryGirl.build(:user, name: 'a' * 101)).to_not be_valid
    end
  end

  describe 'moderation' do
    it 'defaults to unknown' do
      user = FactoryGirl.create(:user)
      expect(user.moderation).to eq('unknown')
      expect(user.moderation_unknown?).to be(true)
      expect(user.moderation_owner?).to be(false)
    end
  end

  it '#obfuscated_name shortens lowercase runs' do
    expect(FactoryGirl.build(:user, name: 'abcdef').obfuscated_name).to eq('be')
  end

  describe '#destroy_if_deadbeat' do
    it 'destroys a user with no dances, programs, idioms or tags' do
      user = FactoryGirl.create(:user)
      expect { user.destroy_if_deadbeat }.to change(User, :count).by(-1)
    end

    it 'keeps a user who has a dance' do
      user = FactoryGirl.create(:user)
      FactoryGirl.create(:dance, user: user)
      expect { user.destroy_if_deadbeat }.to_not change(User, :count)
    end

    it 'keeps a user who has a program' do
      user = FactoryGirl.create(:user)
      FactoryGirl.create(:program, user: user)
      expect { user.destroy_if_deadbeat }.to_not change(User, :count)
    end

    it 'keeps a user who has an idiom' do
      user = FactoryGirl.create(:user)
      user.idioms.create!(FactoryGirl.attributes_for(:move_idiom))
      expect { user.destroy_if_deadbeat }.to_not change(User, :count)
    end

    it 'keeps a user who has tagged a dance' do
      user = FactoryGirl.create(:user)
      FactoryGirl.create(:dut, user: user)
      expect { user.destroy_if_deadbeat }.to_not change(User, :count)
    end
  end

  it '#dialect returns empty maps when the user has no idioms' do
    expect(FactoryGirl.create(:user).dialect).to eq({'moves' => {}, 'dancers' => {}})
  end

  it '#dialect' do
    user = FactoryGirl.build(:user)
    user.idioms.build(FactoryGirl.attributes_for(:move_idiom, term: 'gyre', substitution: 'darcy'))
    user.idioms.build(FactoryGirl.attributes_for(:move_idiom, term: 'meltdown swing', substitution: 'gyre meltdown'))
    user.idioms.build(FactoryGirl.attributes_for(:dancer_idiom, term: 'ladles', substitution: 'ravens'))
    user.idioms.build(FactoryGirl.attributes_for(:dancer_idiom, term: 'gentlespoons', substitution: 'larks'))
    dialect = user.dialect
    expect(dialect.length).to eq(2)
    expect(dialect['dancers'].length).to eq(2)
    expect(dialect['dancers']['ladles']).to eq('ravens')
    expect(dialect['dancers']['gentlespoons']).to eq('larks')
    expect(dialect['moves'].length).to eq(2)
    expect(dialect['moves']['gyre']).to eq('darcy')
    expect(dialect['moves']['meltdown swing']).to eq('gyre meltdown')
  end

  describe 'idioms' do
    describe 'relationship' do
      it 'exists' do
        expect(FactoryGirl.build(:user).idioms).to eq([])
      end

      it 'dependant destroy works' do
        user = FactoryGirl.create(:user)
        idiom = user.idioms.create(FactoryGirl.attributes_for(:move_idiom))
        user.destroy!
        expect(Idiom::Idiom.find_by(id: idiom.id)).to eq(nil)
        expect(Idiom::Move.find_by(id: idiom.id)).to eq(nil)
      end
    end
  end

  describe 'dependant destruction' do
    it 'destroys the user\'s dances' do
      user = FactoryGirl.create(:user)
      FactoryGirl.create(:dance, user: user)
      expect { user.destroy! }.to change(Dance, :count).by(-1)
    end

    it 'destroys the user\'s programs' do
      user = FactoryGirl.create(:user)
      FactoryGirl.create(:program, user: user)
      expect { user.destroy! }.to change(Program, :count).by(-1)
    end

    it 'destroys the user\'s duts' do
      user = FactoryGirl.create(:user)
      FactoryGirl.create(:dut, user: user)
      expect { user.destroy! }.to change(Dut, :count).by(-1)
    end
  end

  describe 'tags' do
    let (:dut) {FactoryGirl.create(:dut)}
    it '#duts association' do
      expect(dut.user.duts.to_a).to eq([dut])
    end
  end
end
