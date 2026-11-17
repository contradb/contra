# from https://github.com/plataformatec/devise/wiki/How-To:-Test-with-Capybara :
include Warden::Test::Helpers
Warden.test_mode!

def with_login(user: nil, admin: false, password: nil, &block)
  raise "can't both pass a user and specify admin - pick one" if user && admin
  raise "can't both pass a user and specify password - pick one" if user && password
  password ||= 'aaaaaaaa'
  user ||= FactoryGirl.create(:user, password: password, admin: admin)
  if ENV['APP_HOST']
    # Warden's test mode only works for the in-process Rails server, so when
    # driving some other server, sign in through the login form.
    user.update!(password: password) if user.password != password
    visit '/users/sign_in'
    fill_in 'user_email', with: user.email
    fill_in 'user_password', with: password
    click_button 'Login'
    expect(page).to have_content('Signed in successfully.')
    begin
      block.call user
    ensure
      Capybara.reset_sessions!
    end
  else
    login_as(user)
    begin
      block.call user
    ensure
      logout
    end
  end
end
