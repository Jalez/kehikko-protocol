# Proposed changes to a text

`kehikot-module-protocol/proposals`, `kehikot-module-protocol/proposals/store` and
`kehikot-module-protocol/client/proposals` (2.71.0). An agent PROPOSES a change to a
text a module keeps — a markdown deck, a screenplay, a quiz, any text file — and
the person accepts it (as proposed, edited, or in part) or declines it, with a
reason the agent reads before proposing again. Lifted from Paper's suggestions,
where every rule here was learnt; see "What Paper taught" at the end.

## Five minutes to adopt it

A module with one or more text files under its folder in the project, a server
with an MCP door (`doors.ts`), and a React page.

### 1. The site (server)

```ts
// proposals.ts in the module
import { fileKeeper, textFiles } from 'kehikot-module-protocol/proposals/store'
import type { ProposalSite } from 'kehikot-module-protocol/proposals'
import { moduleDir } from 'kehikot-module-protocol'
import { ID } from './manifest.ts'

const files = textFiles({
  dir: (project) => moduleDir(project, ID),               // <project>/.kehikot/<module>/
  name: (slug) => (/^[a-z0-9-]+$/.test(slug) ? `${slug}.md` : null),
})

export const SITE: ProposalSite = {
  keeper: fileKeeper(ID),                                  // …/proposals/all.json
  text: files.text,
  write: files.write,                                      // what Accept writes; use the module's own writer when it has one
  onSettled: (project, p) => tellTheFiler(decisionNews(p)), // optional: "Declined: <reason> — your proposal on …"
  onChanged: (project) => publish('proposals', project),  // optional: the page re-reads
}
```

The book lives at `<project>/.kehikot/<module>/proposals/<name>.json`, built with
the protocol's `moduleDir` — never anywhere else. `fileKeeper(ID, { name })` keeps
a book per epic or per deck when that reads better. On the tree of spaces (2.144.0)
`fileKeeper(ID, { space: [] })` keeps it in Root's `modules/<m>/proposals/` — or any
space's folder, by the same rule at every depth — once the host has moved the project;
the book follows the module's own move, and a book that move left in the flat folder
is moved in once (`moveLeftIntoTree`, noted in `moved.json`). A module whose text is not a
file (a JSON field) writes `text` and `write` itself; `memoryKeeper()` is the
keeper for tests.

### 2. The door (MCP)

```ts
import { answerProposalTool, proposalTools } from 'kehikot-module-protocol/proposals'

const PROPOSALS = { what: 'a deck', file: { name: 'deck', description: 'The deck’s slug, as list_decks prints it.' }, project: projectArg }

// tools/list
tools: [...ownTools(), ...proposalTools(PROPOSALS)]

// tools/call: ask the library first, fall through to the module's own
// `place` (2.115.0): the place token on the door's URL, so that a session revises its own proposal and no other's
const said = await answerProposalTool(SITE, PROPOSALS, name, args, { place: placeTokenOf(query) })
if (said !== null) return text(said)
```

That mounts `propose_change`, `list_proposals`, `read_proposal` and
`withdraw_proposal`. Their descriptions tell an agent to read a declined
proposal's reason before proposing on that text again. `project` is the
module's own resolution of the `project` argument (`resolveDoorProject` in
`/serve`, or whatever it already does); without it the argument is taken as
given.

### 3. The page's routes

