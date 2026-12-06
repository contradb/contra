require 'rails_helper'

RSpec.describe DutsController, type: :controller do
  describe "POST #toggle" do
    let(:tag) { FactoryGirl.create(:tag) }

    it "refuses anonymous users" do
      dance = FactoryGirl.create(:dance, publish: :all)
      expect {
        post :toggle, params: {dance_id: dance.id, tag_id: tag.id, checked: 'yeah'}
      }.to_not change(Dut, :count)
      expect(response).to have_http_status(:forbidden)
    end

    context "when logged in" do
      let(:user) { FactoryGirl.create(:user) }
      before(:each) { sign_in user }

      it "tags a readable dance" do
        dance = FactoryGirl.create(:dance, publish: :all)
        expect {
          post :toggle, params: {dance_id: dance.id, tag_id: tag.id, checked: 'yeah'}
        }.to change(Dut, :count).by(1)
        expect(response).to have_http_status(:ok)
        expect(Dut.find_by(dance: dance, tag: tag, user: user)).to be_present
      end

      it "untags a readable dance" do
        dance = FactoryGirl.create(:dance, publish: :all)
        FactoryGirl.create(:dut, dance: dance, tag: tag, user: user)
        expect {
          post :toggle, params: {dance_id: dance.id, tag_id: tag.id}
        }.to change(Dut, :count).by(-1)
        expect(response).to have_http_status(:ok)
      end

      it "refuses to tag another user's private dance" do
        dance = FactoryGirl.create(:dance, publish: :off)
        expect {
          post :toggle, params: {dance_id: dance.id, tag_id: tag.id, checked: 'yeah'}
        }.to_not change(Dut, :count)
        expect(response).to have_http_status(:not_found)
      end

      it "refuses to untag another user's private dance" do
        dance = FactoryGirl.create(:dance, publish: :off)
        FactoryGirl.create(:dut, dance: dance, tag: tag, user: user)
        expect {
          post :toggle, params: {dance_id: dance.id, tag_id: tag.id}
        }.to_not change(Dut, :count)
        expect(response).to have_http_status(:not_found)
      end

      it "lets the owner tag their own private dance" do
        dance = FactoryGirl.create(:dance, publish: :off, user: user)
        expect {
          post :toggle, params: {dance_id: dance.id, tag_id: tag.id, checked: 'yeah'}
        }.to change(Dut, :count).by(1)
        expect(response).to have_http_status(:ok)
      end

      it "lets admins tag a private dance" do
        sign_in FactoryGirl.create(:user, admin: true)
        dance = FactoryGirl.create(:dance, publish: :off)
        expect {
          post :toggle, params: {dance_id: dance.id, tag_id: tag.id, checked: 'yeah'}
        }.to change(Dut, :count).by(1)
        expect(response).to have_http_status(:ok)
      end

      it "lets any logged-in user apply the community 'verified' tag to a readable dance" do
        verified = FactoryGirl.create(:tag, :verified)
        dance = FactoryGirl.create(:dance, publish: :all)
        expect {
          post :toggle, params: {dance_id: dance.id, tag_id: verified.id, checked: 'yeah'}
        }.to change(Dut, :count).by(1)
        expect(response).to have_http_status(:ok)
      end
    end
  end
end
