Feature: An agent module keeps what it promises Kehikot
  What every agent module owes Kehikot, whatever program it runs (Claude Code, Codex, Vibe, OpenCode, Antigravity):
  every conversation can message, however it started; only the host starts a task, and a task is answered at once;
  what became of a task reaches the host; a task runs in the folder it is sent, held to reading when it only reads;
  an idle module asks nothing on a clock, and nothing it did not declare.

  Every scenario drives the real module on its own: its real doors, its real runs and a stand-in for its program,
  against a stand-in host of its own that is the only host the module can reach while the scenario lasts. It needs
  only what its own Given steps set up. The steps are the protocol's (`agentConformanceSteps` in
  kehikot-module-protocol/testing), and each Then is one check of src/testing/agent-checks.ts, named once here.

  A scenario whose Given does not describe the module (one that provides no agent.tasks, one whose test gives no
  launched conversation) owes nothing there, and passes.

  Background:
    Given a stand-in host that is the only host the module can reach

  # Messaging

  Scenario: A module that messages provides agent.delivery
    Given the module messages other conversations
    Then its manifest provides agent.delivery

  Scenario: The host's delivery knock is answered
    Given the module messages other conversations
    When the host knocks on its delivery route with a project
    Then it answers the knock with a delivery result

  Scenario: Every tool is listed to a conversation with no key
    When a conversation with no key asks the door for its tools
    Then every tool the module has is listed, and none only for a conversation it launched

  Scenario: The message tools take the conversation's key
    Given the module messages other conversations
    When a conversation with no key asks the door for its tools
    Then send_message and read_messages each take a place key

  Scenario: tell_finished takes the conversation's key
    Given the module messages other conversations
    And its door lists tell_finished
    When a conversation with no key asks the door for its tools
    Then tell_finished takes a place key

  Scenario: A conversation with no key is told in words why it cannot message
    Given the module messages other conversations
    When a conversation with no key sends a message
    Then it is refused, saying it is not placed and what to do

  Scenario: A conversation placed afterwards is given its key in words
    Given the module messages other conversations
    When a person places a conversation the module did not launch
    Then the conversation is told its key in words
    And that key is issued to the host for this module

  Scenario: A conversation placed afterwards sends with its key
    Given the module messages other conversations
    And a conversation the module did not launch, placed by a person
    When it sends a message with its key
    Then the placed conversation's message is sent

  Scenario: A conversation placed afterwards reads with its key
    Given the module messages other conversations
    And a conversation the module did not launch, placed by a person
    When it reads its messages with its key
    Then the placed conversation's messages are read

  Scenario: A conversation placed afterwards says how its turn ended
    Given the module messages other conversations
    And its door lists tell_finished
    And a conversation the module did not launch, placed by a person
    When it tells how its turn ended with its key
    Then the placed conversation's turn is told

  Scenario: A made-up key is refused
    Given the module messages other conversations
    When a conversation sends a message with a key nobody issued
    Then the made-up key is refused

  Scenario: A conversation's own id is not its key
    Given the module messages other conversations
    And a conversation the module did not launch, placed by a person
    When it sends a message with its own id as its key
    Then the id is refused as a key

  Scenario: A conversation the module launched is shown the message tools
    Given the module messages other conversations
    And a conversation the module launched, with the token on its door
    When that conversation asks the door for its tools
    Then the message tools are listed to it

  Scenario: A conversation the module launched sends with the token on its door
    Given the module messages other conversations
    And a conversation the module launched, with the token on its door
    When it sends a message with the token on its door
    Then the launched conversation's message is sent

  # Tasks

  Scenario: Only the host starts a task
    Given the module provides agent.tasks
    When a caller the host did not vouch for starts a task
    Then the start is refused as forbidden

  Scenario: A task is taken at once while its program is slow to boot
    Given the module provides agent.tasks
    And its program takes 20 seconds to boot
    When the host starts a task
    Then the start answers within a second
    And it accepts the task, naming a session that is still pending

  Scenario: A task whose program fails reaches the host as failed
    Given the module provides agent.tasks
    And its program fails as it starts
    When the host starts a task
    Then the host is told the task failed, and why

  Scenario: A task whose program starts reaches the host as started
    Given the module provides agent.tasks
    And its program boots
    When the host starts a task
    Then the host is told the task started, and its conversation

  Scenario Outline: A start that names a step is taken, and reports no other step
    Given the module provides agent.tasks
    And its program boots
    When the host starts "<a start>"
    Then it takes the start
    And the host is told no other step than the start said

    Examples:
      | a start                           |
      | a start that names a step         |
      | a start whose step cannot be read |

  # The folder a task runs in

  Scenario: A module that runs a task in its folder says so, and is held to it
    Given the module runs a task in the folder it is sent
    Then its agent.tasks says it takes a folder, and the test gives a worktree for it

  Scenario Outline: A task runs in the worktree it is sent, with git kept there
    Given the module runs a task in the folder it is sent
    And its program boots
    And a worktree "<where>" the project
    When the host starts a task in that worktree
    Then it takes the start in that worktree
    And its program runs in that folder
    And git there cannot reach the checkout above it
    And the folder is never taken for a project

    Examples:
      | where  |
      | inside |
      | beside |

  Scenario Outline: A folder that is no good is declined in words, and nothing runs
    Given the module runs a task in the folder it is sent
    And its program boots
    And a worktree "<where>" the project
    When the host starts a task in "<a folder>"
    Then the start in that folder is declined in words
    And its program runs nowhere for that folder

    Examples:
      | where  | a folder                                                   |
      | inside | one that is not absolute                                   |
      | inside | one with ..                                                |
      | inside | the project itself                                         |
      | inside | a folder that is nobody’s                                  |
      | inside | a folder of the project with no .git of its own            |
      | inside | one whose .git names a worktree that does not name it back |
      | inside | a file                                                     |
      | inside | a link to a worktree                                       |
      | inside | one that is not there                                      |
      | inside | something else than a folder                               |
      | inside | an empty one                                               |
      | beside | one that is not absolute                                   |
      | beside | one with ..                                                |
      | beside | the project itself                                         |
      | beside | a folder that is nobody’s                                  |
      | beside | a folder of the project with no .git of its own            |
      | beside | one whose .git names a worktree that does not name it back |
      | beside | a file                                                     |
      | beside | a link to a worktree                                       |
      | beside | one that is not there                                      |
      | beside | something else than a folder                               |
      | beside | an empty one                                               |

  Scenario Outline: A conversation is resumed in its folder
    Given the module runs a task in the folder it is sent
    And its program boots
    And a worktree "<where>" the project
    And a conversation a task started in that worktree
    When the person opens it again
    Then its program runs again in that folder, with git kept there

    Examples:
      | where  |
      | inside |
      | beside |

  Scenario Outline: A conversation is never resumed in a folder that is gone
    Given the module runs a task in the folder it is sent
    And its program boots
    And a worktree "<where>" the project
    And a conversation a task started in that worktree
    And the worktree is removed
    When the person opens it again
    Then it refuses in words to resume there
    And its program does not run there

    Examples:
      | where  |
      | inside |
      | beside |

  Scenario Outline: A conversation is never resumed in a folder with nothing of its worktree left
    Given the module runs a task in the folder it is sent
    And its program boots
    And a worktree "<where>" the project
    And a conversation a task started in that worktree
    And the worktree is removed
    And its folder is made again, empty
    When the person opens it again
    Then it refuses in words to resume there
    And its program does not run there

    Examples:
      | where  |
      | inside |
      | beside |

  # A conversation that only reads

  Scenario: A module that holds a conversation to reading says how, and is held to it
    Given the module holds a conversation to reading
    Then its agent.tasks says it takes prepare and says how it reads, and the test reads its program's runs

  Scenario Outline: Prepare is exactly true, or nothing runs
    Given the module holds a conversation to reading
    And its program boots
    When the host starts a task with prepare <said>
    Then the start with that prepare is declined
    And its program does not run for that prepare

    Examples:
      | said  |
      | "yes" |
      | 1     |
      | false |

  Scenario: An ordinary task is not held to reading
    Given the module holds a conversation to reading
    And its program boots
    When the host starts a task
    Then its program runs not held to reading, so the measure tells the two apart

  Scenario: A task that only reads is taken, run held to reading and reported
    Given the module holds a conversation to reading
    And its program boots
    When the host starts a task with prepare true
    Then it takes the start that only reads
    And its program runs held to reading
    And the host is told the conversation that only reads

  Scenario: A conversation that only reads is resumed held to reading
    Given the module holds a conversation to reading
    And its program boots
    And a conversation a task that only reads started
    When the person opens it again
    Then its program runs again held to reading

  # Asking the host

  Scenario: An idle module asks the host nothing on a clock
    Given the module messages other conversations
    And the module in its normal running state, with one idle session and no message
    When the host is watched once the first looks have passed
    Then the module asks it nothing more about a session it has already asked about

  Scenario: The module asks the host only what its manifest declares
    Given the module messages other conversations
    And a conversation the module did not launch, placed by a person
    When it sends a message with its key
    And it reads its messages with its key
    Then every question it asked the host is under a capability its manifest declares

  # The feature and the checks

  Scenario: Every check the conformance can make is named exactly once here
    Then every check of agent-checks.ts is named by exactly one step of this feature, and every name it names is a check
