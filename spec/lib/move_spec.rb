require 'move'
require 'rails_helper'

RSpec.describe Move do
  let (:dialect) { JSLibFigure.default_dialect }

  describe '.coappearing_mdtab' do
    it 'finds the other moves in dances that contain the move' do
      dance = FactoryGirl.build(:box_the_gnat_contra)
      expected = {
        'allemande' => Set.new([dance]),
        'box the gnat' => Set.new([dance]),
        'chain' => Set.new([dance]),
        'right left through' => Set.new([dance]),
        'swat the flea' => Set.new([dance])
      }
      expect(Move.coappearing_mdtab([dance], 'swing', dialect)).to eq(expected)
    end

    it 'is empty when no dance contains the move' do
      expect(Move.coappearing_mdtab([FactoryGirl.build(:dance_with_zero_figures)], 'swing', dialect)).to eq({})
    end
  end

  describe ".mdtab" do
    it 'returns a hash' do
      expect(Move.mdtab([], dialect)).to eq({})
    end

    it 'hash maps moves to dances' do
      dance = FactoryGirl.build(:dance_with_a_swing)
      expect(Move.mdtab([dance], dialect)).to eq({'swing' => Set.new([dance])})
    end

    it 'works with larger numbers of dances and figures' do
      dance = FactoryGirl.build(:dance_with_a_swing)
      dance2 = FactoryGirl.build(:box_the_gnat_contra)
      index = Move.mdtab([dance,dance2], dialect)
      expect(index['swing']).to eq(Set.new([dance,dance2]))
      expect(index['box the gnat']).to eq(Set.new([dance2]))
      expect(index['long lines']).to be_blank
    end
  end

  describe ".following_mdtab" do
    it "works" do
      box_the_gnat = FactoryGirl.build(:box_the_gnat_contra)
      expected = {'allemande'=>Set.new([box_the_gnat]),
                  'right left through'=>Set.new([box_the_gnat])}
      expect(Move.following_mdtab([box_the_gnat], 'swing', dialect)).to eq(expected)
    end

    it "works off the end of the array" do
      dance = FactoryGirl.build(:dance)
      expected = {'slide along set'=>Set.new([dance]), 'swing'=>Set.new([dance])}
      expect(Move.following_mdtab([dance], 'circle', dialect)).to eq(expected)
    end

    it "works with two dances with partially overlapping moves" do
      call_me = FactoryGirl.build(:call_me)
      box_the_gnat = FactoryGirl.build(:box_the_gnat_contra)
      expected = {'allemande'=>Set.new([box_the_gnat]), 'right left through'=>Set.new([box_the_gnat, call_me]), 'circle'=>Set.new([call_me])}
      expect(Move.following_mdtab([box_the_gnat, call_me], 'swing', dialect)).to eq(expected)
    end
  end

  describe ".preceeding_mdtab" do
    it "works" do
      box_the_gnat = FactoryGirl.build(:box_the_gnat_contra)
      expected = {'swat the flea'=>Set.new([box_the_gnat]), 'allemande'=>Set.new([box_the_gnat])}
      expect(Move.preceeding_mdtab([box_the_gnat], 'swing', dialect)).to eq(expected)
    end

    it "works off the end of the array" do
      box_the_gnat = FactoryGirl.build(:box_the_gnat_contra)
      expected = {'chain'=>Set.new([box_the_gnat])}
      expect(Move.preceeding_mdtab([box_the_gnat], 'box the gnat', dialect)).to eq(expected)
    end

  end
end
