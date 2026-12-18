Feature: A module asks the host about a person's pass with its launch key
  A module's server asks the host whether a single-use pass is one it minted for the person: a settings pass
  (hostVouches, GET /host/settings-pass) or a press pass (vouchPressPass, GET /host/press-pass). A host that holds
  every read under /host/ to the launch key answers only a program that carries it, so both send the key the host
  started the module with, as every other call to the host does.

  Scenario Outline: A module started with the launch key is vouched for
    Given a host that answers only a program carrying its launch key
    And a module server the host started, with its launch key
    When the module asks the host to vouch for a person's <kind> pass
    Then the host vouches for the person

    Examples:
      | kind     |
      | settings |
      | press    |

  Scenario Outline: A module started by hand, without the key, is not vouched for
    Given a host that answers only a program carrying its launch key
    And a module server started by hand, without a launch key
    When the module asks the host to vouch for a person's <kind> pass
    Then the host does not vouch for the person

    Examples:
      | kind     |
      | settings |
      | press    |
