# Chrome reports a node that React replaced between the find and the
# visibility check as UnknownError ("Node with given id does not belong to the
# document") instead of StaleElementReferenceError. The node is genuinely gone;
# treat it as invisible so Capybara's query can retry against the current DOM.
module ChromeStaleNodeSupport
  STALE_NODE_MESSAGE = "Node with given id does not belong to the document"

  def visible?
    super
  rescue Selenium::WebDriver::Error::UnknownError => error
    raise unless error.message.include?(STALE_NODE_MESSAGE)

    false
  end

  def disabled?
    super
  rescue Selenium::WebDriver::Error::UnknownError => error
    raise unless error.message.include?(STALE_NODE_MESSAGE)

    true
  end
end

# ChromeDriver can also raise this while Capybara reads text or filters a
# result set. Let Capybara's normal synchronize loop re-run the query; the
# replacement node is found on the next pass.
module ChromeStaleNodeRetry
  def catch_error?(error, errors = nil)
    if error.is_a?(Selenium::WebDriver::Error::UnknownError) &&
       error.message.include?(ChromeStaleNodeSupport::STALE_NODE_MESSAGE)
      return true
    end

    super
  end
end

Capybara::Selenium::ChromeNode.prepend(ChromeStaleNodeSupport)
Capybara::Node::Base.prepend(ChromeStaleNodeRetry)
