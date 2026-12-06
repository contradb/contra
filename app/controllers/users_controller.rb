class UsersController < ApplicationController
  before_action :set_user, except: [:index, :update_preferences]
  before_action :authenticate_user!, except: [:index, :show]


  def index
    @users = User.all.order Arel.sql("lower(name)")
    @show_newsletter_mailto = current_user&.admin?
    @current_user = current_user
  end

  def show
    @public_dances = @user.dances.searchable_by(current_user).where(publish: :all).alphabetical
    @sketchbook_dances = @user.dances.searchable_by(current_user, sketchbook: true).where(publish: :sketchbook).alphabetical
    @private_dances = @user.dances.searchable_by(current_user).where(publish: :off).alphabetical
    @programs = @user.programs
  end

  def update_preferences
    # Only the signed-in user's own preferences can be changed. The user id in
    # the path is ignored so one account cannot modify another.
    if current_user.update(update_preferences_params)
      redirect_to root_path, notice: 'Preferences updated.'
    else
      redirect_to root_path, alert: 'Preferences could not be updated.'
    end
  end

  private
  # Use callbacks to share common setup or constraints between actions.
  def set_user
    @user = User.find(params[:id])
  end

  # Never trust parameters from the scary internet, only allow the white list through.
  def update_preferences_params
    params.require(:user).permit(:moderation, :news_email)
  end
end
