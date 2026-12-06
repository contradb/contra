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
