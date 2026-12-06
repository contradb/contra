require 'rails_helper'

RSpec.describe "signed_in cookie", type: :request do
  it "is signed rather than storing a role or a plain flag" do
    user = FactoryGirl.create(:user, admin: true)

    post user_session_path, params: {user: {email: user.email, password: "12345678"}}

    set_cookie = response.headers["Set-Cookie"]
    set_cookie = set_cookie.join("\n") if set_cookie.respond_to?(:join)
    signed_in_cookie = set_cookie.to_s.split("\n").map(&:strip).find do |cookie|
      cookie.start_with?("signed_in=")
    end
    expect(signed_in_cookie).to be_present

    value = signed_in_cookie.split(";").first.split("=", 2).last
    expect(value).to_not eq("admin")
    expect(value).to_not eq("user")
    expect(value).to_not eq("true")
    expect(value).to include("--") # ActiveSupport::MessageVerifier signature separator
  end
end
