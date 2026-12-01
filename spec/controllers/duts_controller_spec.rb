require 'rails_helper'

RSpec.describe DutsController, type: :controller do
  let(:user) { FactoryGirl.create(:user) }
  let(:dance) { FactoryGirl.create(:dance) }
  let(:tag) { FactoryGirl.create(:tag) }

  describe 'POST #toggle' do
    it 'forbids signed-out users' do
      post :toggle, params: {dance_id: dance.id, tag_id: tag.id, checked: 'on'}
      expect(response).to have_http_status(:forbidden)
    end

    context 'signed in' do
      before do
        @request.env['devise.mapping'] = Devise.mappings[:user]
        sign_in user
      end

      it 'creates a dut for the current user when checked' do
        expect {
          post :toggle, params: {dance_id: dance.id, tag_id: tag.id, checked: 'on'}
        }.to change(Dut, :count).by(1)

        expect(response).to have_http_status(:ok)
        expect(JSON.parse(response.body)).to eq({'on' => true})
        expect(Dut.last.user).to eq(user)
        expect(Dut.last.dance).to eq(dance)
        expect(Dut.last.tag).to eq(tag)
      end

      it 'ignores a spoofed user_id' do
        other_user = FactoryGirl.create(:user)
        post :toggle, params: {dance_id: dance.id, tag_id: tag.id, checked: 'on', user_id: other_user.id}
        expect(Dut.last.user).to eq(user)
      end

      it 'deletes the dut when unchecked' do
        FactoryGirl.create(:dut, dance: dance, user: user, tag: tag)

        expect {
          post :toggle, params: {dance_id: dance.id, tag_id: tag.id}
        }.to change(Dut, :count).by(-1)

        expect(response).to have_http_status(:ok)
      end

      it 'returns unprocessable when unchecking a tag that is not there' do
        post :toggle, params: {dance_id: dance.id, tag_id: tag.id}
        expect(response).to have_http_status(:unprocessable_entity)
      end
    end
  end

  describe 'GET #tag_without_login' do
    it 'remembers where to return and redirects to login' do
      @request.env['HTTP_REFERER'] = dance_path(dance)

      get :tag_without_login

      expect(response).to redirect_to(new_user_session_path)
      expect(flash[:notice]).to eq('Login to tag dances')
      expect(session[:after_login]).to eq(dance_path(dance))
    end
  end
end
