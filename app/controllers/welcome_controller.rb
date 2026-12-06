require 'move'

class WelcomeController < ApplicationController
  def index
    @dialect_json = dialect.to_json
  end

  def search
    @dialect_json = dialect.to_json
    @tag_names_json = Tag.all.pluck(:name)
    # Server-side answer to "is this user an admin?", for UI-only decisions
    # such as showing the private-dance filter. Never read from the cookie.
    @current_user_is_admin = current_user&.admin? || false
  end
end
