class Users::RegistrationsController < Devise::RegistrationsController
  after_action :bootstrap_administrator, only: :create

  private
  def sign_up_params
    params.require(:user).permit(:name, :email, :password, :password_confirmation, :moderation, :news_email)
  end

  # Administrators are created out of band: the deployment sets
  # ADMIN_BOOTSTRAP_TOKEN and the operator submits the same value with the
  # first registration. A public sign-up alone never grants admin, so an empty
  # user table is not an invitation to take over a fresh deployment.
  def bootstrap_administrator
    return unless resource.persisted?
    return if User.where(admin: true).exists?

    expected = ENV['ADMIN_BOOTSTRAP_TOKEN'].to_s
    provided = params[:admin_bootstrap_token].to_s
    return if expected.blank? || provided.bytesize != expected.bytesize
    return unless ActiveSupport::SecurityUtils.secure_compare(expected, provided)

    resource.update(admin: true)
  end
end
