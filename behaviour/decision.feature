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

  Scenario: A review keeps its nested owner after adoption
    Given a review request belongs to Parent then Child
    Then opening the action and visiting its owner are separate presses

  Scenario: A step answer survives a reload without a conversation
    Given a Journey decision reaches the Inbox without an agent
    Then the saved answer survives pending and delivered reads

  Scenario: Two decisions ask the same question
    Given a decision reaches the Inbox
    Then only host-confirmed item identities reach the read tool and delivery handlers

  Scenario: Restart during delivery of a decision
    Given a decision reaches the Inbox
    Then only confirmed zero input can be delivered again

  Scenario: Only a direct answer can wake a conversation
    Given a decision reaches the Inbox
    Then an answer beyond two pages of notices is claimed alone
