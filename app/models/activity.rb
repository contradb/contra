class Activity < ApplicationRecord
  TEXT_MAX_LENGTH = 10_000

  belongs_to :program, inverse_of: :activities
  belongs_to :dance, optional: true
  validates :text, length: { maximum: TEXT_MAX_LENGTH }, allow_nil: true
  validate :program_activity_count_within_limit, on: :create

  private
  # Program#activities_within_limit catches nested-attribute saves. This guard
  # also covers direct Activity creates (e.g. Program#append_new_activity).
  def program_activity_count_within_limit
    return if program.nil?
    if program.activities.count >= Program::MAX_ACTIVITIES
      errors.add(:base, "program has reached the maximum of #{Program::MAX_ACTIVITIES} activities")
    end
  end
end
