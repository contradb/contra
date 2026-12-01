require 'rails_helper'

RSpec.describe IdiomsController, type: :controller do
  let(:user) { FactoryGirl.create(:user) }
  let(:other_user) { FactoryGirl.create(:user) }

  context 'signed out' do
    it 'redirects create to login' do
      post :create, params: {idiom_idiom: {term: 'gyre', substitution: 'darcy'}}
      expect(response).to redirect_to(new_user_session_path)
    end
  end

  context 'signed in' do
    before do
      @request.env['devise.mapping'] = Devise.mappings[:user]
      sign_in user
    end

    describe 'POST #create' do
      it 'creates a move idiom' do
        post :create, params: {idiom_idiom: {term: 'gyre', substitution: 'darcy'}}

        expect(response).to have_http_status(:ok)
        idiom = user.idioms.find_by(term: 'gyre')
        expect(idiom).to be_a(Idiom::Move)
        expect(idiom.substitution).to eq('darcy')
        expect(JSON.parse(response.body)['term']).to eq('gyre')
      end

      it 'creates a dancer idiom' do
        post :create, params: {idiom_idiom: {term: 'gentlespoons', substitution: 'gents'}}

        expect(response).to have_http_status(:ok)
        expect(user.idioms.find_by(term: 'gentlespoons')).to be_a(Idiom::Dancer)
      end

      it 'returns validation errors' do
        post :create, params: {idiom_idiom: {term: 'gyre', substitution: ''}}

        expect(response).to have_http_status(:unprocessable_entity)
        expect(JSON.parse(response.body)).to have_key('substitution')
      end

      it 'rejects a term it cannot classify' do
        expect {
          post :create, params: {idiom_idiom: {term: 'wombat', substitution: 'nope'}}
        }.to raise_error(RuntimeError, /can not guess idiom type/)
      end
    end

    describe 'PUT #update' do
      it 'updates the user\'s own idiom' do
        idiom = user.idioms.create!(FactoryGirl.attributes_for(:move_idiom))

        put :update, params: {id: idiom.id, idiom_idiom: {substitution: 'new substitution'}}, format: :json

        expect(response).to have_http_status(:ok)
        expect(idiom.reload.substitution).to eq('new substitution')
      end

      it 'refuses to update another user\'s idiom' do
        idiom = other_user.idioms.create!(FactoryGirl.attributes_for(:move_idiom))

        put :update, params: {id: idiom.id, idiom_idiom: {substitution: 'hacked'}}, format: :json

        expect(response).to have_http_status(:unauthorized)
        expect(idiom.reload.substitution).to eq('darcy')
      end
    end

    describe 'DELETE #destroy' do
      it 'destroys the user\'s own idiom' do
        idiom = user.idioms.create!(FactoryGirl.attributes_for(:move_idiom))

        expect {
          delete :destroy, params: {id: idiom.id}, format: :json
        }.to change(Idiom::Idiom, :count).by(-1)

        expect(response).to have_http_status(:no_content)
      end

      it 'refuses to destroy another user\'s idiom' do
        idiom = other_user.idioms.create!(FactoryGirl.attributes_for(:move_idiom))

        expect {
          delete :destroy, params: {id: idiom.id}, format: :json
        }.to_not change(Idiom::Idiom, :count)

        expect(response).to have_http_status(:unauthorized)
      end
    end
  end
end
