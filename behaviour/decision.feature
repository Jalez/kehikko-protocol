Feature: A decision travels from the agent to the Inbox and back

  Scenario: The agent offers two choices
    Given a decision reaches the Inbox
    Then the person can answer with Red or Blue
    And the person can reply in their own words

  Scenario: A permission check refuses an action
    Given a refusal reaches the Inbox
    Then the person can answer with Approve or Deny
    And the person can reply in their own words

  Scenario: The agent asks without suggesting an answer
    Given a question reaches the Inbox
    Then the question offers only a text field
    And the person can reply in their own words

  Scenario: Writing separately from a question
    Given a decision reaches the Inbox
    Then the person can write separately to each addressable conversation
