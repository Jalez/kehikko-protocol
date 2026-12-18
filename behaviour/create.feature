Feature: A new module starts from the template
  `kehikot-create <name>` makes a module from `template/`: every name filled in, installed against the protocol, and
  typechecked. A new module starts from it, never from a copy of another module, so a template that no longer builds
  stops every new module at its first command.

  Scenario: The template makes a module that typechecks and serves the shared way
    Given this package, packed as a consumer installs it
    When kehikot-create makes the module "generated"
    Then no placeholder is left in its files or their names
    And it typechecks
    And it takes its port the shared way
