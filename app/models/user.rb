class User < ApplicationRecord
  # Include default devise modules. Others available are:
  # :confirmable and :omniauthable
  devise :database_authenticatable, :registerable,
         :recoverable, :rememberable, :trackable, :validatable,
         :lockable, :timeoutable
  has_many :dances, dependent: :destroy
  has_many :programs, -> { order Arel.sql("lower(title)") }, dependent: :destroy
  has_many :idioms, dependent: :destroy, class_name: 'Idiom::Idiom'
  has_many :duts, dependent: :destroy

  # spammers are signing up with usernames of 'https://spamsite.com' - disallow '/':
  validates :name, length: { in: 4..100 }, format: { without: Regexp.new('/'), message: "must not contain the character '/'"}

  enum :moderation, %w(unknown hermit owner collaborative), prefix: true

  # dialect translates cantanerous active record objects into a single
  # nested hash, more suitible for javascript manipulation.
  # example: user.dialect =>
  # {'moves' => {'gyre' => 'darcy',
  #              'allemande' => 'almond'},
  #  'dancers' {'ladles' => 'ravens',
  #             'gentlespoons' = >'larks'}}
  def dialect
    is = idioms
    {'moves'   => idioms_to_h(is.select {|i| i.is_a?(Idiom::Move)}),
     'dancers' => idioms_to_h(is.select {|i| i.is_a?(Idiom::Dancer)})
    }
  end

  def obfuscated_name
    name.gsub(/[a-z]([a-z])[a-z]/, '\1')
  end

  def destroy_if_deadbeat
    self.destroy if dances.length.zero? && idioms.length.zero? && programs.length.zero? && duts.length.zero?
  end

  private
  def idioms_to_h(idioms)
    h = {}
    idioms.each {|idiom| h[idiom.term] = idiom.substitution}
    h
  end
end
