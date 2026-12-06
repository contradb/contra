class DutsController < ApplicationController
  def toggle
    unless current_user
      # js shouldn't let them get here unless there's something wrong
      head :forbidden
      return
    end

    # You may only tag dances you can read. This matters for private dances,
    # whose ids are otherwise enumerable.
    dance = Dance.readable_by(current_user).find_by(id: dut_params[:dance_id])
    unless dance
      head :not_found
      return
    end

    # The 'verified' tag is a community action, so any logged-in user may set
    # it on a readable dance; it is not restricted to the dance owner or admins.
    dut_params_with_user = dut_params.merge(user_id: current_user.id, dance_id: dance.id)

    if checked?
      if Dut.find_or_create_by(dut_params_with_user)
        render json: {on: true}, status: :ok
      else
        render json: @dut.errors, status: :unprocessable_entity
      end
    else
      if Dut.find_by(dut_params_with_user)&.delete
        head :ok
      else
        head :unprocessable_entity
      end
    end
  end

  def tag_without_login
    flash[:notice] = 'Login to tag dances'
    # Keep only a same-origin path: storing the raw Referer would let another
    # site choose where the user lands after signing in.
    session[:after_login] = same_origin_path(request.referrer) || root_path
    redirect_to(new_user_session_path)
  end

  private
  # Never trust parameters from the scary internet, only allow the white list through.
  def dut_params
    params.permit(:dance_id, :tag_id, :checked).except(:checked)
  end

  def checked?
    !!params[:checked]
  end
end
