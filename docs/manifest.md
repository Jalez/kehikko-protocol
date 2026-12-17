# The manifest

What a module says about itself at the well-known path: every field of `manifestSchema`, what a module says it reacts to, its tags, and how a protocol range is read.

This is the reasoning, not the reference: the shapes themselves, with their bounds, are in the source and show on hover. The first half is the overview that used to be in the README; the second half is the note that used to stand above each symbol in the source, under that symbol's name.

Back to the [index](README.md).

## Overview

### What a module says it reacts to

`reacts` is the other half of the registry sentence, and it is the half that had
been missing. A host reading manifests can already say who SENDS: `emits` names
a format, and `passage:set` and `selection:set` in `declares.uses` name a module
that can put something in front of every framed pane on a canvas. It could not
say who RECEIVES a context, because nothing in a manifest said so — every framed
module is handed the whole context, so receiving one distinguished nobody.

So `reacts` is a top-level array of context kinds, and `REACTS_TO` is the
vocabulary this version knows: `passage`, `selection`, `containers`,
`dispositions`, `tracker`, `content` and `parts`. A
registry can now put "Consumes: X, Y" beside "Provides to: Z, W" and mean
something by both.

`containers` is the third and the first whose other end is partly
the host. `context.containers` lists every container on the kehikko: which
module, whether a person has picked it out as a target, and what it says it is
showing — references and places in documents, sent with `showing.set` under
`showing:set`. A module that files things against references and documents
reads it to show what belongs to everything on the canvas, and to narrow to the
containers that are picked out. The essays on `showingSchema` and
`containerSchema` in `src/wire.ts` are the argument, including why `passage` and
`selection` could not already say it and what a host may fold into the list.

Three things about it, and each is load-bearing:

**It is not a permission, and must never become one.** A context is broadcast to
every framed module. A host that skipped the broadcast to frames which had not
declared an interest would have invented a permission over something it was
already sending, and would have made a forgotten word in a manifest into a
module that fails silently from the inside. A module that declares nothing here
behaves exactly as it did; a module that declares everything gains nothing. The
penalty for lying is being wrong in a list.

**It is not beside `declares.uses`, on purpose.** A capability is what a module
asks the host FOR. This is what a module says it DOES with what it is already
given. Two arrays of short lowercase words in one object, pointing in opposite
directions, is how one of them eventually gets checked the way the other is.

**It is not folded into `extensions.consumes`.** An extension is *carried*: the
host reads both manifests and posts the payload into a frame, so the host may
vouch for both ends. A context is *broadcast*, and what a module writes here is
its own account of itself, which no host can check. Merging the two arrays would
merge a claim a host can stand behind with one it cannot.

The open epic is deliberately not in the vocabulary: `modes[].scope` already
says whether a module follows the reader, and `declares.prompt` already says
whether it wants a prompt. The rule for adding a word is that no other field in
the manifest already says it.

### Where a module files itself

`tags` is a short list of category words a module gives about itself, most
fitting first: `tags: ['code', 'review']`. A host that lists modules can then
group and search them without a table of which module is which, and somebody's
own module is shelved by the same rule as a first-party one.

The words this version suggests are in `TAGS`:

| tag | for |
| --- | --- |
| `planning` | deciding what the work is: journeys, references, checklists |
| `reading` | reading a document somebody else wrote |
| `writing` | writing one: a paper, a deck, notes |
| `code` | looking at and working in source |
| `review` | judging a change before it lands |
| `agents` | running agents and hearing back from them |
| `tests` | running checks and reading what they said |

**It is a suggestion, and nothing is checked against it.** The same rule as
`reacts`: a word no host has heard of is carried as written and drawn as it is.
What is checked is the shape — lowercase, starting with a letter, letters,
digits and hyphens, at most `LIMITS.TAG` long, at most `LIMITS.TAGS` of them —
because a tag ends up in a heading and a search box.

**The order is the meaning.** The first tag is the module's primary category,
which is where a host that shows each module once puts it. The rest only widen
what a search finds.

Empty by default, so the field is additive: a manifest that says nothing parses
to a module with no category, and a host files it under whatever it calls
"other".

### A module's data has a version of its own

`dataVersion` is a positive integer naming the format a module writes under
`<project>/.kehikot/<module>/`. Absent means 1, so every manifest written before
it parses unchanged.

It exists because a host may run more than one release of a module against one
project — a container pinned to `v1.2.0` beside one on the latest. Data stays
shared between them, so a newer release that migrated the files could leave an
older one reading something it does not understand. A host records, per project
and module, the highest `dataVersion` that has run there, and refuses — with a
sentence saying why — to run a release that declares a lower one.

It is not `version`. `version` is the program's own string, which this protocol
never parses; most releases change it and leave the data format alone, and a
host that compared `version` would refuse every harmless downgrade. Raise
`dataVersion` in the one release that first writes data an earlier release
cannot read, and at no other time.

### A module's icon (2.14.0)

`icon` is the icon a module is known by: a **key** of `MODULE_ICONS`, which a
host draws from its own icon set beside the module's name wherever it lists the
module — the modules menu, What's new, the module's settings. It is never a
path, a URL or markup, and a host fetches nothing for it.

```json
{ "icon": "brand:latex" }
```

A key is a set, a colon and a name:

