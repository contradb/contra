require 'rails_helper'

describe DancesHelper, type: :helper do
  describe 'conditional_classes' do
    it { expect(helper.conditional_classes(test: true, thens: 'extra', always: 'base')).to eq('base extra') }
    it { expect(helper.conditional_classes(test: false, thens: 'extra', always: 'base')).to eq('base') }
    it { expect(helper.conditional_classes(test: true, thens: 'extra', elses: 'else', always: 'base')).to eq('base extra') }
    it { expect(helper.conditional_classes(test: false, thens: 'extra', elses: 'else', always: 'base')).to eq('base else') }
    it { expect(helper.conditional_classes(test: true, thens: 'extra')).to eq('extra') }
    it { expect(helper.conditional_classes(test: false, thens: 'extra')).to eq('') }
  end

  describe 'guess_title_text' do
    it 'prefers @titlebar' do
      helper.instance_variable_set(:@titlebar, 'Custom Title')
      helper.instance_variable_set(:@dance, FactoryGirl.build(:dance, title: 'Other'))
      expect(helper.guess_title_text('dances')).to eq('Custom Title | Dance | Contra')
    end

    it 'uses the singularized controller instance variable' do
      helper.instance_variable_set(:@dance, FactoryGirl.build(:dance, title: 'My Dance'))
      expect(helper.guess_title_text('dances')).to eq('My Dance | Dance | Contra')
    end

    it 'uses a string instance variable' do
      helper.instance_variable_set(:@figure, 'swing')
      expect(helper.guess_title_text('figures')).to eq('swing | Figure | Contra')
    end

    it 'falls back when no instance variable is set' do
      expect(helper.guess_title_text('dances')).to eq('Dance | Contra')
    end

    it 'does not evaluate the controller name as code' do
      expect(helper.guess_title_text("not a controller")).to eq('Contra')
      expect(helper.guess_title_text("dance') || system('id")).to eq('Contra')
    end
  end
end
