# The spaces' map, for a module (2.132.0)

A host keeps a project's spaces (`spaces.json`), the links between them (`space-links.json`, see
[links between spaces](space-links.md)) and what it knows of each space's conversations. A module that
draws the map — or serves an agent the tools to read and link spaces — reads and edits all of it through
these methods, and never through the files.

| method | capability | from | answers |
|---|---|---|---|
| `spaces.tree` | `spaces:read` | page, server (naming its project) | `spacesTreeResult`: the tree at every depth, each space with its kehikko (2.134.0), and the finished spaces |
| `spaces.links` | `spaces:read` | page, server (naming its project) | `spacesLinksResult`: every link with `by`, `session`, `why`, `stacked`; the plans' order (`source: 'plan'`); `off` when the file does not read |
| `spaces.states` | `spaces:read` | page, server (naming its project) | `spacesStatesResult`: each space's `state` and `why` (`spaceStateOf`), `watched`, `parent`, `finished`; the root's `parent`; the plans' steps of the space asked about, started or not (2.134.0) |
| `spaces.link` | `spaces:links` | page (the person's), server (an agent's, `token`) | `spacesLinkResult` |
| `spaces.parent` | `spaces:links` | page only | `spacesParentResult` |
| `spaces.create` (2.144.0) | `parts:set` | page (on the person's press) | `spacesCreateResult`: the new space's whole path; `space: []` makes a top-level space, any path a sub-space at any depth |
| `spaces.sections` (2.158.0) | `parts:set` | page, server (naming its project) | `spacesSectionsResult`: one edit of a space's sections (`[]`: Root), and the sections after |
| `spaces.describe` (2.159.0) | `parts:set` | page, server (naming its project) | `spacesDescribeResult`: a space's summary, at any depth, and the summary after |
| `spaces.runs` (2.161.0) | `spaces:read` | page, server (naming its project) | `spacesRunsResult`: the runs spaces started at work, the starts waiting for a limit, and the limits, in a space and its subtree |
| `spaces.unqueue` (2.161.0) | `spaces:links` | page only, on the person's press | `spacesUnqueueResult` |

## Whose an edit is

Where the call came from decides, never a field the caller sets (`spaceLinkCallRefusal`):

- **From a page** the edit is the PERSON's. It needs their fresh press in the frame, passes no `token`, and a
  link it adds has no `by`. Every act is theirs: `add`, `remove` (any link), `take-back` (an agent's link),
  `keep` (an agent's link made theirs), `stack`, `unstack`.
- **From a server** the edit is an AGENT's, for the conversation whose place token it passes. The host signs
  the link with that conversation's module (`by`), keeps the conversation and `why` beside it, holds it to its
  pace (per conversation and per project) and to `linkRefusal`, and refuses `keep` and `take-back` (the
  person's verdicts) and removing a link the person made (`spaceLinkOwnerRefusal`).

`spaces.parent` and `spaces.unqueue` are the person's alone: from a page, on their press (`SPACE_PRESSED_METHODS`;
`spacePressRefusal` is the one rule for both). Neither is in `SERVER_METHODS`, so an agent never asks them. `[]`
names the project itself, the root.

## Following changes

The host announces `CONTENT_SPACES` (epic null) in `context.content` whenever anything these answer may have
changed. Re-read on a different `contentStamp(content, { sources: [CONTENT_SPACES] })`; never poll.

## Opening a space

Going to a space from a node is `view.goto` with `space` (2.89.0) and its `epic`; no method here.

## Each space's kehikko (2.134.0)

One space has one kehikko. Each node of `spaces.tree` says the one it uses (`kehikko`: `key`, `name`, `id` —
the number read_canvas prints — and `own`), and `root.kehikko` the root space's. `own: false` means the space has
none of its own and uses the one of the nearest space above it that has one (up to the root), or, with none
anywhere, the project's first. Null from an older host. Swapping a space's kehikko stays the person's, in the
host; a module only shows it.

## The plans' steps, started or not (2.134.0)

`spaces.states` with `space` also answers `steps`: every step of the plans of the top-level space `space` is in,
in plan order (`spaceStepRowSchema`) — `module`, `id`, `title`, `after` (the ids of the steps of the same plan it
waits for), `space` (the space a start made for it; null when it has none yet), `plan` (the plan's module as the
person reads it), `state` and `why`. A step with no space is what a map draws as a ghost: planned, not started.
`steps.list` gives the steps but not where each was started; this does, so a module needs no host-internal table.

## A project by its name or id (2.134.0)

A module's door that takes a `project` argument the way the host's own door does — folder, name or id — resolves
it with `resolveDoorProject` (`/serve`), which asks the host's `GET /host/project-named` for anything that is not an
absolute folder. See [serving](serving.md#a-project-by-its-name-or-id-21340).

## Sections (2.158.0)

A space may group its sub-spaces in sections: an ordered list of named groups, the same at every depth, Root's
too. A map draws them as columns, a list as headings. The host keeps them with the tree and is their one writer.

- `spaces.tree` carries each node's `sections` (`[{ id, name }]`, in order) and `section`, the id of the section
  of its parent it is in (null for none); Root's sections are `root.sections`. Both read leniently: `[]` and null
  from an older host.
- A child in no section, or naming a section its parent no longer has, is in none. `bySection(children,
  sections)` is THE grouping: the children in none first, then each section in order (an empty one too, so a
  child can be dropped into it). Group with it, never with a copy.
- `spaces.sections` makes one edit: `add` (`name`, `after`: null for first, absent for last; the host makes the
  id with `sectionIdFor`, kept through renames), `rename`, `move` (`after`), `remove` (its children are left in
  none), and `place` (child `child` of `space` into `section`, null for none). `editSections` is the edit itself,
  pure, so a host and a test do the same thing.
- Sections have no owner. The parent space's conversation usually sets them, but the person, any agent and any
  module may change them, from a page or a server, under `parts:set`. A change is announced with
  `CONTENT_SPACES`.

## Summaries (2.159.0)

Every space says what it provides in a summary of at most `LIMITS.SPACE_SUMMARY_WORDS` (10) words, the same at
every depth. A map shows it on the space's node, a list beside its name. The host keeps it in the space's record and
is its one writer. Root is the project itself and has none.

- `spaces.tree` carries each node's `summary`, null for a space that has none: one made before summaries, or from
  an older host. Read leniently (`spaceSummarySchema`).
- A new space is made with one. `spaces.create` takes `summary`; it is optional on the wire so an older module's
  call still parses, but a host from 2.159.0 declines a create without one. `summaryRefusal` is THE check, for every
  way in and for a page's form: missing, empty, or longer than the limit, it says why in words naming the limit.
- `spaces.describe { space, summary }` changes one, at any depth.
- Summaries have no owner: the person, any agent and any module may change one, from a page or a server, under
  `parts:set`. A change is announced with `CONTENT_SPACES`.
- A conversation is told which of its sub-spaces have none (`missingSummaryLine`), so it gives each one.

## Space runs (2.161.0)

A space's conversation starts work in its sub-spaces (`start_in_space`); while the person's limits are full, a start
waits in that conversation's queue (at most `ORCHESTRATION.QUEUED`, 10) and starts when a limit frees. The host keeps
the runs, the queues and the limits. `spaces.runs { space? }` reads them for one space and its whole subtree
(`inSubtree`), `[]` or absent for Root, the whole project — the same rule at every depth:

- `runs`, oldest first: each run at work — `id` (the host's start), `space`, `title`, the agent `module` and its
  `session` (null while it is still starting), `since`, and `by`.
- `waiting`, by queue and place: each start waiting — `id`, `space`, `title`, `queue` (the space whose
  conversation's queue it waits in), `place` (1 is next), `since` (when it was queued), `waits` (the full limit:
  `at-work`, `starts-an-hour` or `depth`, with `count` of `of`), and `by`.
- `limits`: the person's `atWork`, `startsAnHour` and `depth` as in force (`ORCHESTRATOR_SETTINGS`), and `queued`, how
  many starts one queue holds.
- `by` is who started or queued it: the person (`module` null), or a space's conversation — its agent `module`,
  `session`, the `space` it is the conversation of, and `name`, the module's registered name.

`spaces.unqueue { id }` cancels ONE waiting start, by the `id` `spaces.runs` gave it: `changed`, and whoever queued it
is told; `unchanged` when it no longer waits (it started, or is gone); `declined` with `why`. It is the person's alone,
from a page on their press (see [whose an edit is](#whose-an-edit-is)). A run at work is not cancelled here.

A start queued, started, cancelled or refused, a run ending, and a limit changed are announced with `CONTENT_SPACES`;
re-read on it, never on a timer (`NEWS_FOR_METHOD['spaces.runs']`).

2.167.0: `spaces.runs { everywhere: true }` answers every project the host knows at once: each run and waiting start
carries its `project` (the permanent id), and `projects` lists each project with runs or waiting starts, by name, with
its own `limits` (limits are a project's, never the machine's). Its news is `CONTENT_SPACES_EVERYWHERE`, which the host
moves in the context of whatever project is open whenever any project's runs change.

## Walking the tree (2.135.0)

`eachSpace(tree)` lists every space depth first with its path of ids; `mapSpaces(tree, make)` makes the tree into
another of the same shape. Both take any nodes with `id` and `children`. Walk a tree of spaces with these, never with a
copy, so every rule is the same at every depth.
