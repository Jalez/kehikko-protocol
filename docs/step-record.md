# A step's record, the sections beside it, and tools that act on the caller's own step

2.124.0. Jalez/kehikko-protocol#185 and #186, part of Jalez/kehikko#486.

A step and the conversation started for it are spoken of as one. This page covers three things: one record per
step that you read top to bottom, the sections modules contribute beside it, and door tools that a step's
conversation uses to say things about its own step without naming any ids.

## The record (`step-record.ts`)

**The host keeps it**, one per step, the way it keeps the Inbox. A module adds rows and keeps no copy of its own.
A record is keyed `(project, step: { module, epic, id })`, the same way `steps.list` keys a step.

| method | capability | from | answered with |
|---|---|---|---|
| `record.add { step, token?, kind, text, more?, ref?, takeBack?, session?, person? }` | `steps:record` | a page, or a server naming its project | `recordAddResult`: `added` with `id`, `unknown` (no plan publishes that step), `declined` with `why` |
| `record.read { step, since? }` | `steps:read` | a page, or a server naming its project | `recordReadResult`: `{ rows, more }`, oldest first, at most `LIMITS.RECORD_READ` |

Both are listed in `hello.answersMore`. `content.changed` with `CONTENT_STEP_RECORD` (`'step-record'`) and the
step's `epic` says that new rows have arrived. A reader then reads again with `since` set to the `at` of its last
row.

### A row

`{ id, at, by: { module, session?, person? }, kind, text, more?, ref?, takeBack? }`.

| kind | what it is |
|---|---|
| `said` | What somebody said in the conversation: a summary of the turn, never a transcript. Agent modules add the conversation's turns as `said` and `did` rows. |
| `did` | What an agent did in a turn, in one line. |
| `changed` | What an agent changed through a door, with `takeBack { op }` when it can be taken back (#181). |
| `note` | A note somebody left on the step. |
| `link` | An issue or a change linked to the step, by its tracker `ref` (required). |
| `state` | The step was started, set aside, taken up again or closed. The host adds these rows itself. |

- **Text is text.** `text` is one line of at most `LIMITS.RECORD_TEXT` characters, with nothing hidden in it.
  `more` is plain text that keeps its line breaks. A host draws both as text, never as markup or a link, and
  never opens an address taken from them. A `link` row names a ref, which the host reads through its own tracker
  reading. A row never carries a URL.
- **The host stamps** `id`, `at` and `by.module` (the caller). `at` strictly grows within one record
  (`nextRecordAt`), so `since` never skips a row. `by.person` is the module's own word that the words or the act
  were the person's.
- **`token`**: the place token of the conversation the row comes from. When it is present, the host stamps
  `by.session` from the token's record, and adds the row only if the token names this same step. Otherwise it
  answers `declined`. Without a token, `session` is only the module's word.
- A host keeps at least `LIMITS.RECORD_KEPT` rows per step (`recordKept`). Pure helpers for a host: `recordRowOf`,
  `recordAfter`, `recordKey`, `sameStep`. `expectStepRecordConformance` in `/testing` checks a host's record.

## Sections beside it (`sections.ts`)

The sections around a record (the step's "inspector") are **contributed, never named**. A module declares them at
the top level of its manifest, and the step's page lays them all out by `order`, for example: whose turn 10, Done
when 15, version control 20, links 30. Adding a section takes one manifest line and no change to the page that
shows it. See [the manifest](manifest.md#sections-beside-a-steps-record-21240).

`sectionsFor('step', modules)` gives the layout. `sectionView(view, step)` fills in `{step}`, `{epic}` and
`{provider}`. The host frames the view the same way it frames the module, on the module's own origin. Later, the
same shape is meant to serve the Inbox's sections too, under another `for`.

## Door tools that act on the caller's own step (`caller-step.ts`)

A conversation started for a step (`agent.tasks.start { step }`) should be able to say *link this merge request*,
*note this*, *tick this Done when*, *I'm done* or *make a follow-up step* without naming any ids.

- **Mark it.** A door lists such a tool with `acts: 'caller-step'` (`doorToolSchema.acts`, `TOOL_ACTS`). It takes
  no `step` or `epic` argument.
- **The token is the authority.** The caller's place token names the conversation, and the host fills
  `DoorPlace.step` (`/host/place`) from **its own record of the start**: never from what an agent says, and never
  from a module's record alone (`recordedPlaceResult.place.step` is only a hint the host checks). The tool acts on
  that step and on no other.
- **The rule** is `callerStepOf(place, args)`. With no place it refuses with `CALLER_STEP_SAYS.noPlace`. With a
  place but no step it refuses with `noStep`. If the call names another step (a `step` object or id, or another
  `epic`), it refuses with `notYours`. Each refusal says in words that nothing was done and what to do instead.
- **Listed only to callers it can serve.** `toolsForCaller(tools, place)` lists the tool only when the token on the
  door's URL names a place that has a step. The host's own proxied doors (`/m/<module>`) filter the same way. A
  conversation gets its step when it starts, never afterwards, so a caller without one has nothing such a tool
  could do. This is the one exception to "list every tool" (2.96.0), and it applies only to tools marked this way.
  Never name one in `mcp.subjects`. A conversation placed afterwards still resolves through its `placeToken`
  argument (`resolveCallerStep`).
- **A change is a row with a Take back.** A tool that changes something answers `callerStepAnswerSchema`
  (`{ step, change?, row }`), where `change` has the shape of #181 (`stepChangeSchema`: `{ id, module, what, at,
  by, takeBack? }`). It also adds the change to the step's record as a `changed` row (`changeEntry`, then
  `record.add` with the caller's token).

```ts
import { callerTools, recordChange, resolveCallerStep } from 'kehikot-module-protocol/serve'

// tools/list
tools: await callerTools(allTools, query)
// tools/call, a tool marked acts: 'caller-step'
const mine = await resolveCallerStep(query, args)
if (!mine.ok) return text(mine.why, true)                 // refused in words; nothing done
const change = await linkRef(mine.step, args.ref)          // the module's own work, on mine.step only
const row = await recordChange(mine, change, { module: ID })
return text(change.what, false, { step: mine.step, change, row })
```

### Conformance

`expectCallerStepConformance({ door, tools, args? })` in `/testing` starts a stand-in host (`fakeCallerStepHost`)
that knows three callers: one started for a step, one started for none, and one it does not know. It checks that
the door:

1. lists the tools only to the caller that has a step, marked and taking no step;
2. refuses an unknown caller in words, and refuses the caller with no step in words;
3. refuses another step (as an object, as an id, or as another epic) in words, and adds no row when it refuses;
4. when given `args`, does its work for the caller's step, and records only on that step, with the token.

## What is not here yet

2.138.0: the record is one per space (`record.add/read { space }`), and pressing Take back is the host calling the
module's `changes.takeBack` service as the person, refused in words when something now depends on the change. See
[one loop at every depth](space-loop.md).
