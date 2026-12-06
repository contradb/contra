require 'rails_helper'

RSpec.describe "session cookie configuration" do
  it "marks the session cookie SameSite=Lax" do
    expect(Rails.application.config.session_options[:same_site]).to eq(:lax)
  end

  it "only marks the session cookie secure in production" do
    expect(Rails.application.config.session_options[:secure]).to eq(Rails.env.production?)
  end

  it "keeps the public search API read-only" do
    expect(Api::V1::DancesController.instance_methods(false)).to include(:index)
    expect(Api::V1::DancesController.instance_methods(false)).to_not include(:create,
                                                                           :update,
                                                                           :destroy)
  end
end
