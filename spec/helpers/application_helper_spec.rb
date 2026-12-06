require 'rails_helper'

describe DancesHelper, type: :helper do
  describe 'conditional_classes' do
    it { expect(helper.conditional_classes(test: true, thens: 'extra', always: 'base')).to eq('base extra') }
    it { expect(helper.conditional_classes(test: false, thens: 'extra', always: 'base')).to eq('base') }
    it { expect(helper.conditional_classes(test: true, thens: 'extra', elses: 'else', always: 'base')).to eq('base extra') }
    it { expect(helper.conditional_classes(test: false, thens: 'extra', elses: 'else', always: 'base')).to eq('base else') }
    it { expect(helper.conditional_classes(test: true, thens: 'extra')).to eq('extra') }
    it { expect(helper.conditional_classes(test: false, thens: 'extra')).to eq('') }
  end

  describe 'guess_title_text' do
    it 'prefers @titlebar' do
      helper.instance_variable_set(:@titlebar, 'Custom Title')
      helper.instance_variable_set(:@dance, FactoryGirl.build(:dance, title: 'Other'))
      expect(helper.guess_title_text('dances')).to eq('Custom Title | Dance | Contra')
    end

    it 'uses the singularized controller instance variable' do
      helper.instance_variable_set(:@dance, FactoryGirl.build(:dance, title: 'My Dance'))
      expect(helper.guess_title_text('dances')).to eq('My Dance | Dance | Contra')
    end

    it 'uses a string instance variable' do
      helper.instance_variable_set(:@figure, 'swing')
      expect(helper.guess_title_text('figures')).to eq('swing | Figure | Contra')
    end

    it 'falls back when no instance variable is set' do
      expect(helper.guess_title_text('dances')).to eq('Dance | Contra')
    end

    it 'does not evaluate the controller name as code' do
      expect(helper.guess_title_text("not a controller")).to eq('Contra')
      expect(helper.guess_title_text("dance') || system('id")).to eq('Contra')
    end
  end
end

describe ApplicationHelper, type: :helper do
  describe '#renderMarkdownHtmlOk' do
    it 'renders ordinary markdown' do
      expect(helper.renderMarkdownHtmlOk('*emphasized* and **strong**')).to include('<em>emphasized</em> and <strong>strong</strong>')
    end

    it 'keeps the <u> and <s> tags the lingo highlighter produces' do
      html = helper.renderMarkdownHtmlOk('<u>box circulate</u> and <s>women</s>')
      expect(html).to include('<u>box circulate</u>')
      expect(html).to include('<s>women</s>')
    end

    it 'strips script tags' do
      html = helper.renderMarkdownHtmlOk('<script>alert("pwned")</script>')
      expect(html).not_to include('<script')
      expect(html).not_to include('</script')
    end

    it 'strips event handler attributes from otherwise allowed tags' do
      html = helper.renderMarkdownHtmlOk('<img src="x" onerror="alert(1)">')
      expect(html).not_to include('onerror')
      expect(html).to include('<img')
    end

    it 'strips dangerous link protocols' do
      html = helper.renderMarkdownHtmlOk('<a href="javascript:alert(1)">click</a>')
      expect(html).not_to include('javascript:')
      expect(html).to include('click')
    end

    it 'strips form and iframe injection' do
      html = helper.renderMarkdownHtmlOk('<form action="/dances"><input name="x"></form><iframe src="/dances"></iframe>')
      expect(html).not_to include('<form')
      expect(html).not_to include('<iframe')
    end

    it 'strips attacker-supplied style and class attributes so notes cannot redraw the page' do
      html = helper.renderMarkdownHtmlOk('<div class="navbar" style="position:fixed;top:0">covered</div>')
      expect(html).not_to include('class="navbar"')
      expect(html).not_to include('style=')
    end
  end
end
