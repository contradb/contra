class ProgramsController < ApplicationController
  before_action :set_program, only: [:show, :edit, :update, :destroy]

  before_action :authenticate_user!, only: [:new, :create, :edit, :update, :destroy]
  before_action :authenticate_program_ownership!, only: [:edit, :update, :destroy]

  # GET /programs
  # GET /programs.json
  def index
    @programs = Program.all.order Arel.sql("lower(title)")
  end

  # GET /programs/1
  # GET /programs/1.json
  def show
    @dialect = dialect
  end

  # GET /programs/new
  def new
    @program = Program.new
    @dance_autocomplete_hash_json = dance_autocomplete_hash_json
    if params[:copy_program_id]
      Program.find(params[:copy_program_id]).activities_sorted.each_with_index do |a,i|
        @program.activities.build(index: i, text: a.text, dance_id: a.dance_id)
      end
      else 3.times {|i| @program.activities.build(index: i)}
    end
  end

  # GET /programs/1/edit
  def edit
    @dance_autocomplete_hash_json = dance_autocomplete_hash_json
  end

  # POST /programs
  # POST /programs.json
  def create
    @program = Program.new(program_params)
    @program.user_id = current_user.id
    @program.activities.each_with_index {|a,i| a.index = i}
    respond_to do |format|
      if @program.save
        format.html { redirect_to @program, notice: 'Program was successfully created.' }
        format.json { render :show, status: :created, location: @program }
      else
        format.html { render :new }
        format.json { render json: @program.errors, status: :unprocessable_entity }
      end
    end
  end

  # PATCH/PUT /programs/1
  # PATCH/PUT /programs/1.json
  def update
    pp = program_params_with_activity_indices

    # The form replaces every activity rather than updating them in place.
    # Validate the submitted attributes on a copy first, so an invalid update
    # does not delete the activities that are already stored.
    candidate = @program.dup
    candidate.assign_attributes(pp)

    updated = false
    if candidate.valid?
      Program.transaction do
        @program.activities.destroy(@program.activities)
        updated = @program.update(pp)
        raise ActiveRecord::Rollback unless updated
      end
    else
      @program.errors.copy!(candidate.errors)
    end

    respond_to do |format|
      if updated
        format.html { redirect_to @program, notice: 'Program was successfully updated.' }
        format.json { render :show, status: :ok, location: @program }
      else
        format.html { render :edit }
        format.json { render json: @program.errors, status: :unprocessable_entity }
      end
    end
  end

  # DELETE /programs/1
  # DELETE /programs/1.json
  def destroy
    user = @program.user
    @program.destroy
    respond_to do |format|
      coming_from_program_view = /.*\/programs\/.+/ =~ request.referrer
      url = coming_from_program_view ? user : request.referrer
      format.html {redirect_to url, notice: 'Program was successfully destroyed.' }
      format.json { head :no_content }
    end
  end

  private
    # Use callbacks to share common setup or constraints between actions.
    def set_program
      @program = Program.find(params[:id])
    end

    def authenticate_program_ownership!
      authenticate_ownership! @program.user_id
    end

    # Never trust parameters from the scary internet, only allow the white list through.
    def program_params
      params.require(:program).permit(:title, :copy_program_id, activities_attributes: [:text, :dance_id])
    end

    # Activities arrive in a hash keyed by their position in the editor. Install
    # the 'index' attribute before handing the hash to accepts_nested_attributes_for.
    def program_params_with_activity_indices
      pp = program_params.deep_dup
      ppaa = pp["activities_attributes"]
      i = 0
      while ppaa[i.to_s] do
        ppaa[i.to_s]["index"] = i
        i += 1
      end unless ppaa.nil?
      pp
    end

    def dance_autocomplete_hash_json
      JSON.generate(Dance.searchable_by(current_user, sketchbook: true).map do |dance|
                      {"title" => dance.title,
                       "choreographer" => dance.choreographer.name,
                       "id" => dance.id}
                    end)
    end
end

