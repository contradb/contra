require 'rails_helper'

RSpec.describe FiguresController, type: :controller do
  let (:user) { FactoryGirl.create(:user) }
  let (:dance) { FactoryGirl.create(:dance) }
  before(:each) do
    # @request.env["devise.mapping"] = Devise.mappings[:user]
    sign_in user
  end

  describe "GET #index" do
    it 'assigns @dialect, @moves, and @mdtab' do
      dance
      get :index
      expect(assigns(:dialect)).to eq(subject.current_user.dialect)
      expect(assigns(:move_terms_and_substitutions).find {|m| m['term'] == 'swing'}).to be_present
      expect(assigns(:mdtab)['swing']).to be_present
    end
  end

  describe "GET #show" do
    it 'returns 404 for a malformed figure id' do
      get :show, params: {id: '('}
      expect(response).to have_http_status(:not_found)
    end

    it 'returns 404 for an unknown figure slug' do
      get :show, params: {id: 'flibbergibit'}
      expect(response).to have_http_status(:not_found)
    end
  end
end
