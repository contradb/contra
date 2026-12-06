require 'uri'

class ApplicationController < ActionController::Base
  # Prevent CSRF attacks by raising an exception.
  # For APIs, you may want to use :null_session instead.
  protect_from_forgery with: :exception

  before_action :configure_permitted_parameters, if: :devise_controller?

  def authenticate_ownership!(user_id)
    deny_or_login! unless signed_in? && (current_user.id == user_id)
  end

  def authenticate_administrator!
    be_an_admin = "Only an admin can do this"
    deny_or_login!(deny_notice: be_an_admin, login_notice: be_an_admin) unless signed_in? && current_user.admin?
  end

  def deny_or_login!(deny_notice: "You don't have access to that", login_notice: "You don't have access to that - maybe you would if you logged in?")
    if current_user
      flash[:notice] = deny_notice
      redirect_to(safe_referer_path(root_path))
    else
      flash[:notice] = login_notice
      session[:after_login] = request.env['PATH_INFO']
      redirect_to(new_user_session_path)
    end
  end

  protected
  def after_sign_in_path_for(resource)
    same_origin_path(session.delete(:after_login)) || super
  end

  def configure_permitted_parameters
    devise_parameter_sanitizer.permit(:sign_up, keys: [:name])
    devise_parameter_sanitizer.permit(:account_update, keys: [:name])
  end

  private
  def dialect
    current_user&.dialect || JSLibFigure.default_dialect
  end

  # Rails 5.2 predates `url_from`, `allow_other_host: false` and
  # `config.action_controller.action_on_open_redirect`, so every redirect to a
  # user-supplied URL (a Referer or a stored return path) is validated here.
  #
  # Returns a request-local path for +url+, or nil when +url+ belongs to
  # another origin or is not a usable URL.
  def same_origin_path(url)
    return nil if url.blank?

    uri = URI.parse(url)
    if uri.scheme.present? || uri.host.present?
      return nil unless uri.scheme == request.scheme && uri.host == request.host
      # Behind nginx the Rails request port can differ from the public port
      # (for example 80 while X-Forwarded-Proto says https), so accept the
      # scheme's default port as well as the exact request port.
      default_port = {"http" => 80, "https" => 443}[uri.scheme]
      return nil unless uri.port == request.port || uri.port == default_port
    end

    path = uri.path.to_s
    return nil unless path.start_with?("/")
    return nil if path.start_with?("//") || path.include?("\\")

    uri.query.present? ? "#{path}?#{uri.query}" : path
  rescue URI::InvalidURIError
    nil
  end

  def safe_referer_path(fallback)
    same_origin_path(request.referrer) || fallback
  end
end
