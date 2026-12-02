require 'rails_helper'

RSpec.describe HelpController, type: :controller do
  render_views

  it 'renders the help page' do
    get :index

    expect(response).to have_http_status(:ok)
    expect(response.body).to include('Help with ContraDB')
    expect(response.body).to include('Why are we here?')
    expect(response.body).to include('How do I enter a dance?')
  end
end
