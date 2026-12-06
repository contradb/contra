require 'rails_helper'

RSpec.describe UsersController, type: :controller do
  describe "GET #show" do
    let! (:admin) { FactoryGirl.create(:user, admin: true) }
    let! (:creator) { FactoryGirl.create(:user) }
    let (:other_user) { FactoryGirl.create(:user) }
    let! (:dance0) { FactoryGirl.create(:dance, user: creator, title: "dance0", publish: :off) }
    let! (:dance1) { FactoryGirl.create(:dance, user: creator, title: "dance1", publish: :sketchbook) }
    let! (:dance2) { FactoryGirl.create(:dance, user: creator, title: "dance2", publish: :all) }

    context "without login" do
      it "populates @public_/@private_/@sketchbook_dances with searchable dances" do
        get :show, params: {id: creator.to_param}
        expect(assigns(:public_dances).to_a).to eq([dance2])
        expect(assigns(:sketchbook_dances).to_a).to eq([dance1])
        expect(assigns(:private_dances).to_a).to eq([])
      end
    end

    context "with creator login" do
      it "populates @public_/@private_/@sketchbook_dances with searchable dances" do
        sign_in creator
        get :show, params: {id: creator.to_param}
        expect(assigns(:public_dances).to_a).to eq([dance2])
        expect(assigns(:sketchbook_dances).to_a).to eq([dance1])
        expect(assigns(:private_dances).to_a).to eq([dance0])
      end
    end

    context "with user-who-is-not-creator login" do
      it "populates @public_/@private_/@sketchbook_dances with searchable dances" do
        sign_in other_user
        get :show, params: {id: creator.to_param}
        expect(assigns(:public_dances).to_a).to eq([dance2])
        expect(assigns(:sketchbook_dances).to_a).to eq([dance1])
        expect(assigns(:private_dances).to_a).to eq([])
      end
    end

    context "with admin login" do
      it "renderer gets @dances with visible dances in alphabetical order" do
        sign_in admin
        get :show, params: {id: creator.to_param}
        expect(assigns(:public_dances).to_a).to eq([dance2])
        expect(assigns(:sketchbook_dances).to_a).to eq([dance1])
        expect(assigns(:private_dances).to_a).to eq([dance0])
      end
    end

    context "sorting" do
      # did not bother to test that @private_dances and @sketchbook_dances are also sorted
      it "populates @public_dances with searchable dances in alphabetical order" do
        dance3 = FactoryGirl.create(:dance, user: creator, title: "dance3", publish: :all)
        adance4 = FactoryGirl.create(:dance, user: creator, title: "adance4", publish: :all)
        get :show, params: {id: creator.to_param}
        expect(assigns(:public_dances).to_a).to eq([adance4, dance2, dance3])
      end
    end
  end

  describe "PUT #update_preferences" do
    let!(:victim) { FactoryGirl.create(:user, moderation: :owner, news_email: true) }
    let!(:attacker) { FactoryGirl.create(:user, moderation: :collaborative, news_email: true) }

    it "only updates the signed-in user, not the user id in the path" do
      sign_in attacker
      put :update_preferences, params: {user_id: victim.to_param,
                                        user: {moderation: 'hermit', news_email: 'false'}}

      expect(response).to redirect_to(root_path)
      expect(attacker.reload.moderation).to eq('hermit')
      expect(attacker.news_email?).to eq(false)

      expect(victim.reload.moderation).to eq('owner')
      expect(victim.news_email?).to eq(true)
    end

    it "does not allow the primary key to be changed" do
      attacker_id = attacker.id
      victim_id = victim.id
      sign_in attacker
      put :update_preferences, params: {user_id: victim.to_param,
                                        user: {id: 987654321, moderation: 'hermit'}}

      expect(attacker.reload.id).to eq(attacker_id)
      expect(victim.reload.id).to eq(victim_id)
    end
  end
end
