require 'rails_helper'
require 'email_vault'

describe EmailVault do
  describe '.get' do
    it 'returns the configured credential' do
      credentials = double(admin: double(dig: 'real@example.com'))
      allow(Rails.application).to receive(:credentials).and_return(credentials)

      expect(EmailVault.get(:admin, :daemon, :username)).to eq('real@example.com')
    end

    it 'falls back to a dummy address in test when credentials are missing' do
      allow(Rails.application).to receive(:credentials).and_return(double(admin: nil))

      expect(EmailVault.get(:admin, :daemon, :username))
        .to eq('dummy_testing_email_vault_entry@example.com')
    end

    it 'raises outside test and development when credentials are missing' do
      allow(Rails.application).to receive(:credentials).and_return(double(admin: nil))
      allow(Rails).to receive(:env).and_return(ActiveSupport::StringInquirer.new('production'))

      expect { EmailVault.get(:admin, :daemon, :username) }
        .to raise_error('Could not get email vault entry')
    end
  end
end
