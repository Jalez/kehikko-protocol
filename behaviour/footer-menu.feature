Feature: A footer item can live in the footer's ⋯ at every width
  A module may want a few footer items to read as one menu: a checklist of what a copy takes and the one Copy it sets
  up. It marks them `menu: true`, and the row's ⋯ holds them at every width, never the row itself. Items not marked
  are laid out as before, and a host built before the field draws marked items as it draws any other.

  Background:
    Given a footer of a count, two ticks and a Copy marked for the menu, and a Clear that is not

  Scenario Outline: The marked items are in ⋯ at <width> pixels, in the order declared
    When the footer is laid out at <width> pixels
    Then ⋯ holds the two ticks and then Copy, in that order
    And the row holds none of them

    Examples:
      | width |
      | 900   |
      | 380   |
      | 280   |
      | 200   |

  Scenario: An item not marked is laid out as before
    When the footer is laid out at 900 pixels
    Then the row holds Clear and the count

  Scenario: A text or a meter cannot be put in ⋯
    Then a text marked for the menu is read without the mark

  Scenario: A host built before the field draws the marked items as any other
    Given the package as released in 2.206.0
    When that host reads the footer and lays it out at 900 pixels
    Then it takes the footer, without the mark
    And its row holds the two ticks and Copy, as it holds any item