Two routes, both `PAGE_ONLY` (they take the page's ticket):

```ts
// GET  /api/proposals?project=…          → { proposals: openProposals(SITE, project).map(shown), settled: … }
// POST /api/proposal?project=…  body { id, decision: 'accept' | 'decline', reason?, final?, hunks?, seen? }
const decision = decisionOf(body)                        // 2.115.0: null when it says neither
const done = decideProposal(SITE, project, body.id, decision)
```

`decideProposal` measures first, applies through `SITE.write` and refuses in
words — nothing written — when the text moved under the proposal, or when the
proposal was revised since the person saw it (`stale`, and `revised`): answer
409 and let the page read the proposals again.

### 4. The page

```tsx
import { ProposalView, ProposalList, useProposalWalk } from 'kehikot-module-protocol/client/proposals'

const walk = useProposalWalk(proposals)                  // current, at, open, footer, press, pick
// footer: [...ownFooter, ...walk.footer]  — "3 proposed changes" with Previous and Next beside it
// onPress: walk.press(item) ?? ownPress(item)

{walk.open.map((p) => (
  <ProposalView key={p.id} proposal={p} current={p.id === walk.current}
    onAccept={(take) => answer(p.id, { decision: 'accept', ...take })}
    onDecline={(reason, seen) => answer(p.id, { decision: 'decline', reason, seen })} />
))}
```

`ProposalView` draws the file, who proposed and why, the change as hunks (red
leaves, green arrives), and the answers: Accept, Decline, Decline with reason
(a one-line field, Enter sends), Edit then accept (a textarea; what is written
is what the person typed), and a checkbox per hunk so part of a change is
taken (`Accept chosen`). `take.seen` and `seen` are the version on screen
(`proposalRevision`): send them with the answer. A whole text is drawn as what
differs, with how many words go and come, and a change that takes out much says
so above its answers. A stale proposal says why and offers Decline only. A
settled one shows its outcome as a badge, its change folded. Every string a
module or an agent wrote is rendered as text.

**It is built from shadcn/ui** (2.72.0): Button, Textarea, Tooltip, Badge,
ScrollArea, Separator and Collapsible, vendored once in
`kehikot-module-protocol/client/ui` from shadcn's standard new-york sources on
their Radix primitives — the same class names and CSS variables a module's own
`components/ui` uses, so a proposal looks like the rest of the module in both
themes. Two things a module does for that:

1. its Tailwind reads this package's client as a source, in `src/index.css`:

   ```css
   @import 'tailwindcss';
   @source "../node_modules/kehikot-module-protocol/dist/client";
   ```

2. the components' peer dependencies are in its `package.json` (a shadcn module
   has most already): `@radix-ui/react-slot`, `@radix-ui/react-tooltip`,
   `@radix-ui/react-scroll-area`, `@radix-ui/react-separator`,
   `@radix-ui/react-collapsible`, `class-variance-authority`, `clsx`,
   `tailwind-merge`, `lucide-react`.

A module may import the same components for its own page
(`import { Button } from 'kehikot-module-protocol/client/ui'`) instead of
keeping a copy; they are shadcn's sources, unchanged but for the import of `cn`.

### 5. The release

Pin the protocol tag, bump the version, write `notes/<version>.md` with a
"For agents:" line naming the four tools (`kehikot-check-notes` asks for one
when the door changed), and test the site over `memoryKeeper()`.

## The model

```
Proposal
  id          p-<12 hex>, minted when filed
  file        the module's name for the text (a path, a slug, a part id)
  scope       'file' (the whole text) | 'range' (a stretch that occurs exactly once)
  find        the base text it is about; replace: what goes there ('' deletes)
  baseHash    hashText of the WHOLE base text when last measured
  why, by     one sentence; { kind: 'agent' | 'module' | 'person', name, session? }
  createdAt, revisedAt?, revisions?
  status      pending | stale | accepted | declined | withdrawn
  stale?      { reason: changed | ambiguous | gone, said }
  decidedBy?, decidedAt?, declinedReason?
  acceptedAs? as-proposed | edited | partial;  final?: what was written when not `replace`
  beside?     { left, right }: what of a word stood beside `find` when it was filed (2.115.2)
  tokenHash?, filerHash?  server-side only; `shown` strips them
```

- **Filing** (`file`) quotes the text as it is: `find` has to be in it exactly
  once (`range`) or be it (`file`), the proposal has to change something and
  say why. The same filer proposing again over the same quoted text revises its
  pending proposal (`fileProposal`), under the token it already holds. The same
  filer is the one with that token, or with what the host stamps on its calls
  (2.115.0, below), never one that gives the same name.
- **Measuring** (`measure`, run on every read by `measured`) compares the hash:
  unchanged is the same proposal; a change elsewhere rebases it onto the new
  hash; the quoted text rewritten in part, or part of a longer word now, is `stale: changed`, now there twice
  `ambiguous`, gone `gone`. A stale proposal whose words come back is pending
  again. Nothing is dropped: a person sees it and can decline it, its filer can
  withdraw it.
- **Applying** (`apply`) refuses a hash that does not match and a quote that is
  not there exactly once and whole, and hands back the text; the module writes it.
