require 'rails_helper'

RSpec.describe DialectsController, type: :controller do
  let(:user) { FactoryGirl.create(:user) }

  context 'signed out' do
    it 'redirects the index to login' do
      get :index
      expect(response).to redirect_to(new_user_session_path)
    end
  end

  context 'signed in' do
    before do
      @request.env['devise.mapping'] = Devise.mappings[:user]
      sign_in user
    end

    describe 'GET #index' do
      it 'assigns the current user\'s idioms' do
        idiom = user.idioms.create!(FactoryGirl.attributes_for(:move_idiom))
        get :index
        expect(assigns(:idioms).to_a).to eq([idiom])
        expect(response).to have_http_status(:ok)
      end
    end

    describe 'POST #roles' do
      let(:roles) do
        {ladle: 'lady', ladles: 'ladies', gentlespoon: 'gent', gentlespoons: 'gents'}
      end

      it 'stores all eight role idioms and returns json' do
        post :roles, params: roles

        expect(response).to have_http_status(:ok)
        expect(JSON.parse(response.body).length).to eq(8)
        expect(user.reload.idioms.where(type: 'Idiom::Dancer').count).to eq(8)
        expect(user.dialect['dancers']['ladle']).to eq('lady')
        expect(user.dialect['dancers']['first gentlespoon']).to eq('first gent')
      end

      it 'updates existing role idioms instead of duplicating them' do
        post :roles, params: roles
        post :roles, params: roles.merge(ladle: 'raven', ladles: 'ravens')

        expect(user.reload.idioms.where(term: 'ladle').count).to eq(1)
        expect(user.dialect['dancers']['ladle']).to eq('raven')
      end

      it 'requires every role parameter' do
        expect { post :roles, params: {} }.to raise_error(ActionController::ParameterMissing)
      end
    end

    describe 'POST #roles_restore_defaults' do
      it 'removes the role idioms but leaves other idioms alone' do
        Idiom::Dancer.set_roles(user, 'lady', 'ladies', 'gent', 'gents')
        move = user.idioms.create!(FactoryGirl.attributes_for(:move_idiom))

        post :roles_restore_defaults

        expect(response).to have_http_status(:ok)
        expect(user.reload.idioms.where(type: 'Idiom::Dancer').count).to eq(0)
        expect(user.idioms).to include(move)
      end
    end

    describe 'POST #gyre' do
      it 'creates the gyre move idiom' do
        post :gyre, params: {substitution: 'darcy'}

        expect(response).to have_http_status(:ok)
        idiom = user.idioms.find_by(term: 'gyre')
        expect(idiom).to be_a(Idiom::Move)
        expect(idiom.substitution).to eq('darcy')
      end

      it 'updates an existing gyre idiom' do
        post :gyre, params: {substitution: 'darcy'}
        post :gyre, params: {substitution: 'darcy 2'}

        expect(user.idioms.where(term: 'gyre').count).to eq(1)
        expect(user.idioms.find_by(term: 'gyre').substitution).to eq('darcy 2')
      end

      it 'requires a substitution' do
        expect { post :gyre }.to raise_error(ActionController::ParameterMissing)
      end
    end

    describe 'POST #restore_defaults' do
      it 'destroys all of the user\'s idioms' do
        user.idioms.create!(FactoryGirl.attributes_for(:move_idiom))
        user.idioms.create!(FactoryGirl.attributes_for(:dancer_idiom))

        expect { post :restore_defaults }.to change(Idiom::Idiom, :count).by(-2)
        expect(response).to have_http_status(:no_content)
      end
    end
  end
end
