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
    And kehikot-check-module passes it

  # A manifest schema drops a field that does not parse rather than refuse the module, so a host runs it without its
  # help and says nothing. kehikot-check-module reads the manifest the module builds before the schema drops it.
  Scenario: The module check fails a manifest that drops what it declares
    Given this package, packed as a consumer installs it
    And kehikot-create makes the module "dropping"
    When its manifest declares help that does not parse
    Then kehikot-check-module fails it, saying "help was dropped"

  # Code is held strictly; a comment or the README naming another module is a warning to change, not a failure.
  Scenario: The module check fails code that names another module, and warns of a comment that does
    Given this package, packed as a consumer installs it
    And kehikot-create makes the module "coupled"
    When its code names kehikot.notes in a comment
    Then kehikot-check-module passes it
    And kehikot-check-module warns of it, saying "names, in a comment, kehikot.notes"
    When its code names kehikot.notes outside a comment
    Then kehikot-check-module fails it, saying "names kehikot.notes"

  Scenario: A mapped door lists exactly its registry keys
    Given this package, packed as a consumer installs it
    And kehikot-create makes the module "mapped"
    When its door lists a registry and the service names "write_diagram"
    Then kehikot-check-module passes it
    When its service instead names a nested key
    Then kehikot-check-module fails it, saying "names the tool absent"

  Scenario: A browser import follows the default after a Node condition
    Given this package, packed as a consumer installs it
    And kehikot-create makes the module "conditional"
    When its page imports a package with a Node branch and a browser default
    Then kehikot-check-module passes it
    When the browser default imports a builtin
    Then kehikot-check-module fails it, saying "browser.js → node:os"

  Scenario: A Node factory binds require only inside its block
    Given this package, packed as a consumer installs it
    And kehikot-create makes the module "factory"
    When its page includes a dependency with a Node factory
    Then kehikot-check-module passes it
    When the same dependency requires the same file outside the factory
    Then kehikot-check-module fails it, saying "backend.js → node:fs"