- **Deciding** (`decide`) is pure: accept as proposed, with `final` (the
  person's wording), or with `hunks` (the indexes to take, `partOf`); decline
  with a reason, one line, 400 characters; withdraw by the filer. A stale
  proposal can be declined or withdrawn, never accepted. Each carries the version
  the person saw (`seen`, 2.115.0).
- **The book** (`ProposalBook`) is one file per module (or per name), oldest
  first, every settled proposal kept until the newest sixty.
- **The sentences**: `outcomeSaid` (`declined: <reason>`), `decisionNews`
  (`Declined: <reason> — your proposal on <file> (<id>).`, for a module that can
  reach the filer's session), `proposalLine` (one line of `list_proposals`),
  `countSaid` (`3 proposed changes`).

### Hunks

`hunksOf(base, proposed)` finds where two texts differ by line, then tightens
each block by the words both sides share at its front and back, so one changed
word in a long paragraph is one changed word on screen. `takeHunks` and
`partOf` are the partial accept. The diff runs in a page and in a server; no
module needs a second one.

## No text is lost unseen (2.115.0)

kehikko-paper#90: an agent took the words a proposal was DRAWN as for the proposal,
filed it again with only those, and the rest of the passage was deleted on Accept.
The same fault here had six shapes. The rules, all additive:

1. **A revision keeps what the version before it kept.** `lostBetween(base, earlier,
   later)` compares words, marks, control sequences and the line breaks that mean
   something. What the earlier version added may go, what it removed may stay
   removed, words may be reworded, wrapped prose may be wrapped again. Less put in a
   place than was taken there, or markup (``\ { } [ ] < > & $ % ^ ~ # | ` *``) or a
   meaning line break that went, is a deletion: refused, naming it and printing the
   version that waits, unless the call says `deletes: true`. A break is only wrapping
   when the line before is prose of 40 characters or more and the next begins as
   prose; an item, a row, a heading, an indented or a short line is not. Moving text
   counts as deleting it, so it has to be said. From Paper's `kept.ts`, without its
   brace count, which is LaTeX's.
2. **`whole: true` does not delete in silence.** A rewrite that drops more than ten
   words with nothing in their place, or a twentieth of the text when that is more
   (`WHOLE_DROPS_MOST`), is refused without `deletes: true`; measured against the
   text, so small steps do not add up. The page draws what differs rather than the
   two texts one after the other, and says how much goes.
3. **`list_proposals` prints no text that is not the stored one.** `find -> replace`
   as they are when both are short and on one line; otherwise the places that differ,
   as JSON strings, led by how much they are part of. Nothing is clipped with `…`
   or flattened.
4. **`read_proposal` reads back exactly**: `--- replaces ---`, `--- with ---`, (`--- what
   was actually written ---`,) `--- end ---`, each text between two markers with one
   line break on each side. When a text holds a line like a marker (or a carriage
   return), all of them are JSON strings and the markers say `(a JSON string)`.
5. **A filer is known by a token or a stamp, never by a name.** The token
   `propose_change` hands out, or `ProposalCall.place`: the place token on the door's
   URL, which every agent program's session has. Only its hash is kept (`filerHash`).
   `by.session`, when the module itself sets it, counts too. Two agents over the same
   words are two proposals; each hears of the other, the person sees both, and
   accepting one makes the other stale. A token that fits none over those words files
   nothing. A module that files its own passes `filer` (any constant of its own).
6. **The person answers what they saw.** `proposalRevision` is what leaves, what
   arrives, why, and how often it was revised; not the text elsewhere. `decide` refuses
   an answer whose `seen` is another version, whether accept, hunk, edit or decline.

**A page that sends no `seen`** is held to this: a proposal never revised is accepted
as before; one that was revised is not accepted as proposed, whole or by hunk
(`PROPOSAL_SAYS.unseen`); the person's own wording (`final`) is taken, because what is
written is what they typed over the same quoted words; a decline is taken.

**A module that moves to 2.115.0 changes three lines**: `{ place }` as the fifth
argument of `answerProposalTool`; `decisionOf(body)` in the answer's route; `seen` on
`onDecline` (`onAccept`'s `take` already carries it, if the page sends all of it).
Without the first, an agent that does not pass its token files a second proposal where
it used to revise. Without the second, a revised proposal can be declined or accepted
as edited but not accepted as proposed. Without the third, a decline is taken whatever
was seen. A module that stays on an older version keeps the faults, and its book and a
newer module's are the same file format: an older `shown` leaves `filerHash` (a hash)
in what its own page is handed.

## Whole words (2.115.2)

A quote is found again as characters, and characters are found inside other words.
"two agents want" is in "two agents wanted", so a proposal over it was pending there,
and accepting "one agent wants" wrote "one agent wantsed". Now:

- A filing keeps what of a word stands right beside its quote (`beside`: `''` and `''`
  for whole words, `{ left: 'f', right: '' }` for "arm" in "farm"; at most 200
  characters a side). `standing(text, proposal)` finds the quote exactly once AND
  with the same beside it; `measure` and `apply` both go through it. Anything else is
  `stale: changed`, saying the word. It is pending again when the word is back.
- A word is letters, digits, accents and low lines of any script (Unicode), with a
  hyphen or an apostrophe between letters, a point or a comma between digits, what
  joins emoji, and no half of a character. Markup is not part of a word.
- A script without spaces between words (Chinese, Japanese, Thai, Lao, Khmer,
  Burmese, Tibetan) does not say where a word ends: the one letter on each side is
  kept, so that a change elsewhere in the sentence holds nothing.
- Half a word can be proposed over on purpose, and is accepted while that word is
  the same. `propose_change` says so in its answer, since it is hardly ever meant.
- One without `beside` (filed before 2.115.2) has to stand whole. Over half a word it
  is held with why and not dropped: the person can decline it, its filer withdraw it
  and file it again. In a script without spaces it is not held for its neighbours.
- A held proposal whose words are there inside others is not revised by filing it
  again: the filer is told to read the text, and to quote whole words or withdraw it.

A quote that is in the text twice as characters is still ambiguous, also when only one
of them is whole. `locate` alone is characters; a module that draws a proposal in its
text uses `standing`.

## Where the book lives, and why in the project

`<project>/.kehikot/<module>/proposals/<name>.json`. Paper keeps its suggestions
on the machine, and its `proposals.ts` argues for that: a project that commits
`.kehikot/` would carry a half-considered suggestion in its git history. The
library keeps them in the project all the same, because every other module's
data is there — the host's per-project setting decides what is committed, once,
for all of it — and because what became of a proposal (declined, and why) is a
record about the text that should travel with the text. A module that disagrees
hands `ProposalSite` another `ProposalKeeper`.

**A book that cannot be read is not an empty one (2.115.1).** A git merge left in
the file, half a file, JSON of another shape, no permission: `fileKeeper` throws
`ProposalsUnreadable`, whose message names the file and says that it is kept. No
write goes over it or removes it. `fileProposal`, `decideProposal` and
`withdrawProposal` refuse with that sentence (`unreadable: true`; nothing is written
to the text either), the tools say it, and `openProposals`, `settledProposals`,
`proposalOf` and `measured` throw it: a module's page route lets it fail (a 500,
and the page keeps what it last read) or answers its message, never an empty list.
Only a missing file is an empty book. A keeper of a module's own does the same.

**An odd entry costs the others nothing (2.115.2).** An entry of the list with a field
missing or of another kind, or with an id that was taken, is in `ProposalBook.odd`:
not listed, not answered, and written back as it is by `fileKeeper` on every write (an
empty book with one is not removed). `list_proposals` says how many there are
(`oddSaid`). Put right by hand, it is a proposal again. A keeper of a module's own
that stores the book it is handed keeps them too. The file's other fields are kept.

## Telling the filer

`list_proposals` is the push path every module has: an agent that filed three
proposals reads what became of them, with the person's reasons. Where a module
can reach the filer's session (an agent module's messages, its activity), it
sends `decisionNews(proposal)` from `onSettled`. The library sends nothing
itself: it has no wire.

### The follow-up digest (2.75.0)

One message per decision interrupts an agent five times while the person
reviews five proposals. `proposalDigester` tells the filer ONCE, when the
person has finished: when the last open proposal from one filer (its session,
else its kind and name: `filerKey`) at one text is settled and nothing more is
decided for `DIGEST_QUIET_MS` (30 s), it sends one `digestNews`:

```
Your 5 proposed changes to main.tex were answered: 3 accepted (1 with edits), 2 declined: "Too long."; "Off topic.". list_proposals shows each one.
```

A decision in the quiet while starts it again; a proposal the filer files
meanwhile holds the digest until that one is answered too. Withdrawals are the
filer's own act and are not reported back; the person's own proposals never.
Per-decision lines (`decisionNews`) only with `each: true`.

```ts
import { openProposals, proposalDigester } from 'kehikot-module-protocol/proposals'
import { askHost } from 'kehikot-module-protocol/serve'

const digester = proposalDigester({
  open: (project, file) => openProposals(site, project, file),
  send: async ({ by, text }) => {
    const token = tokenOfSession(by.session) // the place token the filer's request came with
    if (token) await askHost('messages.notify', { token, body: text, kind: 'report' }, { module: ID })
  },
})
const site: ProposalSite = { /* … */ onSettled: (project, proposal) => digester.settled(project, proposal) }
```

## The header and footer rule

The count is a readout about the text on screen, so it is a footer `text`
(`3 proposed changes`, `Proposal 2 of 3`), with Previous and Next beside it
acting on it (`actsOn`). `proposalsFooter(state)` builds the three items;
`useProposalWalk` keeps the position, answers the two presses, and scrolls the
current proposal into view. Nothing goes in the header: accepting and declining
are presses on the proposal itself.

## What Paper taught

Paper's `proposals.ts` and `latex/propose.ts` are where these rules come from:
quote the text rather than a byte range; carry the hash of the whole file;
relocate rather than drop when the file changes; refuse ambiguity rather than
guess; keep only the hash of the filer's token; the same filer revising its own.
Paper keeps its own implementation because its proposals are byte ranges inside
a LaTeX source drawn into a CodeMirror editor beside a PDF, with groups, a
review of changes found on disk, and git staging; this library is the part
every module with a text file shares, with one thing Paper had not: the reason
a proposal was declined, kept on the record and told to the agent.
