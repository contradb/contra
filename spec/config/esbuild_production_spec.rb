require 'rails_helper'

RSpec.describe "esbuild production build" do
  let(:scripts) do
    JSON.parse(File.read(Rails.root.join("package.json")))["scripts"]
  end

  it "does not emit source maps into the deployed bundles" do
    expect(scripts["build:js"]).to_not include("--sourcemap")
  end

  it "keeps source maps for local development" do
    expect(scripts["build:js:dev"]).to include("--sourcemap")
    expect(scripts["watch:js"]).to include("--sourcemap")
  end
end
