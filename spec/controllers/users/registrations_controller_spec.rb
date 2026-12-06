require 'rails_helper'

RSpec.describe Users::RegistrationsController, type: :controller do
  before(:each) { @request.env['devise.mapping'] = Devise.mappings[:user] }

  around do |example|
    previous = ENV['ADMIN_BOOTSTRAP_TOKEN']
    ENV.delete('ADMIN_BOOTSTRAP_TOKEN')
    begin
      example.run
    ensure
      if previous.nil?
        ENV.delete('ADMIN_BOOTSTRAP_TOKEN')
      else
        ENV['ADMIN_BOOTSTRAP_TOKEN'] = previous
      end
    end
  end

  def sign_up_params(email)
    {user: {name: 'New User',
            email: email,
            password: 'password123',
            password_confirmation: 'password123'}}
  end

  describe "POST #create" do
    it "does not make the first public registrant an administrator" do
      expect {
        post :create, params: sign_up_params('first@example.com')
      }.to change(User, :count).by(1)

      expect(User.find_by(email: 'first@example.com').admin?).to eq(false)
    end

    context "with a bootstrap token configured" do
      before(:each) { ENV['ADMIN_BOOTSTRAP_TOKEN'] = 'deployment-bootstrap-token' }

      it "makes the registrant an administrator when the token matches" do
        post :create, params: sign_up_params('first@example.com').
          merge(admin_bootstrap_token: 'deployment-bootstrap-token')

        expect(User.find_by(email: 'first@example.com').admin?).to eq(true)
      end

      it "does not make the registrant an administrator when the token is wrong" do
        post :create, params: sign_up_params('first@example.com').
          merge(admin_bootstrap_token: 'wrong')

        expect(User.find_by(email: 'first@example.com').admin?).to eq(false)
      end

      it "does not make the registrant an administrator when the token is missing" do
        post :create, params: sign_up_params('first@example.com')

        expect(User.find_by(email: 'first@example.com').admin?).to eq(false)
      end

      it "does not promote a registrant once an administrator exists" do
        FactoryGirl.create(:user, admin: true)

        post :create, params: sign_up_params('later@example.com').
          merge(admin_bootstrap_token: 'deployment-bootstrap-token')

        expect(User.find_by(email: 'later@example.com').admin?).to eq(false)
      end
    end
  end
end
