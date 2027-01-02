Feature: Smoke a bundle with a scratch host and scratch state

  Scenario: A release smoke ignores host settings and credentials from its caller and bundle dotenv
    Then a scratch bundle starts with only the smoke host and scratch state
