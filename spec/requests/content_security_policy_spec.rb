require 'rails_helper'

RSpec.describe 'Content Security Policy', type: :request do
  it 'sends a report-only policy on HTML responses' do
    get about_path
    expect(response).to have_http_status(:ok)
    expect(response.headers['Content-Security-Policy-Report-Only']).to be_present
    expect(response.headers['Content-Security-Policy']).to be_nil
  end

  it 'locks down framing, plugins and base URIs' do
    get about_path
    policy = response.headers['Content-Security-Policy-Report-Only']
    expect(policy).to include("default-src 'self'")
    expect(policy).to include("base-uri 'self'")
    expect(policy).to include("object-src 'none'")
    expect(policy).to include("frame-ancestors 'none'")
    expect(policy).to include("form-action 'self'")
  end

  it 'allows the legacy front end and Google Fonts to keep working' do
    get about_path
    policy = response.headers['Content-Security-Policy-Report-Only']
    expect(policy).to include("script-src 'self' 'unsafe-inline' 'unsafe-eval'")
    expect(policy).to include("style-src 'self' 'unsafe-inline' https://fonts.googleapis.com")
    expect(policy).to include("font-src 'self' https://fonts.gstatic.com data:")
  end
end
