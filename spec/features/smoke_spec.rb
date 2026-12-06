require 'rails_helper'

# Fast, mostly non-JS checks for the paths that would ruin someone's day if
# they broke. Run them with: bin/rspec --tag smoke
describe 'critical paths', :smoke do
  describe 'the home page' do
    it 'renders the search application and its bootstrap data' do
      FactoryBot.create(:dance, title: 'Smoke Test Dance', publish: :all)

      visit root_path

      expect(page).to have_css('#root')
      expect(page).to have_css('#dialect-json')
      expect(page).to have_css('#tag-names-json')
      expect(page).to have_link('ContraDB', href: '/')
    end
  end

  describe 'users' do
    it 'logs in and out' do
      user = FactoryBot.create(:user, password: 'aaaaaaaa')

      visit new_user_session_path
      fill_in 'user_email', with: user.email
      fill_in 'user_password', with: 'aaaaaaaa'
      click_button 'Login'

      expect(page).to have_content('Signed in successfully.')

      click_link(user.name)
      click_link('logout')

      expect(page).to have_content('Signed out successfully.')
    end

    it 'emails a password reset link that works' do
      user = FactoryBot.create(:user, password: 'oldpassword')
      ActionMailer::Base.deliveries.clear

      visit new_user_password_path
      fill_in 'user_email', with: user.email
      click_button 'Send me reset password instructions'

      expect(page).to have_content('If your email address exists in our database, you will receive a password recovery link')

      email = ActionMailer::Base.deliveries.last
      expect(email.to).to eq([user.email])

      reset_path = email.body.decoded[
        %r{/users/password/edit\?reset_password_token=[^\s"'<]+}
      ]
      expect(reset_path).to be_present

      visit reset_path
      fill_in 'user_password', with: 'newpassword'
      fill_in 'user_password_confirmation', with: 'newpassword'
      click_button 'Change my password'

      expect(page).to have_content('password has been changed successfully')
      expect(user.reload.valid_password?('newpassword')).to be(true)
    end
  end

  describe 'dances' do
    it 'shows a published dance' do
      dance = FactoryBot.create(
        :dance,
        title: 'Smoke Test Dance',
        hook: 'smoke hook',
        publish: :all
      )

      visit dance_path(dance)

      expect(page).to have_content('Smoke Test Dance')
      expect(page).to have_content('smoke hook')
    end

    it 'sends anonymous visitors to login instead of the new-dance form' do
      visit new_dance_path

      expect(page).to have_current_path(new_user_session_path)
      expect(page).to have_button('Login')
    end

    it 'asks anonymous taggers to log in' do
      visit '/tag-without-login'

      expect(page).to have_current_path(new_user_session_path)
      expect(page).to have_content('Login to tag dances')
    end
  end
end