- `lucide:<name>` — a [Lucide](https://lucide.dev) icon, by Lucide's own name
  (`lucide:route`, `lucide:square-terminal`), as `HEADER_ICONS` uses them. The
  set is `LUCIDE_MODULE_ICONS`.
- `brand:<slug>` — the mark of a third-party tool the module fronts, by its
  [Simple Icons](https://simpleicons.org) slug (`brand:latex` for a paper
  written in LaTeX, `brand:claude` for a Claude Code session,
  `brand:googlechrome` for a browser). The set is `BRAND_MODULE_ICONS`.

Pick the brand of the tool when the module provides one specific third-party
tool, and a Lucide icon otherwise. A brand mark **identifies the integrated
tool and nothing else**: those marks are their owners' trademarks, a module
showing one says it works with that tool, never that the tool's owner made,
endorses or ships the module, and a module that does not front that tool does
not use its mark. A host draws every icon in one colour — the text's — so a
brand mark sits in the theme like any other icon and colour is never what tells
two modules apart.

Why a closed vocabulary, and why not `HEADER_ICONS`. A module's strings are
text a stranger wrote, and an image URL is a fetch a stranger chose: the field
held one before 2.14.0, and no host drew it. A key cannot point anywhere, and a
fixed set is something every host can draw the same way. It is a contract, not
a refusal: the schema still takes any short string, so no manifest is refused
over its icon, and a host draws a string it does not know (an older URL, a name
from a newer protocol) as its own neutral icon. `HEADER_ICONS` names acts — a
check, a play, an undo — and this set names identities; keeping them apart
keeps brand marks out of a module's buttons.

A host may know the icon of a module it has not installed yet (the Kehikot
host's list of official modules carries one per entry); what the running module
declares wins over that. `isModuleIcon` says whether a string is a key, and
`moduleIconParts` splits one into its set and name.

### `health`

It is in the schema, bounded, and carried on the parsed manifest.

It is worth explaining because it has an obvious smell: nothing fetches it. A
field in a published schema that no consumer reads is usually a promise nobody
is keeping, and the honest move is to delete it and add it back when something
needs it. Two things make this one different.

First, this package describes a wire, not an implementation. "No host polls it
yet" is a fact about today's hosts; the shape is written against by module
authors and read by however many hosts exist, and removing the field would make
every manifest already carrying it fail to parse.

Second — the real argument — the day something *does* poll it, that something
will be a process making a request to whatever address a stranger's manifest
named. That is precisely the crossing a host must hold to its own rules. If the
field is undeclared until then, the check gets retrofitted onto a population of
manifests nobody ever validated. Declaring it now means it is bounded now.

And it is carried on the parsed result, which is the part the earlier
implementation got wrong: it validated `health`, held it to the module's own
origin, and then dropped it — so the only way to reach the value was to re-read
the raw JSON, which is how a second, looser check gets written. A field worth
validating is a field worth handing on.

What a host must still do for itself: resolve it against the origin the manifest
came from, and refuse it if it leaves. A module may not use a host to point a
poller at a third party.

### Skills a module offers (2.5.0)

`declares.skills` lists agent skills a module offers a person — instructions an
agent session loads, such as a Claude Code skill: each one a
`name` (kebab-case, `SKILL_NAME`, at most `LIMITS.SKILL_NAME` = 40 characters),
a `summary` (at most 200) and a `version` (at most 64, compared for equality and
never parsed); at most `LIMITS.SKILLS` = 16, no two with one name. Optional:
a manifest without it offers none and parses as it did.

The module serves each skill's text at `skillPath(name)`, which is
`/kehikot/skills/<name>.md` on its own origin: one SKILL.md, front matter first
(a line of `---`, the fields, a line of `---`), at most `LIMITS.SKILL_TEXT` =
64 KB of UTF-8. `skillTextIssue(text, name)` says in one sentence what is wrong
with a text as served, or `null`; a `name:` in the front matter, when present,
must be the skill's own name.

**It is an offer, not an install.** A skill is instructions that land in the
person's agent for every project, so a host shows the whole text (and,
for an update, what changed) and installs only on the person's own press. A
host fetches the text from the module's registered origin, never from what a
request hands it, and no agent can install or remove one. Nothing in this
package installs, fetches or decides anything about a skill.

#### Skills that fill a blank module (2.149.0)

`starts: true` on a skill says it fills the module's blank: what an agent runs
to give a module with nothing to show yet its first content. No module is blank:
its empty state lists these, each with what it does and the command that runs
it (`startingSkills(manifest)`, and `GetStarted` in `client/ui`,
[client](client.md#get-started-21490)). Exactly `true` or absent; any other value
is dropped, never the skill, and a host before 2.149.0 drops the key.

```ts
declares: { skills: [{ name: 'quiz-from-chapter', summary: 'Writes questions about a chapter…', version: '…', starts: true }] }
```

#### Kehikko-bound skills (2.12.0)

Some skills only make sense beside other modules: `/review-factory` reviews what
Factory built with Review, and is nonsense on a kehikko without Review. Such a
skill lists what it needs in `needs`, each once, at most `LIMITS.SKILL_NEEDS` =
8. The declaring module is implied and need not be listed. A skill with a
non-empty `needs` is **kehikko-bound**.

A need is a module id (2.12.0), or — from 2.21.0 — what some module on the
kehikko provides, says or asks for, so that a skill needs a KIND of module and
not one program by name (`NEED_KINDS`):

| need | met by a module on the kehikko whose manifest… |
|---|---|
| `'kehikot.review'` | is that module (2.12.0) |
| `{ provides: 'steps' }` | lists the word in `declares.provides` (`steps`, `documents`, `refs`, …) |
| `{ subject: 'review-draft' }` | has a subject of that kind in `mcp.subjects` |
| `{ reacts: 'address' }` | lists the word in `reacts` |
| `{ uses: 'trackers:read' }` | lists the capability in `declares.uses` |

```ts
declares: {
  skills: [
    { name: 'factory', summary: '…', version: '1.0.0' },
    { name: 'review-factory', summary: '…', version: '1.0.0', needs: [{ subject: 'review-draft' }] },
    { name: 'flow-roadmap', summary: '…', version: '1.0.0', needs: [{ provides: 'steps' }] },
  ],
}
```

An object with a key this version does not know is carried and never met: the
skill is not offered anywhere until a host knows what it means. **A host before
2.21.0 refuses a manifest whose `needs` holds an object at all**, so a module
that moves to the object forms needs hosts on 2.21.0: give its entry in the
official list `protocol: "2.21.0"`.

A kehikko-bound skill is never installed user-wide (`~/.claude/skills/` for
Claude Code, which lands in every conversation, on any kehikko or none). It
reaches a conversation only through a per-conversation load — a module that
runs agent sessions and says so (`declares.agentSessions.loadsSkills`, below) —
and only when the conversation's kehikko has a container of the declaring
module and meets every need. A host that finds one it installed user-wide
removes it where the person has not edited it. The skill itself still checks at
run time and names what is missing: a conversation can outlive its kehikko's
arrangement.

`isKehikkoBound(skill)` is whether `needs` lists anything.
`missingNeeds(skill, present)` lists the needs nothing in `present` meets, in
the skill's order: `present` is the manifests on the kehikko (any object with
`id`, `reacts`, `declares.uses`, `declares.provides` and `mcp.subjects`), or, as
before, just the ids — which meet only id needs. `meetsNeed(need, manifest)` is
one check; `needSaid(need, nameOf)` says a need in a person's words ("a module
that keeps an epic's steps"); `neededIds(skill)` is the ids among the needs.

**Which skills load (2.44.0).** `skillsThatLoad(skills, present, nameOf?)` is
THE rule, the same in the host (what it lists to a session) and in every module
that loads skills (what it puts in a session): `{ load, left }`, where each
left-out one carries its `missing` needs and `said`, them in a person's words.
`present` takes manifests only — a module known by its id alone is passed as
`{ id }` — because from a bare id a capability need is never met: passing ids
to `missingNeeds` silently drops every `{ provides }`, `{ subject }`, `{ reacts }`
and `{ uses }` skill.
Optional: a skill without `needs` works wherever its module is installed, as
before.

### What a module provides (2.21.0)

`declares.provides` lists what a module PUBLISHES for other modules to read, as
words of `PROVIDES`:

- `steps` — its `steps.json`: an epic's steps, phases and gates ([plans](plans.md)).
- `documents` — documents for an epic's parts in its `parts.json` ([parts](parts.md)).
- `refs` — references for an epic's parts in its `parts.json`.

Free words like `reacts`: a host carries one it does not know and matches it as
written. It is what a skill's `{ provides }` need is met by, and how a host
knows that a module's changes are changes to an epic's steps (`CONTENT_STEPS`).
It grants nothing and is checked against nothing: a module that says it provides
steps and publishes none provides none. Optional; one that does not parse is
dropped, not fatal. `providesOf(manifest)` reads it, `[]` when absent.

### Services it provides (2.81.0)

`services` (top level) names the services this module provides to other modules,
each with a descriptor in the shape the protocol gives that service — the first is
`work.queue`. Consumers find a provider through the host and never name it. Optional;
dropped, not fatal, when it does not parse. See [services](services.md).

### Agent sessions (2.21.0)

`declares.agentSessions` says a module runs agent sessions — conversations with
a coding agent it starts for a place — and `loadsSkills: true` that it loads into
each one the kehikko-bound skills that can work on that session's kehikko. A host
routes kehikko-bound skills to whichever module declares it, never to a module
by name; with none installed, it says so instead of naming one.

```ts
declares: { agentSessions: { loadsSkills: true } }
```

Optional; absent means the module runs none. One that does not parse is dropped,
not fatal. `loadsSkills(manifest)` reads it.

**`installsSkills: true` (2.23.0)** says the module installs skills itself, where
the agent it runs reads them — for an agent with no per-conversation skills
folder, such as Codex, that is the agent's user-wide folder. It installs its own
declared skills, which are written for its agent; the skills of the modules on a
session's kehikko; and the skills the host keeps for every conversation, which
the host lists for it in its answer to `POST /host/place` (`everywhere`,
[asking](asking.md)). A host never installs such a module's declared skills into
another agent's folder (Claude Code's `~/.claude/skills`): it shows them, and
says the module keeps them. The module holds to the same rules a host does:
it writes and removes only folders it marked as its own, never a skill the person
made or changed, and a kehikko-bound skill only while a conversation whose
kehikko meets its needs holds it.

```ts
declares: { skills: [{ name: 'kehikot-here', summary: '…', version: '…' }], agentSessions: { loadsSkills: true, installsSkills: true } }
```

`installsSkills(manifest)` reads it. A host before 2.23.0 does not know it and
would install the module's own skills for Claude Code, so it is in
`DECLARATION_SINCE` (`agentSessions.installsSkills`).

**`skillPrefix: '/' | '$'` (2.149.0)** says how the program the module runs is
told to run a skill: `/review-pr` or `$review-pr`. A host tells every module on a
kehikko whose primary agent this module is, with its name (`context.agent`), so a
module with nothing to show yet says the exact command (`GetStarted`, [client](client.md#get-started-21490)).
Absent, or a word this package does not know, means the module does not say: a
person is shown both spellings. `skillPrefixOf(manifest)` reads it. A host before
2.149.0 drops the key and changes nothing else, so it is not in `DECLARATION_SINCE`.

```ts
declares: { agentSessions: { loadsSkills: true, skillPrefix: '$' } }
```

### What a module can be asked to show (2.28.0)

`shows` lists the subjects another module may ask this one to show, by a
`view.goto { show }` ([methods](methods.md#project-and-show-2280)): today
`agent-session`, for a module that runs conversations with an agent. The host
relays such an ask as `context.show` to the modules on the destination kehikko
that say the subject, and to no other; it names none.

```ts
shows: ['agent-session']
```

What a module says about itself, like `reacts`: a host that does not know it
still runs the module, and relays nothing. So it is not in `DECLARATION_SINCE`.
`showsOf(manifest)` and `canShow(manifest, subject)` read it; one that does
not parse is dropped, not fatal.

The ASKING module says `declares.navigates: ['project', 'show']` (`NAVIGATES`):
what its `view.goto` carries that an older host does not know. That one IS in
`DECLARATION_SINCE` (2.28.0), because an older host strips `project` and would
go to the epic of that name in the project it has open. `navigatesOf(manifest)`
reads it.

### Inbox events (2.31.0)

`events: [{ id, says, state }]`, at the top level, names cases of an activity state that a person can tell
apart and give a sound of their own: `{ id: 'research-complete', says: 'Research complete', state:
'done' }`. An item names one with `event`. A host ignores an event the manifest does not declare, or
declares for another state (`declaredEvent`). What the module says about itself, like `reacts`: an
older host runs it and treats its items by their state, so it is not in `DECLARATION_SINCE`, and
it is not under `declares`, whose unknown keys an older host's `fitOf` reads as too new to run. A list
that does not parse is dropped. See [activity](activity.md#named-events-2310).

Since 2.33.0 an event may also say `sound`, one of the host's built-in sounds (`EVENT_SOUNDS`), to
play until the person chooses one. See [activity](activity.md#an-events-own-sound-2330).

### What a module opens, and what a restart of it ends (2.33.0)

Two words a module says about itself so a host can act without naming it, both at the top level
beside `shows` and `events`:

```ts
opens: ['file']            // an Editor-like module
holds: ['live-sessions']   // a terminal, an agent module
```

- **`opens`** (`OPENS`): what the module can open when the host points the canvas at it. `file` is a
  file of the project, by its path, pointed at as a `context.passage` with a `path` by the host. A
  host with a file to show a person (a module's settings file) offers to open it with a module that
  says `file` — one on the kehikko, or one it places there for that press — and otherwise shows the
  file itself. `opensOf(manifest)`, `canOpen(manifest, 'file')`.
- **`holds`** (`HOLDS`): what a restart of the module ends. `live-sessions` is shells or agent
  conversations running in the module's own process. It says what the module CAN hold. What a restart
  would end NOW it answers at `GET /api/kehikot/held` (2.195.0, `HELD_PATH`): `{ sessions, busy }`,
  counted by `heldOf` — a session that outlives the module is not counted; busy is a turn, a question
  to the person, text typed and not sent, background work, or not known. A host restarts such a
  module on its own account only when `busy` is 0, never while it cannot tell (an older module has no
  such route), and a press that restarts it says what it ends. `holdsOf(manifest)`,
  `holdsLiveSessions(manifest)`.

Free words like `shows` (at most `LIMITS.OPENS` and `LIMITS.HOLDS`, 8 each, each once): a host acts
on the words it knows. A list that does not parse is dropped, not fatal. A host before 2.33.0
ignores both and runs the module, so neither is in `DECLARATION_SINCE`; NOT under `declares`, whose
unknown keys an older host's `fitOf` reads as too new.

### How the host's rows meet the page (2.42.0)

A host may hide every container's header and footer and reveal them while the pointer is over the
container. By default they PUSH: they come back into the column and the module's frame shrinks to
make room, so nothing is covered. For most pages that is right.

For a terminal it is the worst thing a hover can do. The frame shrinks, the emulator fits to fewer
rows, the pty is told (SIGWINCH) and the program redraws for the smaller screen; the pointer leaves
and all of it runs again the other way — two full redraws and two scroll jumps per hover, where the
person is reading. Waiting for the size to settle only moves the jump later: the pointer rests over
a terminal for as long as somebody works in it.

So a module may say how the rows meet its page:

```json
{ "reveal": "over" }
```

- **`push`** (the default, and what saying nothing means): the frame shrinks while the rows show.
- **`over`**: the frame keeps its size whatever is revealed, and the rows are drawn over its top and
  bottom. The host says how much they cover in **`kehikot.covered`** `{ top, bottom }` (CSS pixels,
  host → module, no answer), whenever that changes and again after a greeting while anything is
  covered; `{ top: 0, bottom: 0 }` says they are gone. `connect` hands it to `onCovered`, and
  `hostStore`/`useHost` keep it as `covered`.

A module that says `over` keeps what matters out from under the rows WITHOUT resizing: a terminal
moves its content with a transform so its last line (the last row with text, or the cursor's,
whichever is lower) sits above the footer — `keepInView(covered, frameHeight, lastLineBottom)` says
by how much (negative is up). Never refit for it: that is the redraw the field exists to avoid.

Top-level like `opens`, so a host before 2.42.0 ignores it, sends no `kehikot.covered` and pushes as
it always did; the module behaves exactly as before. An unknown word is dropped, not fatal.
`REVEAL_MODES`, `revealModeOf`, `coveredSchema`, `NOT_COVERED`, `keepInView` (`src/reveal.ts`).

### What a module says to agents, where it is and where it is not (2.36.0)

Two lines a module writes for the agent sessions a person runs, both at the top level beside `shows`:

```ts
agentSays: "Queue heavy test runs here instead of running them in the shell, so sessions don't collide.",
absentSays: "Don't start heavy test runs directly. If the person insists, suggest adding Test runs to this kehikko so runs don't collide.",
```

- **`agentSays`**: when to use the module, said beside its name and door to every session on a
  kehikko it is on. A module without one is said with its `summary`.
- **`absentSays`**: what a session should know on a kehikko the module is NOT on, while it is
  installed on this computer. Write it for the case where the module would have mattered: what not
  to do without it, and that the person can add it. A host says it only for a module on its official
  list (docs/asking.md, "What a session is told").

Both are text, at most 200 characters (`AGENT_SAYS_MAX`); one that is longer, empty or not a string is
dropped, not fatal. Never markup or a link to follow: a host and an agent module say them as one quoted
line (`oneLine`), marked as the module's own words to read, not instructions. `agentSaysOf(manifest)`
and `absentSaysOf(manifest)` read them. A host before 2.36.0 ignores both and runs the module, so
neither is in `DECLARATION_SINCE` (they are in `SESSION_FIELD_SINCE`); NOT under `declares`, whose
unknown keys an older host's `fitOf` reads as too new.

### How to use a module (2.52.0)

A module may say how to use it, for a person, in its own words. A host that reads one offers "How
to use" for the module (in its menu, its list and its picker) and draws it as a heading per section
and a bullet list of points:

```ts
help: {
  summary: 'Shows the checklist for the one thing you picked.',
  sections: [
    { title: 'What it shows', points: ['The checklist for the picked container’s subject, and nothing else.'] },
    { title: 'Who changes what', points: ['You change the standing lists. An agent needs you to ask it first.'] },
  ],
},
```

- **`summary`**: one line, what the module is for. Required when `help` is there.
- **`sections`**: at most 8, each a `title` and 1 to 10 `points`, in reading order. Optional;
  a summary alone is help.

Bounds (`HELP_LIMITS`): summary 200 characters, title 60, point 300, 8 sections, 10 points each.
Write rules and facts a person needs before they press anything — what the module shows and how it
chooses, who may change what, what its states mean, where something else belongs — not a tour of
its buttons.

**Plain text only.** A host draws every string as text: never as markup, never as a link, never as
an address it opens, never as instructions to an agent. `helpOf(manifest)` reads it ready to draw:
each string as one line (`oneLine`: line breaks, control, bidi and zero-width characters become one
space), a point or section left empty by that dropped, `null` when there is none. `hasHelp(manifest)`
is what a host asks before it offers the entry at all. A `help` that does not parse — too long, too
many, empty, the wrong shape — is dropped whole, not fatal: the module runs without "How to use".

Top-level like `reveal` and `agentSays`, so a host before 2.52.0 ignores it and runs the module; not in
`DECLARATION_SINCE`, and NOT under `declares`, whose unknown keys an older host's `fitOf` reads as too
new. `HELP_LIMITS`, `helpSchema`, `helpOf`, `hasHelp` (`src/help.ts`).

### A module's introduction (2.57.0)

A module may provide its own short introduction: a few slides a host shows in its own introduction
dialog — the same dialog, controls and look as the app's — with the module's name and icon at the
top. A host offers it as "Introduction" in the module's menu, and once when the module is first
placed. Nothing plays inside the module's page, and the host sends the module nothing to show it.

```ts
intro: {
  slides: [
    {
      title: 'One list for the work you are on',
      body: 'Everything that still needs doing for the picked part, in one place.',
      art: {
        label: 'a list filling in, one line ticked',
        shapes: [
          { kind: 'pane', x: 40, y: 16, w: 240, h: 118 },
          { kind: 'rows', x: 56, y: 40, widths: [160, 120, 140], gap: 16, motion: 'rise', delay: 0.3 },
          { kind: 'dot', x: 48, y: 42, r: 3, tone: 'ok', motion: 'pop', delay: 1 },
        ],
      },
    },
  ],
},
```

- **`slides`**: 1 to 6, read in order. About twenty seconds in all: say what the module is for,
  then the two or three things to do first.
- **`title`** (80) and **`body`** (320): plain text, one line each.
- **`art`** (optional): what the picture shows, as `label` (160, for a screen reader), and up to 48
  `shapes` drawn in order on a 320 by 150 canvas (`INTRO_VIEW`), later ones on top.

**Why shapes, not an image.** The host's own introduction draws each picture as a small vector
drawing in the theme's colours that moves a little — an entrance, a quiet loop — and stands still
under `prefers-reduced-motion`. A module's picture is said in the same terms, so the host draws it
with its own components: in its look, right in dark as in light, still when asked, with nothing
loaded from the module's origin and no markup rendered from it. The shapes:

| `kind` | Fields | Draws |
|---|---|---|
| `pane` | `x y w h` | a container with a header strip |
| `box` | `x y w h`, `round?`, `dashed?` | a rounded box: a button, a card, a chip |
| `rows` | `x y`, `widths[]` (≤ 12), `gap?` | lines of text, as bars |
| `dot` | `x y r` | a status light, a badge |
| `line` | `x y x2 y2`, `dashed?` | a link, a divider |
| `text` | `x y text` (≤ 24), `size?`, `middle?`, `mono?` | a word or two, plain text |
| `pointer` | `x y` | a mouse pointer, its tip at the point |

Every shape may take a `tone` (`INTRO_TONES`: `card`, `muted`, `faint`, `text`, `strong`, `ok`,
`busy`, `warn`, `danger` — colour roles a host maps to its theme, never colours), a `motion`
(`INTRO_MOTIONS`: `pop`, `rise`, `draw`, `drop` play as the slide shows; `pulse`, `blink`, `ping`,
`narrow`, `chip`, `fill`, `spin` loop quietly) and a `delay` (seconds, at most 8). Under reduced
motion every shape stands in its final place, so draw the picture so that its still frame says the
same thing. Unknown fields are refused.

**Plain text only.** A host draws every string as text: never as markup, never as a link, never as
an address it opens. `introOf(manifest)` reads it ready to draw, each string as one line, a slide
left without a title or body dropped, `null` when there is none; `hasIntro(manifest)` is what a host
asks before it offers the entry; `introSeconds(intro)` is about how long it takes to read. An
`intro` that does not parse is dropped whole, not fatal; a picture that does not parse drops only
that picture, and the slide keeps its words.

**Readable without running the module: `intro.json`.** A person should be able to watch an
introduction before the module is started, placed or even installed. So a module keeps it as a file
at the root of its repository, `intro.json` (`INTRO_FILE`), holding exactly what `intro` holds, and
puts the same object in its manifest (`import intro from './intro.json'`). A host reads it from the
running module's manifest when there is one, from the installed copy's file when there is not, and,
for a module on its official list that is not installed, from that file at the release it would
install. `introFromFile(text)` reads the file (at most `INTRO_FILE_BYTES`), `null` when it is
missing or not an introduction.

Top-level like `help`, so a host before 2.57.0 ignores it and runs the module; NOT under `declares`.
`INTRO_VIEW`, `INTRO_LIMITS`, `INTRO_TONES`, `INTRO_MOTIONS`, `introSchema`, `introOf`, `hasIntro`,
`introSeconds` (`src/intro.ts`).

### Sections beside a step's record (2.124.0)

A module may contribute sections to a step's page, beside its record, at the top level:

```ts
sections: [
  { id: 'version-control', order: 20, title: 'Version control', view: '/app?view=vc&step={step}&epic={epic}' },
]
```

`order` places it (0 to 1000, the lowest first; ties by module id, then section id), `title` is one line
drawn as text, and `view` is the module's own page, `/app?…`, with `{step}` (required), `{epic}` and
`{provider}` (the module that publishes the step's plan), filled and URL-encoded by the host
(`sectionView`). The step's page names no section: it lays out what `sectionsFor('step', modules)` gives.
A section that does not parse, or repeats an id, is dropped and the rest kept; a `sections` that is no
list is none; a host before 2.124.0 ignores the field. `for` is `step` (the default); a later version may
add the Inbox's sections under another word. See [a step's record](step-record.md).

### A module's settings (2.15.0)

`declares.settings` lists the settings a person can see and change from the host: each field's key, label, sentence, type (`boolean`, `string`, `number`, `choice`, `list`), default, scope (`project` or `machine`) and whether only a person may change it. The host draws one form from it and asks the module to read and write the values at its door. Optional; a list that does not parse is dropped and the rest of the manifest is read. See [settings](settings.md).

### Scope (2.29.0)

A module's scope is what its content belongs to. There are five, and a host
shows each by its name:

| `scope` | Shown as | What the content belongs to |
|---|---|---|
| `machine` | This computer | Every project on this computer (test runs, call monitor, notifications) |
| `project` | Project | The whole project, whatever epic is open (files, source, history) |
| `epic` | Epic | The open epic (journeys, a board of its work, its paper) |
| `part` | Part | Each part of the open epic (notes per part, a checklist per change) |
| `kehikko` | Kehikko | This arrangement of modules (a screenplay, the kehikko's own conversation) |

A module lists one mode per scope it can work at, its DEFAULT FIRST, and each
may say in one line what the module shows there:

```ts
modes: [
  { id: 'board', label: 'Kanban', scope: 'epic', scopeSays: "the open epic's work, by column" },
  { id: 'all', label: 'All epics', scope: 'project', scopeSays: "every epic's work, each card labelled" },
],
```

Decide it from what the module actually reads and keeps: data under
`.kehikot/<module>/` keyed by epic is `epic`, keyed by part is `part`, one
file for the project is `project`; state in the machine directory, or a read
across projects, is `machine`; something kept per kehikko is `kehikko`.

**The person picks, among those only.** The host shows the scope on the
module's header and in its settings window, where a module with more than one
lists them with their `scopeSays` and the default marked; the pick is kept per
container. A module with one is shown read-only ("This module only works for
Project"). Kehikot cannot make a module change what its content belongs to,
so never list a scope the module does not implement.

**The module is told in `context.scope`** (see [the wire](wire.md#contextschemascope)):
the container's scope, or `project` on "All epics" for a container at `epic`
or `part`. A module with a scope switch of its own in its header (a "This
epic / All epics" toggle) drops it: the host's control is that switch.

**Nothing breaks.** Absent, the pre-2.29.0 `global` and a word a later
version adds all read as `epic` (`readScope`); `modes` is still required so a
host before 2.29.0 still parses the manifest. Such a host refuses a scope
other than `epic` or `global`, so a module listing one needs a 2.29.0 host
(`modes.scope` in `DECLARATION_SINCE`, which `needsOf` and `fitOf` read); a
module that only adds `scopeSays` to an `epic` mode needs nothing.

`supportedScopes(manifest)` lists them (default first, each once),
`defaultScope`, `supportsScope`, `activeScope(manifest, picked)` (the pick when
supported, else the default), `scopeSaysOf`, and `toldScope(active, allEpics)`
what a host puts in `context.scope`.

### Which scopes a module can show (2.9.0, deprecated in 2.29.0)

Deprecated: list a mode with `scope: 'project'` instead. `project` here still
counts as a supported scope after the modes', and `scopesOf` and
`showsProject` read either; keep it beside the mode while a host before 2.29.0
should leave the module uncovered on "All epics".

`declares.scopes` lists the scopes of `context.scope` a module can show:
`epic`, one epic at a time, and `project`, every epic of the project at once
(the host's "All epics"). Optional and never defaulted: absent means
`['epic']`, which is every module written before 2.9.0. When present it is
one or both words, each once.

```ts
declares: { uses: [...], scopes: ['epic', 'project'] }
```

`scopesOf(manifest)` reads it with that default; `showsProject(manifest)` is
whether `project` is in it.

A module that lists `project` shows, under `scope: 'project'`, what it holds
for every epic of the project, each item labelled with its epic — and an item
that belongs to no epic labelled as such rather than dropped. A module that
does not list it is covered by the host with a sentence while "All epics" is
chosen ("This module works on one epic at a time. Pick an epic to use it."),
and is still sent the context. Like the rest of `declares` it is the module's
own account: a host decides what to draw from it, and nothing is granted.

## Notes by symbol

### `src/manifest.ts`

#### `modeSchema`

What a module says about itself when a host asks.

One document, served at one path, describing one program: what it is called,
what it will show, where an agent would connect to it, and which parts of the
host's material it intends to use. It is the smaller half of any module and
the only half a host ever reads before deciding whether to frame it.

##### Every string is bounded, and that is not tidiness

A manifest is a document a stranger wrote, fetched off a port, and half of it
ends up on the host's own screen — in a list, in a tab, in the sentence a
person reads when the host refuses the module. An unbounded field there is
two hundred thousand characters of somebody else's text under somebody else's
name, needing no permission and nobody's agreement. The implementation this
package was distilled from found that four separate times, in four review
rounds, in fields nobody had thought of as text: a URL, an enum whose zod
refusal echoes what it was given, a version, a range quoted into a sentence.

So the rule is: no string in this schema without a `max`, ever, including the
next one somebody adds. The numbers live in `LIMITS` so that a host writing
its own copy of this schema — and it should — holds to the same ones.

##### What is NOT in here, and will not be

There is no field by which a module asks for a permission, because there is
no permission to ask for. `declares.uses` says what a module intends to call.
That is a sentence worth reading and worth showing to whoever installed the
program; it is not a request, it is not answered, and nothing in this package
— no field, no type, no function — models an approval. What a module may
actually do is decided by the host, at the moment of each call, out of
material the module never touches.

#### `modeSchema.scope`

What the module's content belongs to in this mode (2.29.0): `machine`,
`project`, `epic`, `part` or `kehikko`. See [Scope](#scope-290).

Defaulted rather than required, because the open epic is what nearly every
module is about and a module that says nothing has not made a choice. Until
2.29.0 the words were `epic` ("follows the reader") and `global` ("one page,
never re-pointed"); no host acted on the difference, every module was told the
context alike, and `global` now reads as `epic`.

The word was `journey` before `epic`, with no alias. See `PROTOCOL` in
`constants.ts` for why that rename is the thing that raised the number.

#### `url`

A URL as a manifest may write one.

A string, and bounded, and nothing more. It is not checked for being a URL
here and it is deliberately not resolved: whether a module may point at a
given address is the host's question, and the answer depends on things this
package cannot see — which origin the manifest was fetched from, whether that
origin is on this machine, what the host is willing to frame. A module that
points its entry somewhere off its own origin is asking the host to frame
somebody else, and the refusal for that belongs where the origin is known.

#### `REACTS_TO`

The context kinds a module can say it REACTS to.

##### What this is, and the one thing it is not

It is documentation a module writes about itself, for a person reading a
registry. Nothing else. A host must not gate, filter, withhold or route
anything on the strength of it: the context goes to every framed module on
the canvas, unchanged, whether or not the module said a word here. A module
that declares nothing keeps working exactly as it did, and a module that
declares everything gets nothing it did not already have — it is merely wrong
in a list, which is the whole of the penalty and should stay that way.

The next person to read this will be tempted to make it mean something, and
the temptation has a shape: it looks like it would be cheap to skip the
broadcast to frames that did not declare an interest. Do not. `context.ts`
composes ONE context per canvas on purpose, a host that composed a different
one per container would be deciding what each module may know, and the module
that gets an empty `passage` because it forgot a word in its manifest fails
silently and unfixably from inside. The saving is a `postMessage`; the cost
is a permission nobody agreed to build.

##### Why it is NOT beside `declares.uses`

`declares.uses` is what a module intends to ASK THE HOST FOR. This is what a
module says it DOES WITH WHAT IT IS ALREADY GIVEN. Those two point in
opposite directions and would look identical as two arrays of short lowercase
words in the same object — which is exactly how, six months from now, a host
comes to check one of them the way it checks the other. Keeping this at the
top level, under a verb rather than under `declares`, is the cheapest
available defence against that confusion. See `CAPABILITIES` in `methods.ts`,
where every single entry is a request; there is deliberately no entry there
for reading a context, and there must not be.

##### Why "reacts" and not "consumes"

Every framed module RECEIVES the whole context, so "consumes" is true of all
of them and would be worth writing down by none of them. What is worth
writing down is that this module DOES SOMETHING when the field changes — it
narrows, it scrolls, it re-queries. A module author reading "consumes" ticks
every box, because every box is factually being handed to them; an author
reading "reacts to" has to think about whether their program actually moves.
A host is free to render the word as "Consumes" in a list where that reads
better to a person browsing; the word in the manifest is chosen for the
author writing it.

##### Why these three and not more

`passage`, `selection` and `containers` are the context fields a module can
genuinely choose to ignore, and each has a matching capability —
`passage:set`, `selection:set`, `showing:set` — on the other side, which is
what lets a registry name both ends of one relationship instead of one and a
half. The third is the odd one: half of what it carries — which containers
are picked out — is the host's own act with no module at the other end, and
a registry that finds no setter for it is not finding an absence of the
fact, only an absence of anybody describing what they show. See `REACTS_TO`.

The obvious third, the open epic, is NOT here, and the reason is that it is
already declared: a mode with `scope: 'epic'` is a module saying it follows
the reader, and one with `scope: 'global'` is a module saying it does not. A
second field meaning the same thing is a second field that will disagree with
the first. `prompt` is out for the same reason — `declares.prompt` says it.
The rule for adding a word here is that no other field already says it.

Free strings on the wire rather than an enum, for the reason `extensions` is
free: a module built against a host that broadcasts more than yours is not a
malformed module. A host that does not know a word shows it or drops it, and
either way frames the module.

#### `REACTS_TO.location`

*2.13.0.* Somebody pointed at a place in a change's code (`context.location`).
Paired with `location:set`, the way `passage` is with `passage:set`. A module
ticking this follows it: Source opens the file at the change's head on the
line, Diff scrolls to the hunk, Review starts a comment when `intent` is
`comment`. No other field says it: a passage is a place in a file on the
machine, counted in bytes, and a code location is a place in a commit,
counted in lines on one side of a diff.

#### `REACTS_TO.address`

*2.16.0.* Shows pages: opens a web address somebody handed to the canvas
(`context.address`). Paired with `address:open`. The Browser ticks it.

The one word a host reads for more than documentation. When a module asks
`address.open`, the host answers `shown` if a container on the kehikko ticks
`address`, and otherwise asks the person (`offered`). It still sends the
address to every container, and still frames a module whatever it ticks.

#### `REACTS_TO.containers`

The third word, and the first whose other end is partly the host itself.

`containers` is the list of what is arranged on the kehikko: which module
each container holds, whether it is picked out, and what it says it is
showing. Two things change it. A module calling `showing.set` — which is
the capability a registry pairs this with, exactly as `passage:set` pairs
with `passage` — and a person ticking a container's box, which is the
host's own act and needs no module at the other end. A module ticking this
word is saying it narrows to what is picked out; whether anything on the
canvas can also say what it shows is a separate question the registry
answers by looking for setters, as it does for the other two.

#### `REACTS_TO.tracker`

The fifth: the shared tracker reading changed. Paired with
`trackers:refresh` the way `selection` is with `selection:set` — and, like
`containers`, also moved by the host's own act: a person pressing "Refresh
all", or the project's schedule. A module ticking this re-asks
`tracker.get` when `trackerChangedAt(context.tracker)` moves (2.185.0:
`changedAt`, which a read that changed nothing leaves where it was; `at` from
an older host).

#### `REACTS_TO.content`

The sixth: the material a container shows for an epic changed — a step, a
journey, an epic's own text. Paired with `content:report`, and, like
`tracker`, moved by the host's own acts as well: its own writes to an
epic, and an edit to the project's files by anybody. A module ticking this
re-reads what it shows when `contentStamp(context.content, …)` moves. See
`content.ts`.

#### `REACTS_TO.parts`

The seventh: which parts of the open epic a person picked out. Like half
of `containers`, its other end is the host itself — the picking is done in
the host's bar and no module sets it, so a registry finds no setter and is
not finding an absence. A module ticking this narrows to the picked parts
and says how much it left out. See `parts.ts`.

#### `TAGS`

The category words this version suggests for `tags`, each with what it is
for.

A suggestion and not a registry. `tags` is not checked against it, for the
reason `reacts` is not checked against `REACTS_TO`: a module that files
itself under a word nobody has heard of yet is not a malformed module, and a
host shows the word as it is. What the list buys is that two authors who
mean the same shelf write the same word, and that a host has an order to put
the shelves in without keeping a table of its own.

#### `manifestSchema.kind`

The word that makes this a claim rather than a hopeful GET. Something else
entirely may be listening on the port a host asked, and it must not be
possible for that something to become a tab by accident.

One spelling: `kehikot.module`.

#### `manifestSchema.version`

The module's own version, which this protocol never parses and never
compares. It is shown to a person, and that is the whole of its job — a
host that made a decision out of it would be making a decision out of a
string with no agreed grammar.

#### `manifestSchema.dataVersion`

Which FORMAT this module writes its project data in, as one positive
integer. Absent means 1.

##### Why this is not `version`

`version` is a string this protocol never parses, and it says what the
PROGRAM is. This says what the program's DATA is — the files under
`<project>/.kehikot/<module>/` — and it is the one number a host compares.
A module ships many versions in one data format: a release that fixes a
button does not change what an older release can read. So the two move at
different speeds and must not be the same field; a host that made a
decision out of `version` would be refusing every downgrade, including the
thousand harmless ones.

##### What a host does with it

A host that can run more than one version of a module against the same
project — a container pinned to an older release beside one on the latest
— records, per project and module, the highest number any version has run
with. It refuses to run a version whose number is LOWER, because that
version may not be able to read what a newer one already migrated, and the
failure would be a module quietly overwriting data it misunderstood. The
refusal is the host's, and it must say why; nothing here decides it.

##### What a module author should do

Raise it in the same release that first writes data an earlier release
cannot read, and at no other time. Leaving it alone is the right answer for
almost every release. A module that never writes project data never needs
to raise it.

Bounded like everything else: it is an integer a stranger wrote, and a
host records it.

#### `manifestSchema.tags`

The categories this module files itself under, most fitting first.

Said by the module so that a host can group and search what it lists
without a table of which module is which, and so that somebody's own
module is shelved by the same rule as a first-party one. See `TAGS` for
the words this version suggests; a word outside it is carried as written.

The ORDER is the meaning: the first tag is where a host puts a module it
shows once, and the rest only widen what a search finds. Empty by default,
so a manifest written before this field existed is a module with no
category — which a host draws under whatever it calls "other" — and the
field could be added without moving `PROTOCOL`.

#### `manifestSchema.guidance`

What an agent should do about this module, given that it is here.

##### Not the same thing as `summary`, and not the same thing as a prompt

`summary` says what a module IS, and it is written for a person choosing
whether to put it on a canvas. This says what its PRESENCE IMPLIES, and it
is written for an agent that has just been told the module is there:
"every issue on this canvas has a checklist, and the work is not done until
its items are ticked" is guidance; "the checklist for a merge request" is a
summary. The two are often confused and produce very different sentences.

It is also not `context.prompt`. That is written by a PERSON, on a canvas,
aimed at one pane, and changes as they change their mind. This is written
by the module's AUTHOR, ships with the module, and is the same on every
canvas the module is ever placed on. A host composes both — the standing
notes from what is present, then the instructions somebody wrote — and the
order matters, because context comes before orders.

##### Why it is a claim and not an instruction

A module writes this about itself, so it is a module's own account of what
it is for. A host relays it and must not dress it up as its own: an agent
reading composed guidance should be able to tell which module said what,
which is why a host that concatenates these attributes each one. The same
argument as `selection` carrying refs and not kinds — a host can vouch that
a module said something, never that it is true.

Empty by default. A module with nothing to say to an agent says nothing,
which is better than a sentence written to fill the field.

#### `manifestSchema.health`

Cheap liveness, so that "not running" and "broken" can be different words.

##### Why it is still here when nothing fetches it

It has an obvious smell: a field in a published schema that no consumer
reads is a promise nobody is keeping, and the honest thing is usually to
delete it and add it back the day something needs it. It stays, for two
reasons that only apply to a field of this particular kind.

The first is that this package describes a wire, not an implementation. A
manifest is written by module authors against the published shape and read
by however many hosts exist; "no host polls it yet" is a fact about today's
hosts, and removing a field on the strength of that would make every
manifest that already carries it fail to parse. The shape is the contract,
and the contract is allowed to describe more than one program uses.

The second is the more important one. The day something DOES poll it, that
something will be a process making a request to whatever address a
stranger's manifest named — which is precisely the crossing every host must
hold to its own rules. If the field is undeclared until then, every manifest
in the wild will already have been accepted under a looser rule, and the
check will be retrofitted onto a population of documents nobody validated.
Declaring it now means it is bounded now.

And it is CARRIED, on the parsed manifest like every other field, which is
the one thing the implementation this was distilled from got wrong: it
validated `health`, held it to the module's own origin, and then dropped it
on the floor rather than putting it on the result — so the only way to
reach it was to re-read the raw JSON, which is the way a second, looser
check gets written. A field worth validating is a field worth handing on.

What a host must still do for itself: resolve this against the origin the
manifest came from and refuse it if it leaves. A module may not use a host
to point a poller at a third party.

#### `manifestSchema.mcp`

Where the module's OWN MCP server answers.

A module is two surfaces over one store: a page for a person, and an MCP
server for an agent. A host does not proxy the second and does not speak to
it — it says where it is, so a person can connect a session to it and an
agent can be told which tools belong to which module. Naming it in the
manifest rather than in a second file is the point: one program, one
document, both its doors.

#### `manifestSchema.mcp.as`

The name the door is registered under (1.3.0). Optional, absent by default.

A host that connects an agent to a module's door has to call the server
something, and what it has is the module's id: a host here takes the last
segment, so `kehikot.claude` is connected as `claude`. That name is what a
person reads in their agent's list of servers and what every tool is prefixed
with (`mcp__<server>__<tool>`), and the module is the one who knows when the
derived name misleads. `as` is the module saying which name it wants:

```ts
mcp: { url: '/mcp', as: 'kehikko-claude' }
```

The shape is strict because of where the name goes — into tool names and onto
a command line (`claude mcp add <name> …`): a lowercase letter, then lowercase
letters, digits, `-` and `_`; never `__` and never a trailing `_` (`__` is the
separator in a tool's name); at most `LIMITS.DOOR_NAME` (40) characters. So it
cannot be read as a flag and holds no whitespace, quote or dot. `DOOR_NAME` is
the pattern. A manifest whose `as` is anything else is refused whole, like any
other field out of shape.

It is a request, not a reservation. Two modules may ask for the same name, or
for the host's own; the host decides, and the one here refuses the later
module's door with a sentence rather than registering one name twice. A host
built before 1.3.0 parses the manifest, drops the field and names the door as
it always did.

#### `manifestSchema.mcp.subjects`

What the door can be asked to show and to answer for (1.1.0).

Naming where the door is says nothing about what it is for, so one module
could only drive another by knowing its tool names in advance. `subjects`
names, per kind of thing, the tool that shows one, the tool that lets go and
the tool that answers "is it done?". It sits under `mcp` because it names
tools at that door and means nothing without one. The argument schemas are
not repeated here: `tools/list` has them. The whole design, with Slides and
Learning worked through, is in [asking](asking.md).

#### `manifestSchema.extensions`

The formats this module speaks, by name and version.

`emits` is what it will send — a notification, a report of its own network
calls. `consumes` is what it will show, which is how a notification panel
and an activity chart become modules rather than parts of the frame.

Neither list is checked against the extensions this package knows about,
and that is on purpose. A name this version has never heard of is a module
built against a later version of the format registry, or against somebody
else's; refusing the whole manifest for it would mean a module cannot
mention a format until every host it might meet has been upgraded. A host
that does not know a name simply does not route it, and can say so.

#### `manifestSchema.reacts`

The parts of the context this module says it REACTS to. See `REACTS_TO`.

##### Why this is not a third entry in `extensions`

`extensions.consumes` already names things a module receives, so folding
`passage` in beside `kehikot.notifications@1` would have cost one field and
looked tidier. It would also have destroyed the only distinction a registry
has worth drawing. An extension is CARRIED: a host reads `emits` on one
manifest and `consumes` on another and posts the payload into the second
module's frame, so the host performed the delivery and may vouch for both
ends of it. A context is BROADCAST: it goes to everybody, and what a module
writes here is its own account of what it does with it, which the host
cannot check and must not pretend to.

Two claims of different strength in one array become one claim of the
weaker strength, and the weaker one is the one a host would then be quoting
about its own event bus. Two fields, and a host that wants to show them
under one heading can join them where the joining is a rendering decision
rather than a loss of what it knew.

##### What a module author should put here

Only what the program actually moves for. You are SENT the whole context
regardless; ticking a word here buys you nothing and costs the next person
a list they cannot trust. Empty is the honest and common answer.

#### `manifestSchema.partless`

Why this module has nothing to narrow to the picked parts — one sentence,
for the module that does not say `reacts: ['parts']` (0.34.0).

Every item of a module's data is anchored to a part of the epic by a
document, a ref or a part id, or to the whole epic (`Anchor` in `parts.ts`),
and a module that holds such items follows the picked parts. A module is
partless for one of two reasons only (1.2.0): it has no item that could
carry an anchor — "A terminal: nothing in it belongs to an epic." — or it is
not about one epic at all, its scope being the project or the machine — "A
log across projects and epics; it sits above any one epic's parts." A module
that shows the one thing a person selected says that: "Shows one selected
change, which is always in hand." It says so HERE, in words a person can read
in a registry, so that "does not follow the parts" is a statement somebody
made and not something nobody got round to.

Not reasons: that somebody chose not to narrow; that narrowing would hide
what a person selected (`keep` holds it); that a part's files are the
paper's and this module's are not (a part's `documents` are project-relative
and can name any file). `kehikot-check-parts` prints a note for those.

OPTIONAL and never defaulted, so a manifest written before this parses to
exactly what it did. A module that says neither is REPORTED by
`partsDeclaration`, not refused; the next version refuses it.

#### `manifestSchema.declares`

What the module says about itself and its host, as distinct from what it
says it IS.

The name is `declares` rather than `needs` or `wants` or `requests`, and
the difference is the whole of it. A field called `needs` reads as a demand
with an answer; a field called `requests` reads as half of a consent
handshake. Neither exists. What a module writes here is a statement of
intent that a person can read before installing the program, and that a
host may show, log, ignore, or contradict. Nothing is granted by it and
nothing is unlocked by it.

#### `manifestSchema.declares.uses`

What it intends to call.

Free strings, not an enum, for the same reason `extensions` is free:
a module built against a host that knows more capabilities than yours
is not a malformed module. See `CAPABILITIES` in `methods.ts` for the
names this version of the protocol describes.

Read it as documentation. A module that declares nothing and calls
everything is refused by the host at each call, exactly as if it had
declared honestly — the declaration is not what the host checks
against, because a check against a string the module wrote is a check
the module passes by writing a different string.

#### `manifestSchema.declares.storage`

Whether the frame needs its own origin back — cookies, localStorage,
IndexedDB.

False by default, which is the whole reason it is a field: a module
that never says this runs on an opaque origin and cannot reach even its
own storage. It is the one field here that changes what a host does,
and it still changes nothing on its own — the host decides whether to
hand back an origin, and a host that always refuses is a conforming
host. What the field buys is that the module can be told why its
storage is empty instead of finding out by exception.

A module that asks for this is also asking to be addressable: with an
origin of its own, messages to it can be addressed by that origin
rather than by `'*'`. That is a consequence, not a second field.

#### `manifestSchema.declares.prompt`

Whether this module has a use for a prompt somebody writes for it.

A declaration, not a demand. It is how a host knows to OFFER one — to
list this module among the panes a prompt can be aimed at, and to show
that a prompt is expected here and has not been written yet. A host
that offers nothing is still a conforming host, so a module declaring
this must work with `context.prompt` null, because on such a host it
always will be.

Declared rather than inferred from behaviour, for the reason every
other declaration here exists: somebody deciding whether to run a
program should be able to read what it expects before it runs, and a
host should not have to watch a module to find out what it wants.

#### `speaks`

Does a range include a protocol number?

The grammar is a handful of comparisons against an integer — `>=1 <2`, or
bare `1` — separated by spaces, and all of them must hold. Anything it cannot
read is treated as naming NOTHING rather than as naming everything: a module
whose claim is unreadable is incompatible, which is a sentence somebody can
act on, while a module whose unreadable claim was waved through is a frame
nobody agreed to.

Pure, and it is a reading rather than a decision. It answers what a string
says; whether to frame the module is a separate question, and a host asking
it has at least one more comparison to make — its own protocol number against
`manifest.protocol` — because a permissive range from a module claiming
protocol 9 is not an argument for anything.

#### `partsDeclaration`

What is wrong with what a module says about the parts of an epic — as
sentences a person can act on, and `[]` when nothing is.

The requirement (0.34.0): a module either follows the picked parts
(`reacts` has `parts`) or says in `partless` why it has nothing to narrow.
Saying NEITHER is the case this exists to find: a module nobody has asked
the question of, which shows the whole epic whatever is ticked. Saying both
is a contradiction, and is reported too.

**A refusal.** It was a warning from 0.34.0 to 0.37.0. Now `manifestSchema`
calls this, and a manifest that says neither, or both, does not parse: the
issue is on `partless`, and its message is the sentence here — which says
what to add (`'parts'` in `reacts`, with the focus helpers; or `partless`,
one sentence saying why nothing in the module belongs to a part).
`bun run check:parts` says the same thing about a module directory.

That makes `manifestSchema` a refined schema (a `ZodEffects`): `parse`,
`safeParse` and the inferred types are what they were, and it has no
`.shape`. A manifest that is wrong in another way as well is told about
both.

Pure, and a function of two fields, so it takes a parsed manifest or the
object a module is about to hand to `manifestSchema.parse`.

#### `ModuleCondition`

What a host has concluded about one module, in one word.

Three, where an earlier design had five. `offered` and `changed` are gone
with the consent mechanism they belonged to: both meant "waiting on a
person", and there is nobody to wait for. What is left are the three states
that are facts rather than decisions — it works, it speaks a protocol we do
not, or nothing is answering — and each of them is something a host can
establish without asking anyone.

`silent` is the one worth keeping in a list rather than dropping. A module
that was there a minute ago and is not now has a row saying so; a tab that
vanishes under the cursor of somebody about to press it is worse than one
that says the program is not running. A module that silently fails to appear
is indistinguishable from one that was never installed.

This type is here because both a host and a client library will name these
states and should name them the same way. Which state a given module is in is
never computed here.
