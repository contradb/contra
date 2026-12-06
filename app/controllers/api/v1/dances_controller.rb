require 'filter_dances'
require 'sort_parser'

class Api::V1::DancesController < ApplicationController
  # This endpoint is read-only: it searches dances and never mutates state, so
  # a CSRF token would not protect anything. The session cookie is SameSite=Lax
  # (config/initializers/session_store.rb), so browsers do not attach it to a
  # cross-site POST. Revisit this if the API ever gains a write action.
  #
  # small security risk: dialetcs are snoopable with this
  skip_before_action :verify_authenticity_token

  def index
    json = FilterDances.filter_dances(filter,
                                      count: count,
                                      offset: offset,
                                      dialect: dialect,
                                      sort_by: sort_by,
                                      user: current_user)
    render json: json
  end

  private
  def filter
    params[:filter] || ['figure', '*']
  end

  def sort_by
    params[:sort_by] || ""
  end

  def count
    default_integer_param(:count, 10)
  end

  def offset
    default_integer_param(:offset, 0)
  end

  def default_integer_param(s, default)
    p = params[s]
    case p
    when Integer                # path in production
      p
    when String                 # path for request specs, because: frustration!
      Integer(p)
    else
      default
    end
  end
end
