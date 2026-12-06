require 'rails_helper'

RSpec.describe "search admin flag", type: :request do
  def current_user_json
    html = Nokogiri::HTML(response.body)
    text = html.at_css("#current-user-json").text
    JSON.parse(text)
  end

  it "tells the search UI that an anonymous visitor is not an admin" do
    get search_path
    expect(current_user_json).to eq({"admin" => false})
  end

  it "tells the search UI that an ordinary user is not an admin" do
    with_login do
      get search_path
      expect(current_user_json).to eq({"admin" => false})
    end
  end

  it "tells the search UI that an admin is an admin" do
    with_login(admin: true) do
      get search_path
      expect(current_user_json).to eq({"admin" => true})
    end
  end
end
