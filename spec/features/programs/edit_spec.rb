# coding: utf-8
require 'rails_helper'

describe 'Editing programs', js: true do
  let(:user) {FactoryGirl.create(:user)}
  let(:box_the_gnat) {FactoryGirl.create(:box_the_gnat_contra)}
  let(:call_me) {FactoryGirl.create(:call_me)}
  let(:program) {FactoryGirl.create(:program, user: user, title: 'Friday Night', dances: [box_the_gnat, call_me], text_activities: ['waltz'])}

  def pick_dance(row, typed, label)
    find("#activivty-#{row}-dance_value").set(typed)
    find('.angucomplete-row', text: label).click
  end

  def tick(row)
    find("#activivty-#{row}-selected").click
  end

  def row_texts
    all('.activity-row').map do |row|
      [row.find('input.activity-dance').value, row.find('input[placeholder=Note]').value].reject(&:empty?).join(' / ')
    end
  end

  it 'makes a program of dances and notes' do
    box_the_gnat
    call_me
    with_login(user: user) do
      visit new_program_path
      fill_in 'program[title]', with: 'Saturday Dance'
      pick_dance(0, 'gnat', "#{box_the_gnat.title} by #{box_the_gnat.choreographer.name}")
      find('#activivty-1-text').set('break')
      pick_dance(2, 'call m', "#{call_me.title} by #{call_me.choreographer.name}")
      find('#activivty-2-text').set('last dance')
      click_button 'Save Program'

      expect(page).to have_content('Program was successfully created.')
      saved = Program.last
      expect(saved.title).to eq('Saturday Dance')
      expect(saved.user_id).to eq(user.id)
      expect(saved.activities_sorted.map {|a| [a.index, a.dance_id, a.text.presence]}).to eq([[0, box_the_gnat.id, nil],
                                                                                              [1, nil, 'break'],
                                                                                              [2, call_me.id, 'last dance']])
    end
  end

  it 'does not keep blank rows' do
    skip 'Rails saves the blank rows the editor starts with' unless ENV['APP_HOST']
    with_login(user: user) do
      visit new_program_path
      fill_in 'program[title]', with: 'Mostly Empty'
      find('#activivty-1-text').set('only this')
      click_button 'Save Program'

      expect(page).to have_content('Program was successfully created.')
      expect(Program.last.activities.map(&:text)).to eq(['only this'])
    end
  end

  it 'needs a long enough title, and keeps what was typed' do
    skip 'Rails loses the rows when a program fails to save' unless ENV['APP_HOST']
    box_the_gnat
    with_login(user: user) do
      visit new_program_path
      fill_in 'program[title]', with: 'abc'
      pick_dance(0, 'gnat', box_the_gnat.title)
      find('#activivty-1-text').set('waltz')
      click_button 'Save Program'

      expect(page).to have_content('Title is too short (minimum is 4 characters)')
      expect(find('#activivty-0-dance_value').value).to start_with(box_the_gnat.title)
      expect(find('#activivty-1-text').value).to eq('waltz')
      expect(Program.count).to eq(0)
    end
  end

  it 'shows the rows of an existing program' do
    with_login(user: user) do
      visit edit_program_path(program)
      expect(find('#program_title').value).to eq('Friday Night')
      expect(row_texts).to eq(["#{box_the_gnat.title} by #{box_the_gnat.choreographer.name}",
                               "#{call_me.title} by #{call_me.choreographer.name}",
                               'waltz'])
    end
  end

  it 'saves changes, replacing the old rows' do
    with_login(user: user) do
      visit edit_program_path(program)
      fill_in 'program[title]', with: 'Friday Night Fever'
      tick(0)
      accept_confirm('Delete 1 row?') { click_button 'delete selected' }
      click_button 'add row'
      find('#activivty-2-text').set('contra corners')
      click_button 'Save Program'

      expect(page).to have_content('Program was successfully updated.')
      program.reload
      expect(program.title).to eq('Friday Night Fever')
      expect(program.activities_sorted.map {|a| [a.dance_id, a.text.presence]}).to eq([[call_me.id, nil], [nil, 'waltz'], [nil, 'contra corners']])
    end
  end

  context 'ticked rows' do
    it 'move up and down, and to the top and bottom' do
      with_login(user: user) do
        visit edit_program_path(program)
        tick(1)
        click_button 'move up'
        expect(row_texts.map {|t| t.split(' by ').first}).to eq([call_me.title, box_the_gnat.title, 'waltz'])
        click_button 'move to bottom'
        expect(row_texts.map {|t| t.split(' by ').first}).to eq([box_the_gnat.title, 'waltz', call_me.title])
        click_button 'move to top'
        expect(row_texts.map {|t| t.split(' by ').first}).to eq([call_me.title, box_the_gnat.title, 'waltz'])
        click_button 'move down'
        expect(row_texts.map {|t| t.split(' by ').first}).to eq([box_the_gnat.title, call_me.title, 'waltz'])
      end
    end

    it 'select all and select none' do
      with_login(user: user) do
        visit edit_program_path(program)
        expect(page).to have_css('button[title="delete selected"][disabled]')
        click_button 'select all'
        expect(page).to have_css('.activity-checked', count: 3)
        expect(page).to_not have_css('button[title="delete selected"][disabled]')
        click_button 'select none'
        expect(page).to_not have_css('.activity-checked')
      end
    end
  end

  it 'refuses someone else' do
    with_login do
      visit edit_program_path(program)
      expect(page).to_not have_css('#program_title')
      expect(page).to have_content("You don't have access to that")
    end
  end

  it 'refuses a visitor who has not logged in' do
    visit edit_program_path(program)
    expect(page).to have_content('You need to sign in or sign up before continuing')
  end
end
