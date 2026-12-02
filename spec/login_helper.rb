# from https://github.com/plataformatec/devise/wiki/How-To:-Test-with-Capybara :
include Warden::Test::Helpers
Warden.test_mode!

# Log in through the real form. Warden's test-mode proxy does not survive the
# Puma thread used by a real browser, and Devise 5's session serializer is not
# compatible with handing Warden a raw record, so both drivers use the form.
def with_login(user: nil, admin: false, password: nil, &block)
  raise "can't both pass a user and specify admin - pick one" if user && admin
  raise "can't both pass a user and specify password - pick one" if user && password
  # FactoryBot users default to this password; callers that use a different one
  # pass it explicitly.
  password ||= user ? '12345678' : 'aaaaaaaa'
  user ||= FactoryBot.create(:user, password: password, admin: admin)

  # Request specs do not include Capybara's DSL; Warden's proxy is enough there.
  unless respond_to?(:visit)
    login_as(user, scope: :user)
    return block.call(user)
  end

  browser_driver = Capybara.current_driver != :rack_test
  if browser_driver
    Capybara.current_session.driver.browser.manage.delete_all_cookies
  end
  2.times do
    visit new_user_session_path
    break unless page.has_field?("user_email")

    fill_in "user_email", with: user.email
    fill_in "user_password", with: password
    click_button "Login"
    break unless page.has_field?("user_email")
  end

  begin
    block.call user
  ensure
    if browser_driver
      Capybara.current_session.driver.browser.manage.delete_all_cookies
    end
  end
end
