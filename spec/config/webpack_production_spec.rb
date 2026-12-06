require 'rails_helper'

RSpec.describe "webpack production configuration" do
  it "does not emit source maps that would be served publicly" do
    production_config = File.read(Rails.root.join("config", "webpack", "production.js"))

    expect(production_config).to match(/config\.devtool\s*=\s*["']none["']/)
  end
end
