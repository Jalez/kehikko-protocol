Feature: Merge history on demand
  Scenario: A local calendar window crosses the autumn clock change
    When a page asks for sixty local days of merges
    Then the reply keeps partial and failed sources beside complete ones
    And only verified merges inside the requested interval pass
