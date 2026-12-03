require 'rails_helper'

RSpec.describe 'Content Security Policy', type: :request do
  def csp_directive(policy, name)
    policy.split(';').map(&:strip).find { |directive| directive.start_with?("#{name} ") }
  end

  describe 'GET /about' do
    before { get about_path }

    it 'serves an enforcing policy' do
      expect(response).to have_http_status(:ok)
      policy = response.headers['Content-Security-Policy']
      expect(policy).to be_present
      expect(csp_directive(policy, 'default-src')).to eq("default-src 'self'")
      expect(csp_directive(policy, 'font-src')).to eq("font-src 'self'")
      expect(csp_directive(policy, 'object-src')).to eq("object-src 'none'")
      expect(csp_directive(policy, 'frame-ancestors')).to eq("frame-ancestors 'none'")
    end

    it 'does not allow inline scripts' do
      script_src = csp_directive(response.headers['Content-Security-Policy'], 'script-src')

      expect(script_src).to include("'self'")
      expect(script_src).to include("'nonce-")
      expect(script_src).not_to include("'unsafe-inline'")
    end

    it 'keeps the documented inline-style exception' do
      style_src = csp_directive(response.headers['Content-Security-Policy'], 'style-src')

      expect(style_src).to include("'self'")
      expect(style_src).to include("'unsafe-inline'")
    end

    it 'serves the fonts itself and exposes the nonce' do
      expect(response.body).not_to include('fonts.googleapis.com')
      expect(response.body).not_to include('fonts.gstatic.com')
      expect(response.body).to include('name="csp-nonce"')
    end
  end
end
