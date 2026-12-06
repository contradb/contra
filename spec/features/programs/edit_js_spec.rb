require "rails_helper"

describe "Editing programs", js: true do
  it "saves activity text through the React editor" do
    with_login do |user|
      program = FactoryBot.create(
        :program,
        user: user,
        dances: [FactoryBot.create(:box_the_gnat_contra)],
        text_activities: ["waltz"],
      )
      program.activities_sorted.each_with_index do |activity, index|
        activity.update!(index: index)
      end

      visit edit_program_path(program)
      expect(page).to have_css("#program-activities-root .activity-row")

      first_text = program.activities_sorted.first
      if first_text.text.present?
        fill_in "activivty-0-text", with: "changed note"
      else
        fill_in "activivty-1-text", with: "changed note"
      end
      click_button "Save Program"

      expect(page).to have_content("Program was successfully updated.")
      expect(Program.find(program.id).activities.map(&:text)).to include("changed note")
    end
  end
end
