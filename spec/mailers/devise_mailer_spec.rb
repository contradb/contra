require 'rails_helper'

RSpec.describe Devise::Mailer do
  it "uses https in password reset links" do
    user = FactoryGirl.create(:user)
    host = Rails.application.config.action_mailer.default_url_options[:host]

    mail = Devise.mailer.reset_password_instructions(user, "reset-token")

    expect(Rails.application.config.action_mailer.default_url_options[:protocol]).to eq('https')
    expect(mail.body.encoded).to match(%r{https://#{Regexp.escape(host)}/users/password/edit\?reset_password_token=reset-token})
  end
end
