require 'filter_dances'
require 'sort_parser'

class Api::V1::DancesController < ApplicationController
  DEFAULT_COUNT = 10
  MAX_COUNT = 100
  MAX_OFFSET = 1_000_000

  # This endpoint is read-only: it searches dances and never mutates state, so
  # a CSRF token would not protect anything. The session cookie is SameSite=Lax
  # (config/initializers/session_store.rb), so browsers do not attach it to a
  # cross-site POST. Revisit this if the API ever gains a write action.
  #
  # small security risk: dialetcs are snoopable with this
  skip_before_action :verify_authenticity_token

  # Rate limiting is handled by config/initializers/rack_attack.rb; the count
  # cap and filter guards below bound the work a single request can do.
  def index
    json = FilterDances.filter_dances(filter,
                                      count: count,
                                      offset: offset,
                                      dialect: dialect,
                                      sort_by: sort_by,
                                      user: current_user)
    render json: json
  rescue FilterDances::InvalidFilter => e
    render json: {error: e.message}, status: :bad_request
  end

  private
  def filter
    params[:filter] || ['figure', '*']
  end

  def sort_by
    params[:sort_by] || ""
  end

  def count
    clamp_integer_param(:count, DEFAULT_COUNT, 1, MAX_COUNT)
  end

  def offset
    clamp_integer_param(:offset, 0, 0, MAX_OFFSET)
  end

  # Missing, malformed or out-of-range values fall back to the default and then
  # are clamped, so a hand-written request cannot ask for an unbounded page.
  def clamp_integer_param(name, default, minimum, maximum)
    value = integer_param(name)
    value = default if value.nil?
    value.clamp(minimum, maximum)
  end

  def integer_param(name)
    p = params[name]
    case p
    when Integer                # path in production
      p
    when String                 # path for request specs, because: frustration!
      Integer(p)
    end
  rescue ArgumentError, TypeError
    nil
  end
end
