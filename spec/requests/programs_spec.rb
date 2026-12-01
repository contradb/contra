require 'rails_helper'

RSpec.describe "Programs", type: :request do
  describe "GET /programs" do
    it "lists programs" do
      program = FactoryGirl.create(:program, title: 'Monday Night Set')

      get programs_path

      expect(response).to have_http_status(200)
      expect(response.body).to include(program.title)
    end
  end

  describe "GET /programs/:id" do
    it "shows the program" do
      program = FactoryGirl.create(:program, title: 'Monday Night Set')

      get program_path(program)

      expect(response).to have_http_status(200)
      expect(response.body).to include(program.title)
    end
  end
end
