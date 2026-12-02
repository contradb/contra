require 'rails_helper'

RSpec.describe "Choreographers", type: :request do
  describe "GET /choreographers" do
    it "lists choreographers" do
      choreographer = FactoryGirl.create(:choreographer, name: 'Bob Crawford')

      get choreographers_path

      expect(response).to have_http_status(200)
      expect(response.body).to include(choreographer.name)
    end
  end

  describe "GET /choreographers/:id" do
    it "shows the choreographer and their dances" do
      choreographer = FactoryGirl.create(:choreographer, name: 'Bob Crawford')
      dance = FactoryGirl.create(:dance, choreographer: choreographer, title: 'The Baby Yoda')

      get choreographer_path(choreographer)

      expect(response).to have_http_status(200)
      expect(response.body).to include('Bob Crawford')
      expect(response.body).to include(dance.title)
    end
  end
end
