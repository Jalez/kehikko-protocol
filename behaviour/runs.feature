Feature: Published run outcomes
  Scenario: A lost outcome replaces a previous pass
    When a publisher records a lost outcome and a genuine cancellation
    Then readers distinguish them and the earlier pass stays superseded
    And malformed outcome markers invalidate only their own rows
