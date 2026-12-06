require 'rails_helper'

RSpec.describe "filter parameter logging" do
  it "filters credentials, tokens and email addresses" do
    expect(Rails.application.config.filter_parameters).to include(:password,
                                                                  :password_confirmation,
                                                                  :email,
                                                                  :token,
                                                                  :secret,
                                                                  :authenticity_token)
  end

  it "redacts sensitive values from parameters" do
    filter = ActionDispatch::Http::ParameterFilter.new(Rails.application.config.filter_parameters)

    filtered = filter.filter(
      "password" => "hunter2",
      "password_confirmation" => "hunter2",
      "email" => "dancer@example.com",
      "reset_password_token" => "reset-token",
      "client_secret" => "shh",
      "authenticity_token" => "csrf-token",
      "title" => "keep me"
    )

    %w[password password_confirmation email reset_password_token client_secret authenticity_token].each do |key|
      expect(filtered[key]).to eq("[FILTERED]"), "expected #{key} to be filtered"
    end
    expect(filtered["title"]).to eq("keep me")
  end
end
