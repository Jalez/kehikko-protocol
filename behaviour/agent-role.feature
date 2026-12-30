Feature: An agent tile wears its kehikko role on the icon
  Scenario: The host changes the role while the module stays open
    Given a compact agent tile greeted as primary
    When the host changes the role to secondary and then tertiary
    Then the crown clears on null, unknown and older contexts
