require 'rails_helper'

RSpec.describe "authentication hardening", type: :request do
  describe "account lockout" do
    it "locks the account after the configured number of failed sign-ins" do
      user = FactoryGirl.create(:user, password: "correct horse battery")

      Devise.maximum_attempts.times do
        post user_session_path, params: {user: {email: user.email, password: "wrong password"}}
      end

      expect(user.reload.access_locked?).to eq(true)

      # Devise renders the sign-in page again with a generic failure message;
      # with paranoid on, it does not disclose that the account is locked.
      post user_session_path, params: {user: {email: user.email, password: "correct horse battery"}}
      expect(response).to have_http_status(:ok)
      expect(response.body).to match(/Invalid Email or password|locked/i)
      expect(user.reload.access_locked?).to eq(true)
    end
  end

  describe "password reset" do
    it "answers the same way for known and unknown email addresses" do
      user = FactoryGirl.create(:user)

      post user_password_path, params: {user: {email: user.email}}
      known = [response.status, response.location, flash[:notice]]

      post user_password_path, params: {user: {email: "nobody-#{SecureRandom.hex(8)}@example.com"}}
      unknown = [response.status, response.location, flash[:notice]]

      expect(unknown).to eq(known)
    end
  end

  describe "rate limiting" do
    around do |example|
      original_store = Rack::Attack.cache.store
      Rack::Attack.cache.store = ActiveSupport::Cache::MemoryStore.new
      example.run
      Rack::Attack.cache.store = original_store
    end

    it "throttles repeated sign-in attempts from one address" do
      attacker = {"REMOTE_ADDR" => "203.0.113.10"}

      10.times do |i|
        post user_session_path,
             params: {user: {email: "attacker-#{i}@example.com", password: "bad password"}},
             env: attacker
        expect(response.status).to_not eq(429)
      end

      post user_session_path,
           params: {user: {email: "attacker-final@example.com", password: "bad password"}},
           env: attacker

      expect(response.status).to eq(429)
      expect(response.body).to match(/Too many requests/)
    end

    it "throttles repeated password-reset requests from one address" do
      attacker = {"REMOTE_ADDR" => "203.0.113.11"}

      5.times do |i|
        post user_password_path,
             params: {user: {email: "reset-#{i}@example.com"}},
             env: attacker
        expect(response.status).to_not eq(429)
      end

      post user_password_path,
           params: {user: {email: "reset-final@example.com"}},
           env: attacker

      expect(response.status).to eq(429)
    end
  end
end
