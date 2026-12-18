Feature: The package says its own version
  A host built with this package says PACKAGE_VERSION as its module protocol: to modules, in the Updates menu, and
  when it decides whether it can run a module that needs a newer one. A module's build stamp says it as `protocol`.
  Both are package.json's version, in the source and in the committed build consumers install.

  Scenario Outline: The package says package.json's version
    Given the package's <copy>, as a consumer imports it
    Then its PACKAGE_VERSION is package.json's version
    And a module's build stamp names package.json's version as its protocol

    Examples:
      | copy   |
      | source |
      | build  |
