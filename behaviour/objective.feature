Feature: Evidence for a standing review checklist
  Scenario: A reviewer returns to a change
    When the tracker reports a reply and a canceled run
    Then an older reading leaves the missing facts unknown

  Scenario: A renewed review request may name the earlier commit
    When a reviewer is asked again after a push
    Then an unknown reviewed commit leaves the request intact

  Scenario: Maintain the selected checklist without granting new authority
    When the person starts maintenance with a pull request override
    Then the holder can distinguish human judgment from unknown evidence
    And the page can pause maintenance without changing the selection
