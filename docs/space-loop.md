# One loop at every depth (2.138.0)

A step is a child space. A parent space starts work in its children, each child works in its own worktree, and
whose turn a child has is read from that child's own facts. There is no step key apart from space ids (`[]` is
Root), and nothing here has a branch for Root, the top level or any depth.

Back to the [index](README.md). Builds on [a space's subtree](subtree.md).

## A space's own facts

What a space holds of its own, kept by a planner in that space's own folder beside its plan:

```ts
SpaceOwn = {
  doneWhen?: { id, text, done }[],   // the outcomes that say what it is for
  marked?: { at, says? },            // the person's done mark
  aside?: { at },                    // set aside: nobody's turn, for now
  kind?: 'feature' | 'fix' | …,      // one short word (SPACE_KIND)
}
```

The file is `<space>/modules/<m>/steps.json`, `{ version, module, plan?, own? }`. `writeSpacePlan` writes the plan
and keeps `own`; `writeSpaceOwn` writes `own` and keeps the plan; `readSpacePlans` answers both (`own` null when the
file has none). A plan's steps that no start made a space of yet are the planner's **loose steps**: the same
`PlanStep`s as before, still carrying their own `doneWhen`, `marked` and `aside` until a start makes them a space.

## Which space a method asks about

`steps.list` and `steps.status` take `{ space }` at any depth (`stepsSpaceParams`); `{ epic }` is the older spelling
of `{ space: [epic] }`. `spaceOfAsk(params)` reads either. A host answers the loose steps of that space's plans.

`spaces.states { space }` takes `[]` for Root. Each child of the space asked about carries `turn` and `turnWhy`:
`spaceTurnOf` — the one rule, `turnOf` — over the child's own facts (its planners' `own.marked` / `own.aside`),
the conversations placed in it, its delivering refs and what holds it (`blocks` links). Every other row says
`turn: null`. Its `steps` rows are the loose steps of the space asked about, each naming that space as `parent`
(`top` stays as the older spelling, `''` for Root's plans).

`spaceKeyOf(ids)` and `spaceOfKey(key)` are the one key spelling (`a/b`, `''` for Root).

## Starting work in a space

`agent.tasks.start` as a module calls it takes `space` (its own place or a space under it, `[]` for Root); `step`
is the older spelling, which the host turns into the step's space. A body names one of the two, and a conversation
that only reads (`prepare`) names neither. `startSpaceOf(body)` says which.

The host holds every start — a page's Start, a module's call, a parent's `start_in_space` — to one guard and starts
it in that space's worktree. What the provider is sent carries `space` as the HOST decided it, never the caller's
word (`serviceRequest` drops the caller's), beside `folder` and `branch`.

`agent.tasks.stop` takes `forSpace`: the latest start in that space this module made (`stopTarget`, which reads
`StartedRecord.space`).

## The record is one per space

`record.add` and `record.read` take `space` (or, older, `step`): exactly one. `recordKeyOf({ space })` is
`space <a/b>` (Root's `space `). A host files a step's rows under the step's space once it knows it.

A door tool that acts on the space its caller was started in is marked `acts: 'caller-space'` (`CALLER_SPACE`). The
host's record of the start names that space (`DoorPlace.startedIn`); the tool is listed only to such a caller
(`toolsForCaller`), and `callerSpaceOf(place, args)` refuses, in `CALLER_SPACE_SAYS`, a call naming another space,
a step or an epic. `/serve`: `resolveCallerSpace`, `recordOnSpace`, `recordSpaceChange`. A row with a token is
added only when the token's conversation was started in that space or one above it: a parent's acts in its
children are rows on the children's records.

## An agent's change, and Take back (#181)

An agent's change is a `changed` row on the space's record, with `takeBack { op }` when it can be taken back.

- **How it lands** is the person's one setting per project, `AGENT_CHANGES_SETTING` ("Ask before agents change
  things"): `land` (default — at once, each with a Take back) or `ask` (proposed first). The host says which holds
  for a conversation in `DoorPlace.changes`, and `callerSpaceOf` hands it on; `changeLands(setting)` reads it.
- **Take back** goes through the host, as the person. A module that takes changes back provides the
  `changes.takeBack` service (`{ takeBack: '/api/…' }`). The host posts `takeBackParams` (`{ project, space, op,
  row }`) only for a row that module added, vouched as its own, and the module answers `takeBackResult`:
  `taken-back`, `refused` (with why: something now depends on it) or `gone`. The host adds a row saying what came
  of it (`TAKE_BACK_SAYS`).

## Work through the tree (notes 20)

Every conversation is told both directions, the same at Root and at every depth (`spacesWorkLine`, in `startNotes`;
`NOTES_VERSION` 20):

- **Down — delegate.** Work that fits a sub-space goes to that sub-space's conversation — started there with
  `start_in_space`, or its live conversation told — rather than done here or by the conversation's own subagents, so
  the sub-space has the context for just that task. When none fits and the work is substantial, it creates one with
  `edit_space` and starts there. Small glue it does itself.
- **Up — report.** Finished, blocked or needing a decision, it tells its parent space's conversation what was done,
  what is left and what is needed. Only a conversation with no parent conversation — Root, or a space whose parent
  has none live — asks the person directly.
