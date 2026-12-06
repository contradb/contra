require 'rails_helper'

RSpec.describe "authentication hardening" do
  it "hides whether a password-reset email address exists" do
    expect(Devise.paranoid).to eq(true)
  end

  it "expires idle sessions" do
    expect(Devise.timeout_in).to eq(60.minutes)
  end

  it "locks an account after repeated failed sign-ins" do
    expect(Devise.lock_strategy).to eq(:failed_attempts)
    expect(Devise.maximum_attempts).to eq(10)
    expect(Devise.unlock_strategy).to eq(:time)
    expect(Devise.unlock_in).to eq(1.hour)
  end

  it "has the columns Devise :lockable needs" do
    expect(User.column_names).to include("failed_attempts", "unlock_token", "locked_at")
  end

  it "rate limits the authentication endpoints" do
    expect(Rack::Attack.throttles.keys).to include("logins/ip",
                                                   "logins/email",
                                                   "password-resets/ip",
                                                   "registrations/ip")
  end
end
