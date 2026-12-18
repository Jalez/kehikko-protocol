Feature: Modules already released read a new host's greeting
  A module bundles the protocol it was built with and is never rebuilt for a new host. Every module released before
  2.118.0 reads `hello.answers` strictly: one name over 64 and it refuses the whole greeting and never draws. So a host
  says the 64 methods of 2.117.0 in `answers`, and every newer one in `answersMore`, which those modules strip.
  Each released copy is taken from its tag, as its modules bundle it.

  Scenario Outline: A module built with <version> takes a new host's greeting
    Given the package as released in <version>
    When a new host greets it with every method it answers and 40 newer ones
    Then it takes the greeting, with the 64 methods of 2.117.0 and nothing newer
    And it takes the greeting whatever answersMore holds
    And its page says it is ready once, knowing the 64
    But a greeting with a 65th name in answers it refuses whole

    Examples:
      | version |
      | 2.104.0 |
      | 2.115.0 |
      | 2.117.0 |

  Scenario: The names a host says in answers are the released 2.117.0's
    Given the package as released in 2.117.0
    Then its methods are the 64 a host says in answers

  Scenario: A 1.3.0 module takes a greeting with fields it does not know
    Given the package as released in 1.3.0
    When a host greets it with what it answers and whether it draws headers
    Then it takes the greeting, and keeps neither field it does not know
    And this package reads the greeting that host sends
