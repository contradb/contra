require 'rails_helper'

RSpec.describe DancesController, type: :controller do

  let!(:existing_choreographer) { FactoryGirl.create(:choreographer, name: 'Albacore Tuner') }

  # This should return the minimal set of attributes required to create a valid
  # Dance. As you add validations to Dance, be sure to
  # adjust the attributes here as well.
  let(:valid_attributes) {
    {title: 'Flappy the TestDance',
     choreographer_name: 'Albacore Tuner',
     start_type: 'improper',
     figures_json: "[]",
     publish: 'all'}
  }

  let(:invalid_attributes) {
    {asdfasdf: 56,
     start_type: '',
     figures_json: "[]",
     user: FactoryGirl.create(:user),
     choreographer_name: 'no'}
  }

  describe "#figure_query_param" do
    def params_with_figure_query
      ActionController::Parameters.new(
        "figureQuery" => {
          "faux_array" => true,
          "0" => "and",
          "1" => {"faux_array" => true, "0" => "figure", "1" => "swing"},
          "2" => {"faux_array" => true, "0" => "figure", "1" => "circle"}
        },
        "dance" => {"publish" => "off"}
      )
    end

    it "permits the nested figure query but not the rest of params" do
      controller.params = params_with_figure_query
      figure_query = controller.send(:figure_query_param)

      expect(figure_query).to be_a(ActionController::Parameters)
      expect(figure_query).to be_permitted
      expect(figure_query.to_h).to eq(
        "faux_array" => true,
        "0" => "and",
        "1" => {"faux_array" => true, "0" => "figure", "1" => "swing"},
        "2" => {"faux_array" => true, "0" => "figure", "1" => "circle"}
      )
      expect(controller.params["dance"]).to_not be_permitted
      expect(controller.params.permitted?).to be false
    end
  end

  describe "POST #index" do
    def datatable_params(figure_query)
      {
        format: :json,
        draw: "1",
        start: "0",
        length: "10",
        columns: {
          "0" => {data: "title", name: "title", searchable: "true",
                   orderable: "true", search: {value: "", regex: "false"}}
        },
        figureQuery: figure_query
      }
    end

    it "still filters the datatable with a figureQuery parameter" do
      swing_dance = FactoryGirl.create(:dance_with_a_swing, publish: :all)
      circle_dance = FactoryGirl.create(:dance_with_a_circle_right, publish: :all)

      post :index, params: datatable_params({"faux_array" => true,
                                             "0" => "figure",
                                             "1" => "swing"})

      expect(response).to have_http_status(:ok)
      expect(response.body).to include(swing_dance.title)
      expect(response.body).to_not include(circle_dance.title)
    end
  end

  describe "GET #show" do
    it "assigns the requested dance as @dance" do
      dance = FactoryGirl.create(:dance)
      get :show, params: {:id => dance.to_param}
      expect(assigns(:dance)).to eq(dance)
    end

    describe "Dance#searchable?" do
      let!(:dance) { FactoryGirl.create(:dance) }

      it "false - then it has the robots-noindex header" do
        expect_any_instance_of(Dance).to receive(:searchable?).and_return(false)
        get :show, params: {:id => dance.to_param}
        expect(response.headers['X-Robots-Tag']).to eq('noindex')
      end

      it "true - then it does not have the robots-noindex header" do
        expect_any_instance_of(Dance).to receive(:searchable?).and_return(true)
        get :show, params: {:id => dance.to_param}
        expect(response.headers.key?('X-Robots-Tag')).to eq(false)
      end
    end
  end

  describe "GET #new" do
    login_user
    it "assigns a new dance as @dance" do
      get :new, params: {}
      expect(assigns(:dance)).to be_a_new(Dance)
    end

    it "assigns @dialect_json" do
      get :new, params: {}
      expect(assigns(:dialect_json)).to be_a(String)
      editor_dialect = JSLibFigure.dialect_with_text_translated(subject.current_user.dialect)
      expect(assigns(:dialect_json)).to eq(editor_dialect.to_json)
    end

    describe "copying a dance" do
      let(:other_user) { FactoryGirl.create(:user) }

      it "does not disclose another user's private dance" do
        private_dance = FactoryGirl.create(:dance, user: other_user, publish: :off)
        expect {
          get :new, params: {copy_dance_id: private_dance.to_param}
        }.to raise_error(ActiveRecord::RecordNotFound)
      end

      it "allows copying another user's published dance" do
        dance = FactoryGirl.create(:dance, user: other_user, publish: :all)
        get :new, params: {copy_dance_id: dance.to_param}
        expect(assigns(:dance).title).to eq("#{dance.title} variation")
      end

      it "allows copying the current user's own private dance" do
        dance = FactoryGirl.create(:dance, user: subject.current_user, publish: :off)
        get :new, params: {copy_dance_id: dance.to_param}
        expect(assigns(:dance).title).to eq("#{dance.title} variation")
      end
    end
  end

  describe "GET #edit" do

    context 'regular user' do
      let (:user) { FactoryGirl.create(:user) }

      before(:each) do
        @request.env["devise.mapping"] = Devise.mappings[:user]
        sign_in user
      end

      it "assigns the requested dance as @dance" do
        @request.env['HTTP_REFERER'] = 'http://yahoo.com' # set it to whatever nonsense just to not get an error.
        dance = FactoryGirl.create(:dance)
        get :edit, params: {:id => dance.to_param}
        expect(assigns(:dance)).to eq(dance)
      end

      it "assigns @dialect_json" do
        dance = FactoryGirl.create(:dance, user: subject.current_user)
        get :edit, params: {:id => dance.to_param}
        expect(assigns(:dialect_json)).to be_a(String)
        editor_dialect = JSLibFigure.dialect_with_text_translated(subject.current_user.dialect)
        expect(assigns(:dialect_json)).to eq(editor_dialect.to_json)
      end

      it "does not render template if not owner" do
        @request.env['HTTP_REFERER'] = 'http://yahoo.com' # set it to whatever nonsense just to not get an error.
        dance = FactoryGirl.create(:dance)
        get :edit, params: {:id => dance.to_param}
        expect(response).to_not render_template("edit")
      end

      it "does render template if owner" do
        @request.env['HTTP_REFERER'] = 'http://yahoo.com' # set it to whatever nonsense just to not get an error.
        dance = FactoryGirl.create(:dance, user: user)
        get :edit, params: {:id => dance.to_param}
        expect(response).to render_template("edit")
      end

    end

    context 'admin user' do
      let (:admin_user) { FactoryGirl.create(:user, admin: true) }
      before(:each) do
        @request.env["devise.mapping"] = Devise.mappings[:user]
        sign_in admin_user
      end

      it 'renders the form' do
        @request.env['HTTP_REFERER'] = 'http://yahoo.com' # set it to whatever nonsense just to not get an error.
        dance = FactoryGirl.create(:dance)
        get :edit, params: {:id => dance.to_param}
        expect(response).to render_template("edit")
      end
      
    end
  end

  describe "POST #create" do
    login_user
    context "with valid params" do
      it "creates a new Dance" do
        expect {post :create, params: {:dance => valid_attributes}}.to change(Dance, :count).by(1)
      end

      it "assigns a newly created dance as @dance" do
        post :create, params: {:dance => valid_attributes}
        expect(assigns(:dance)).to be_a(Dance)
        expect(assigns(:dance)).to be_persisted
      end

      it "redirects to the created dance" do
        post :create, params: {:dance => valid_attributes}
        expect(response).to redirect_to(Dance.last)
      end

      it "saves attributes" do
        post :create, params: {:dance => valid_attributes}
        dance = Dance.last
        expect(dance.title).to eq(valid_attributes[:title])
        expect(dance.choreographer_name).to eq(valid_attributes[:choreographer_name])
        expect(dance.start_type).to eq(valid_attributes[:start_type])
        expect(dance.figures_json).to eq(valid_attributes[:figures_json])
        expect(dance.publish).to eq(valid_attributes[:publish])
      end
    end

    context "with invalid params" do
      it "assigns a newly created but unsaved dance as @dance" do
        post :create, params: {:dance => invalid_attributes}
        expect(assigns(:dance)).to be_a_new(Dance)
      end

      it "assigns @dialect_json" do
        post :create, params: {:dance => invalid_attributes}
        expect(assigns(:dialect_json)).to be_a(String)
        editor_dialect = JSLibFigure.dialect_with_text_translated(subject.current_user.dialect)
        expect(assigns(:dialect_json)).to eq(editor_dialect.to_json)
      end

      it "re-renders the 'new' template" do
        post :create, params: {:dance => invalid_attributes}
        expect(response).to render_template("new")
      end

      it "does not save a dance" do
        expect {post :create, params: {:dance => invalid_attributes}}.to change(Dance, :count).by(0)
      end
    end

    context "with a choreographer that does not exist" do
      let(:new_choreographer_name) { 'Brand New Caller' }

      it "does not create a choreographer for a non-admin" do
        expect {
          post :create, params: {:dance => valid_attributes.merge(choreographer_name: new_choreographer_name)}
        }.to_not change(Choreographer, :count)

        expect(assigns(:dance)).to be_a_new(Dance)
        expect(assigns(:dance).errors[:choreographer_name]).to be_present
        expect(response).to render_template("new")
      end

      it "lets an admin create the choreographer from the dance form" do
        @request.env["devise.mapping"] = Devise.mappings[:user]
        sign_in FactoryGirl.create(:user, admin: true)

        expect {
          post :create, params: {:dance => valid_attributes.merge(choreographer_name: new_choreographer_name)}
        }.to change(Choreographer, :count).by(1)

        expect(Dance.last.choreographer.name).to eq(new_choreographer_name)
      end
    end
  end

  describe "PUT #update" do
    login_user
    context "with valid params" do
      let(:dance) { FactoryGirl.create(:dance) }
      let(:new_attributes) { {choreographer_name: 'Abe Baker', start_type: 'four face four'} }
      before(:each) { @request.env['HTTP_REFERER'] = dance_url(dance) }

      xit "updates the requested dance" do
        put :update, params: {:id => dance.to_param, :dance => new_attributes}
        dance.reload
        expect(dance.start_type).to eq('four face four')
        expect(dance.choreographer.name).to eq('Abe Baker')
      end

      it "assigns the requested dance as @dance" do
        put :update, params: {:id => dance.to_param, :dance => valid_attributes}
        expect(assigns(:dance)).to eq(dance)
      end

      it "redirects to the dance" do
        put :update, params: {:id => dance.to_param, :dance => valid_attributes}
        expect(response).to redirect_to(dance)
      end
    end

    context "with invalid params" do
      login_user
      # I can't mark these pending, because then the test would succeed for the wrong reason.
      # it "assigns the dance as @dance" do
      #   dance = FactoryGirl.create(:dance)
      #   put :update, params: {:id => dance.to_param, :dance => invalid_attributes}
      #   expect(assigns(:dance)).to eq(dance)
      # end
      #
      # it "re-renders the 'edit' template" do
      #   dance = FactoryGirl.create(:dance)
      #   put :update, params: {:id => dance.to_param, :dance => invalid_attributes}
      #   expect(response).to render_template("edit")
      # end

      it "assigns @dialect_json" do
        dance = FactoryGirl.create(:dance, user: subject.current_user)
        post :update, params: {id: dance.to_param, dance: invalid_attributes}
        expect(assigns(:dialect_json)).to be_a(String)
        editor_dialect = JSLibFigure.dialect_with_text_translated(subject.current_user.dialect)
        expect(assigns(:dialect_json)).to eq(editor_dialect.to_json)
      end
    end
  end

  describe "DELETE #destroy" do
    login_user
    xit "destroys the requested dance" do
      @request.env['HTTP_REFERER'] = '/dances'
      dance = FactoryGirl.create(:dance)
      expect {delete :destroy, params: {:id => dance.to_param}}.to change(Dance, :count).by(-1)
    end

    it "redirects to the dances list" do
      @request.env['HTTP_REFERER'] = '/dances'
      dance = FactoryGirl.create(:dance)
      delete :destroy, params: {:id => dance.to_param}
      expect(response).to redirect_to(dances_url)
    end
  end
end
