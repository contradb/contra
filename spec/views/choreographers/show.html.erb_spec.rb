require 'rails_helper'

RSpec.describe "choreographers/show", type: :view do
  before(:each) do
    @choreographer = build_stubbed(:choreographer, name: "Wombat Fugliuus")
    @dances = [build_stubbed(:dance, title: "Robot Roll Call")]
  end

  it "renders name" do
    render
    expect(rendered).to match(@choreographer.name)
    @dances.each do |dance|
      expect(rendered).to match(dance.title)
    end
  end

  it "opens the external website without giving it window.opener access" do
    @choreographer = build_stubbed(:friendly_choreographer)
    render
    expect(rendered).to have_selector(
      "a[href='#{@choreographer.website_url}'][target='_blank'][rel='noopener noreferrer']"
    )
  end
end
