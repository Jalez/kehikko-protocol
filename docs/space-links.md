# Links between spaces and threads

2.121.0. The shapes and rules behind the links between a project's spaces (`space-links.ts`) and the threads between
conversations (`threads.ts`). 2.137.0: the kehikko flows (`kehikko-flows.ts`, deprecated in 2.130.0) were removed. Shapes and pure rules only; the files, the tools and the drawing are the host's. No method is added:
a host reads its own files and answers its own page.

## Two kinds of link

- **blocks** runs from → to: `to` waits until `from` is done (`BLOCKS_MEANS`).
- **shares** has no direction. Its meaning is said ONCE, in `SHARES_MEANS`, and every host, door and note says those
  words: *two spaces that share are kept informed of each other, may read each other’s work, and are drawn as related;
  sharing never makes anything wait.* A change of meaning is a change of that sentence.

**Sibling sub-spaces share by rule** (`SIBLINGS_SHARE`): two spaces with the same parent are kept informed of each other
without a link. That is not stored and not drawn — a line between every two siblings would be n² lines. Top-level
spaces share only by a link. `sharesOf(tree, links, space)` gives both, a sibling that is linked too said as a link.

## One source of truth per relation

The order of the steps of ONE plan belongs to the plan (`planStepSchema.after`, written by the module that keeps it,
Journeys with `set_dependency`). A host draws it as blocks edges "from the plan" and never copies it:

- steps and their order exist before any space does: a step's space is made only at Start;
- `steps.status` already reads `blocked` from the plan;
- the plan is the document the person reads top to bottom.

Writing the order in two places would make two halves that quietly disagree. So a link holds only what a plan cannot
say: blocks across epics, to a space that has no step, between a step's space and a space that is none, and every
shares link. `linkRefusal` sends a blocks link between two steps of the same plan back to it, naming the plan and its
tool, and looks for a loop over the links and the plans' order together.

## The file

`.kehikot/host/space-links.json`, committed with the project like `spaces.json` (it says how the project's work is
arranged), written only by the host:

```ts
{ version: 1,
  links: Array<{ from: string[]; to: string[]; kind: 'blocks' | 'shares'; at: string; by?: { module; name } }> }
```

- `from` and `to` are paths of space ids, root first. `by` is the agent's module that made it; absent, the person's
  (and a link the person kept). A shares link is stored once, its ends in order (`normalLink`, `linkKey`).
- Read one link at a time (`spaceLinksFileSchema`): a link a reader cannot read is left out, never the file. A file
  of another version, or not this shape at all, does not parse: the host shows no links, says why, and never writes
  over it. An older host ignores the file.
- At most `LIMITS.SPACE_LINKS` (500) links and `LIMITS.SPACE_BLOCKS_INTO` (32) blocks into one space.
- When a space moves, a host rewrites the paths; when it is removed, its links go.

## `linkRefusal`

Why a new link is refused, in words, or null. In order: an end that is no space ("There is no space x in this
project."); a link to itself; a space and one it holds or is held by ("A space cannot block a space it holds or is
held by."); the same link again ("Already linked so; nothing changed."); two steps of one plan ("Login and Session
store are both steps of Auth's plan in Journeys; their order is the plan's. Change it there (set_dependency)."); the
limits; and a blocks link that closes a loop, found depth-first and named: "That would make a loop: Login waits for
Docs, which waits for Login. Nothing was linked." Removing a link, whose it is and how often an agent may link are the
host's.

## A space's state

`spaceStateOf` is a pure rule like `turnOf`, so every host draws the same space the same way: the worst of its live
conversations first (one waits → `you`, one works → `working`), then its step's turn (`done`, `you`, `agent`,
`blocked`, `aside`), then its blocks links (one not done → `blocked`), then `ready` for a step nobody is on or a space
whose blocks are all done, else `idle`. Facts that are missing never make a space done and never free it.
`summaryStateOf` says a folded space by its worst sub-space.

A badge is an icon alone (`STATE_ICONS`, Lucide names: `circle-help`, `check`, `activity`, `lock`, `play`, `pause`);
its word (`SPACE_STATE_WORDS`) is its tooltip and its spoken name. Never colour alone.

## Kehikko flows

Removed in 2.137.0 (deprecated in 2.130.0: a space has one kehikko). A current host neither reads nor writes
`kehikko-flows.json`; what one space hands another is a link between spaces.

## Threads

`threadsOf(messages)` derives threads from the messages a host keeps; nothing new is stored. A `question` with no
`replyTo` opens one; a message joins through its `replyTo` chain, or by the same `thread` name between the same two
conversations. Each is `{ root, a, b, replies, open, at }`: `open` when the last message is a question nobody answered
after it.

## What agents are told

Notes 13 (`mapLine`; notes 19 call them the spaces' tree and links) tell every running session, once, of the host's tools — `read_map`, `link_spaces` (before notes
17 also `link_kehikot`, and before notes 15 `propose_orchestration`) — where the door lists them, what blocks and shares mean, that siblings share
without a link, and that a plan's order is changed in the plan. A project can turn "Map and flows" off; the tools then
say so and change nothing.

## When a method is added

None is in 2.121.0: the Map reads the host's own page-only routes. A method for these (say `spaces.links`, for a module
to read them) goes at the END of `METHODS` and into `ANSWERS_MORE_METHODS`, never into `hello.answers`.

## A space's chain (2.145.0)

Sub-space-driven work favours a linear path to done (Jalez/kehikko#579). `chainOf(tree, chainEdges(links, plans), space,
isDone)` reads a space's sub-spaces as that chain, the same at Root (`[]`) and at every depth, from the ONE "after"
relation: blocks links and plans' order together (`chainEdges`), never a second set. An edge deeper in the subtree counts
between the two children it runs across. It answers:

- `order`: the sub-spaces, each after everything it comes after; ties in tree order.
- `unconnected`: those linked to no sibling, each with where it would fit (after the chain's last link, then after one
  another). A suggestion, never forced: a piece that truly depends on none of the others may run beside them, said why.
- `next`: the first not done whose predecessors are all done: what running the sub-spaces hands out next.
- `done`: the space's own done by its chain: every last link done (null with no sub-spaces).

`nextUpLine` ("Next up: Auth › Build (auth/build) …") and `unconnectedLine` are the words a host's my_place and Inbox,
and the Map, say of it.
