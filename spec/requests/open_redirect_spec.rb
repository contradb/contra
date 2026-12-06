require 'rails_helper'

RSpec.describe "open redirect protection", type: :request do
  let(:external_referer) { "https://evil.example/phish" }

  describe "tag-without-login return path" do
    it "discards an external referer and returns to the root page after login" do
      user = FactoryGirl.create(:user)

      get "/tag-without-login", headers: {"Referer" => external_referer}
      expect(response).to redirect_to(new_user_session_path)

      post user_session_path, params: {user: {email: user.email, password: "12345678"}}
      expect(response).to redirect_to(root_path)
    end

    it "keeps a same-origin referer" do
      user = FactoryGirl.create(:user)
      dance = FactoryGirl.create(:dance)

      get "/tag-without-login", headers: {"Referer" => dance_url(dance)}
      expect(response).to redirect_to(new_user_session_path)

      post user_session_path, params: {user: {email: user.email, password: "12345678"}}
      expect(response).to redirect_to(dance_path(dance))
    end

    it "discards a protocol-relative referer" do
      user = FactoryGirl.create(:user)

      get "/tag-without-login", headers: {"Referer" => "//evil.example/phish"}
      post user_session_path, params: {user: {email: user.email, password: "12345678"}}

      expect(response).to redirect_to(root_path)
    end
  end

  describe "denied access" do
    it "does not redirect to an external referer" do
      dance = FactoryGirl.create(:dance, publish: :off)

      with_login do
        get dance_path(dance), headers: {"Referer" => external_referer}
        expect(response).to redirect_to(root_path)
      end
    end
  end

  describe "destroy redirects" do
    it "does not redirect to an external referer after destroying a dance" do
      with_login do |user|
        dance = FactoryGirl.create(:dance, user: user)

        delete dance_path(dance), headers: {"Referer" => external_referer}
        expect(response).to redirect_to(root_path)
      end
    end

    it "does not redirect to an external referer after destroying a program" do
      with_login do |user|
        program = FactoryGirl.create(:program, user: user)

        delete program_path(program), headers: {"Referer" => external_referer}
        expect(response).to redirect_to(root_path)
      end
    end
  end
end
