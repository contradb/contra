class ChoreographersController < ApplicationController
  before_action :authenticate_administrator!, except: [:index, :show]
  before_action :set_choreographer, only: [:show, :edit, :update, :destroy]

  def index
    @choreographers = Choreographer.all.order Arel.sql("lower(name)")
    @show_admin_actions = current_user&.admin?
    @user = current_user
  end

  def show
    @dances = @choreographer.dances.searchable_by(current_user).alphabetical
    @show_admin_actions = current_user&.admin?
  end

  def new
    @choreographer = Choreographer.new
  end

  def edit
  end

  def create
    @choreographer = Choreographer.new(choreographer_params)

    respond_to do |format|
      if @choreographer.save
        format.html { redirect_to @choreographer, notice: 'Choreographer was successfully created.' }
        format.json { render :show, status: :created, location: @choreographer }
      else
        format.html { render :new }
        format.json { render json: @choreographer.errors, status: :unprocessable_entity }
      end
    end
  end

  def update
    respond_to do |format|
      if @choreographer.update(choreographer_params)
        format.html { redirect_to @choreographer, notice: 'Choreographer was successfully updated.' }
        format.json { render :show, status: :ok, location: @choreographer }
      else
        format.html { render :edit }
        format.json { render json: @choreographer.errors, status: :unprocessable_entity }
      end
    end
  end

  def destroy
    if @choreographer.destroy
      respond_to do |format|
        format.html { redirect_to choreographers_url, notice: 'Choreographer was successfully destroyed.' }
        format.json { head :no_content }
      end
    else
      message = @choreographer.errors.full_messages.to_sentence.presence ||
                'Choreographer could not be destroyed.'
      respond_to do |format|
        format.html { redirect_to choreographers_url, alert: message }
        format.json { render json: @choreographer.errors, status: :unprocessable_entity }
      end
    end
  end

  private
    # Use callbacks to share common setup or constraints between actions.
    def set_choreographer
      @choreographer = Choreographer.find(params[:id])
    end

    # Never trust parameters from the scary internet, only allow the white list through.
    def choreographer_params
      params.require(:choreographer).permit(:name, :publish, :website)
    end
end
