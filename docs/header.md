# The header: switches, toggles, jumps and runs the host draws

What a module declares so that its view switches, toggles, jumps and runs appear in the container's named menus instead of in a toolbar of its own; the press the host relays; and the answer. This is step 1 of [kehikko#62](https://github.com/Jalez/kehikko/issues/62): the protocol's half. The host's drawing and its press channel are specified at the end, not built here.

The shapes are in `src/header.ts` and `src/messages.ts`; the client is `Connection.header`, `HostEvents.onPress`, and the same two on `hostStore` and `useHost`.

Back to the [index](README.md).

## What goes in the header, and what in the footer (2.47.0)

The header says **how the module is set up**: view switches, modes, layouts, sorting, filters, scope, toggles that change behaviour, starting or creating things, and picking which thing is shown when that is a choice. Live state — meters, counts, status, progress, where you are in the content — goes in the [footer](footer.md#what-goes-in-the-header-and-what-in-the-footer-2470), with the few actions that act on one of those readouts.

It matters because a host can fold a container to one row, the header alone: what is left has to be enough to see how the module is set up. Folded to two rows, the footer shows as well, and it carries what is going on now. A header label that reads as a readout (`41%`, `3 / 12`) is pointed out by `rowsAdvice`, as advice and never as a refusal. The whole rule, with its tests, is in [the footer](footer.md#what-goes-in-the-header-and-what-in-the-footer-2470).

## The three messages

| message | direction | carries | answered |
|---|---|---|---|
| `kehikot.header` | module → host | `items`: every item, whole | no |
| `kehikot.press` | host → module | `id`, `item`, and `value` for a switch, a go or a toggle | by `pressed` |
| `kehikot.pressed` | module → host | `id`, `ok`, `why` | — |

**The module owns all the state.** The host draws what was last declared and remembers nothing: not which option a switch is on, not whether a run is busy. After every change, the press included, the module declares the header again.

**Whole list, every time.** A declaration replaces the last one and never merges with it. `items: []` takes the module's menus away. The client remembers the last list and sends it again after `ready` on every greeting, exactly as it does for filters, so one call at mount is correct across a reload of the frame.

**A module that declares nothing gets nothing.** No message, no menus, and the header looks as it does today.

## The four kinds

```ts
host.header([
  { kind: 'switch', id: 'pane', label: 'Pane', options: [{ id: 'source', label: 'Source' }, { id: 'pdf', label: 'PDF' }], value: 'source' },
  { kind: 'toggle', id: 'wrap', label: 'Wrap long lines', checked: false },
  { kind: 'go', id: 'section', label: 'Sections', options: sections.map((s) => ({ id: s.id, label: s.title })) },
  { kind: 'run', id: 'compile', label: 'Compile', shortcut: '⌘B', state: 'idle', result: '1.2 s · p. 3/12' },
])
```

| kind | is | its own fields | a press carries | menu |
|---|---|---|---|---|
| `switch` | one of several views | `options`, `value` (one of them) | the option's id | View |
| `toggle` | on or off | `checked` | the state wanted, `true` or `false` | View |
| `go` | a jump to one of several places; nothing is held afterwards | `options` | the option's id | Go |
| `run` | an act | `state` (`idle`, `busy`, `failed`), `result`, `disabled`, `confirm` | nothing | Run |

Every item has `id`, `label`, and optionally `icon` (a name such as `file-text`; a host draws the ones it has), `shortcut` (a hint to show; the host binds no key), `group` (a heading inside its menu), `agents` and `tool` (below).

**An option** of a switch or a go item has `id` and `label`, and since 2.68.0 optionally `group` and `detail`. `group` is the heading the option is drawn under inside its item: options are drawn in the order given and a heading starts wherever the group differs from the option before it (`optionSections` is the rule), so a chooser can say *This kehikko’s conversation* above one option and *Other conversations here* above the rest, then end with ungrouped options (*New conversation*) set apart by a rule. `detail` is a quieter second line under the label (`needs you · 5 min ago`). Both are text, never markup. A host before 2.68.0 strips both and draws the label alone, so the label has to say what the option is by itself; put what is secondary in `detail`.

```ts
{ kind: 'switch', id: 'conversation', label: 'Conversation: Fix login bug', value: 's1', options: [
  { id: 's1', label: 'Fix login bug', group: 'This kehikko’s conversation', detail: 'needs you · 5 min ago' },
  { id: 's2', label: 'Draft the results', group: 'Other conversations here', detail: 'idle · 2 h ago' },
  { id: 'new', label: 'New conversation' },
] }
```

**The kind fixes the menu** (`HEADER_MENUS`). A module cannot put a run under View or invent a fifth menu, so the header reads the same on every container: View, Go, Run, then the host's own Frame.

**A toggle's press says the state wanted**, not "flip". A press that is delivered twice, or that an agent sends when the toggle is already on, then changes nothing.

**A run** says how it is going through its own fields, declared again as they change: `state: 'busy'` while it is in flight (the host shows it on the menu's trigger and does not send a second press), `state: 'failed'` after a failure (also on the trigger), `result` for what the last one came to in a word or three, and `disabled` with the sentence saying why it cannot be run now. `confirm: true` asks for the two-press arm; the arm is the host's, as it is for `clear`, and the module adds no confirmation of its own.

### Limits

| | |
|---|---|
| `HEADER_ITEMS` | 24 items, over all four kinds |
| `HEADER_OPTIONS` | 64 options in one switch or go item (a paper's sections) |
| `HEADER_ID` | 64 characters; `__proto__`, `constructor` and `prototype` are refused |
| `HEADER_LABEL` | 48 characters, for an item and for an option |
| `HEADER_GROUP` | 24 |
| `HEADER_OPTION_GROUP` | 32, an option's group (2.68.0) |
| `HEADER_OPTION_DETAIL` | 64, an option's detail (2.68.0) |
| `HEADER_ICON` | 32 |
| `PINNED_MAX` | 4 pinned runs drawn in the header (1.6.0) |
| `HEADER_SHORTCUT` | 16 |
| `HEADER_RESULT` | 32 |
| `HEADER_SIGNAL` | 24, a run's signal's words (2.197.0) |
| `HEADER_SIGNAL_SHORT` | 4, its short form (2.197.0) |

Item ids are unique in a header; option ids are unique in an item; a switch's `value` is one of its options. A list that breaks any of these does not parse, and the host reports it as it reports any message it cannot read.

## The press, and its answer

```ts
const host = useHost(ID, {
  onPress: ({ item, value }) => {
    if (item === 'pane' && typeof value === 'string') return showPane(value)     // then declare the header again
    if (item === 'compile') {
      if (!paper.main) return 'This paper has no main file to compile.'          // a sentence is "not taken, and why"
      void compile()                                                             // answers at once; reports through its header
    }
  },
})
```

`onPress` returns nothing (or `true`) for "taken", a sentence for "not taken, and this is why", or `false`; it may return a promise of any of them. `connect` sends exactly one `kehikot.pressed` for every press, whatever the listener does: it answers `ok: false` itself when there is no listener, when the listener throws, and after `PRESS_BACKSTOP_MS` (two seconds) when the listener has not said.

**"Taken" is not "finished".** A compile that takes a minute answers at once and declares `state: 'busy'`, then `idle` with a `result`. `pressed` is the acknowledgement; the header is the report.

**A press the header cannot take never reaches the listener.** Between the menu being drawn and the press arriving, the module may have declared a new header. So the client judges each press against what is declared *now* (`pressRefusal`): an item that is gone, an option that is not offered, a toggle without a state, a run that is `disabled` or already `busy` are answered `ok: false` with a sentence naming what exists. A host asks the same function before it sends, and uses the same sentence to refuse an agent.

A host sends `press` only for an item in the module's last header, and must time out: no `pressed` is "not taken".

## Agents, and the tool that does the same thing

Three cases, said per item:

| the item says | an agent | |
|---|---|---|
| nothing | cannot press it | the default. Person-only |
| `agents: true` | may press it, through the host | the module opts each item in |
| `tool: 'run_tests'` | is refused, and told to call that tool | the module's own MCP door already does this |

`agents: true` and `tool` together do not parse: there is one way for a program to do each thing. `agents: true` on a run with `confirm: true` does not parse either: an act that needs a person's second press is not one an agent takes. A toggle the module never wants an agent near (Paper's Auto) simply says nothing.

This is where the header meets [asking a module to show something](asking.md). They are the two ways into one act:

- **A program asks at the door.** An agent or another module calls the module's own MCP tool. For "show this now" that is the `show` tool the manifest's `mcp.subjects` names.
- **A person asks in the header.** The same jump is a `go` item, and the item says `tool: 'show_section'`.

So an agent never presses a header item to make a module show something; the host's `press_item` refuses and names the tool. Pressing through the host is for what a module has *only* as a control on its page: a view switch, a toggle, a run with no tool behind it. Both ways arrive at the same code in the module, and both are honest about the page: a press needs an open page to reach, and a show tool answers `unseen` when there is none.

## Worked: Paper

Today Paper draws Source / PDF tabs (only when narrow), a "Show in PDF" button that also switches to the PDF, a Sections select, Compile, Commit, a status line and an Auto toggle. As a header:

```ts
const items: HeaderItemInput[] = [
  { kind: 'switch', id: 'pane', label: 'Pane', value: pane,
    options: [{ id: 'source', label: 'Source' }, { id: 'pdf', label: 'PDF' }] },
  { kind: 'toggle', id: 'auto', label: 'Apply proposals automatically', checked: auto },          // person-only: says nothing about agents
  { kind: 'go', id: 'section', label: 'Sections', tool: 'show_section',
    options: sections.map((s) => ({ id: s.id, label: s.title })) },
  { kind: 'run', id: 'compile', label: 'Compile', shortcut: '⌘B', agents: true,
    state: compiling ? 'busy' : failed ? 'failed' : 'idle',
    result: last ? `${last.seconds} s · p. ${page}/${pages}` : null },
  { kind: 'run', id: 'commit', label: 'Commit', confirm: true,
    disabled: dirty ? null : 'Nothing has changed since the last commit.' },
]
useEffect(() => host.header(items), [host.header, pane, auto, sections, compiling, failed, last, page, pages, dirty])
```

- **One switch, Source / PDF.** Choosing PDF reveals the caret's line; that is what "Show in PDF" did, so the button goes. The module does the reveal in `onPress` when `value === 'pdf'`.
- **Sections is a Go item**, and names the tool that does the same for a program.
- **Compile is a Run item agents may press**, with the status line as its `result`. Busy and failed show on the Run trigger without opening the menu.
- **Commit is confirmed** (two presses, the host's arm), and so is not for agents.
- **Auto is a toggle no agent can press**, because it does not say `agents`.

`show_section` is a tool Paper does not have yet; until it does, the Go item leaves `tool` out and is person-only.

Slides follows the same lines: Edit / Preview is a switch; the decks are a Go item; Present, Presenter view, Export PDF and History are Run items. Presenter is a run, not a view: it opens another window. A Go item over the slides themselves would say `tool: 'show_slide'`.

## When the host does not draw it (2.176.0)

A page opened on its own port has no host to draw anything, and a host may frame a page and draw no
header. For both, the page draws its declared items itself, with the protocol's one control:

```tsx
import { HeaderFallback } from 'kehikot-module-protocol/client/header-fallback'

<HeaderFallback host={host} items={items} onPress={press} className="absolute top-1 right-1" />
```

`host` is `useHost()` (or anything with its `where`, `drawsHeader` and `headerPressed`); `items` the
list declared with `host.header(items)`; `onPress` the handler the host's presses reach, so a press
here does what a press there does. It is ONE "⋯" control, twenty pixels by sixteen, where it takes
no row, so it fits a container of any width and a folded one: the module places it (`className`)
at the end of a line it already has, or over a corner. Behind it are the items in the host's
menus' order (View, Go, Run), with item and option groups as headings; a confirmed run is armed by
the first press; more than four options are a native select. Every string is text, never markup.
It is drawn with the module's Tailwind: the module's CSS needs
`@source "../node_modules/kehikot-module-protocol/dist/client";`.

### Does the host draw it? (1.4.0) The rule, written once

The greeting says: `hello.header` is `true` when the host draws the module's header, `false` when
it does not, and absent from a host before 1.4.0. In the client it is `useHost().drawsHeader` (and
`facts.header` in `onHello`): `boolean | null`. `headerFallbackShows(host)` is the rule, and
`HeaderFallback` draws itself only when it says so:

- `where === 'unhosted'` (nobody frames the page): draw it.
- `where === 'listening'` (no greeting yet, at most `GREETING_GRACE_MS`): draw it — it takes no row.
  Something that does take a row (a page's own title strip around it) passes
  `headerFallbackShows(host, { whileListening: false })`, so a framed page does not show it and take
  it away as the greeting arrives.
- `drawsHeader === true`: do not draw it. The host has menus.
- `drawsHeader === false`: draw it, as in an unhosted page.
- `drawsHeader === null` (a host before 1.4.0): draw it until the first header press
  (`headerPressed`, 2.176.0, set by the client): a press arriving proves the host draws the header.
  Kept for the page's life, not across loads.

Before 2.176.0 this was copied by hand, two ways: the template's `components/header-menus.tsx` (the
host's three menus, drawn only when `unhosted`, so a framed page on a host that draws no header had
no controls at all), and a "⋯" `header-fallback.tsx` in eight modules (this rule, with the press
remembered in `localStorage`). Both are replaced by this.

A module may declare its header whichever way it draws; the host that does not draw it drops it.

## A run may ask for full screen (1.4.0)

A press is relayed to the module as a message, and a relayed press carries no user activation, so a
module's `onPress` cannot call `requestFullscreen()` or open a pop-up: the browser refuses. The host
can, from its own click handler. A `run` item says so:

```ts
{ kind: 'run', id: 'present', label: 'Present', surface: 'fullscreen' }
```

`surface` is optional, one value today (`RUN_SURFACES`: `'fullscreen'`), and only on a run. The
contract, for a host:

1. On the person's press of that item, **from the click handler itself** (no awaiting before it),
   make this module's frame fill the screen, then send the ordinary `kehikot.press` and keep its
   timeout. Do not wait for the module's answer first: activation expires.
2. Full screen is the frame's, not the page's: the host's own chrome is hidden, the module is not
   resized by anything but the viewport, and it still receives `resize` and its header as before.
3. **Exit** is the host's: Escape (the browser's own), and a way back it draws when it can (a
   corner control). On exit, send nothing; the module learns from the size change. Focus goes back to
   the control that was pressed, or to the container's header when it is gone.
4. A press the module refuses (`pressed` with `ok: false`) leaves full screen again at once, with
   `why` shown.
5. Refused for an agent's press (no person, no activation): relayed as an ordinary run, no surface.
6. A host that does not know the field strips it and relays the press; the module should still do what
   it can without full screen. A host that cannot go full screen (a webview that refuses) does the
   same.

## Pinned actions (1.6.0)

A run's place is the Run menu: two presses. For the few actions a person repeats (accept, reject,
previous, next in a review), a module marks the run `pinned: true` and gives it an `icon`:

```ts
{ kind: 'run', id: 'accept', label: 'Accept edit', icon: 'check', pinned: true }
{ kind: 'run', id: 'reject', label: 'Decline edit', icon: 'x', pinned: true, disabled: 'No edit is open' }
```

Both fields are optional, and `pinned` is only read on a `run` (ignored on other kinds). Only
DRAWING changes: the item stays in the Run menu, an agent presses it by id exactly as before
(`press_item`, `agents`, `tool` are unchanged), and `kehikot.press` is the same message.

The contract, for a host:

1. **Where.** Pinned runs are icon buttons in the container header, left of the View/Go/Run menus,
   in declaration order. `pinnedRuns(items)` returns them: the `pinned` runs, at most
   `LIMITS.PINNED_MAX` (4). A fifth and later pinned run is not drawn pinned and stays in the menu.
2. **Name.** `label` is the tooltip and the accessible name (`aria-label`); the icon is decoration.
3. **Icon.** `icon` is any short string (`HEADER_ICON`, 32). The vocabulary a module may count on is
   `HEADER_ICONS`: `check`, `x`, `chevron-left`, `chevron-right`, `pencil`, `play`, `stop`,
   `refresh`, `undo`, `external`. A host maps each to its own icon set and may know more. A name it
   does not know (or no `icon`) is drawn as the first letters of the label.
4. **Disabled.** A run with `disabled` is drawn dimmed, inert, with the reason as its tooltip, and
   never hidden: the header does not jump when an edit comes and goes.
5. **Busy.** `state: 'busy'` draws a spinner in place of the icon and the button takes no press.
   `failed` and `result` may be shown as a title suffix or a small mark; the menu shows them too.
6. **Confirm.** A pinned `confirm: true` run arms on the first press (the button changes, as the
   menu entry does) and runs on the second, same timeout.
7. **Narrow.** A host may drop pinned runs back into the menu when the container is narrower than
   it can draw them in (suggested: under 360 px). Nothing is lost: the menu always holds every run.
8. **Surface.** `surface: 'fullscreen'` works the same from a pinned button (from its click handler).
9. **Folded.** Folded to its header, the container draws the pinned buttons or hides them, the host's
   choice; the menus hide as before.

A host before 1.6.0 strips `pinned` when it parses and draws the item in the Run menu only; `icon`
was already accepted. A module needs no check: it declares the same header either way.

## A signal (2.197.0)

A pinned run is gone from the row when the container is narrow. For the one thing a person should
see now whatever the width — another conversation in this space is working, say — a run carries a
`signal`: its words in the row, and a short form for where the row is narrow.

```ts
{ kind: 'run', id: 'working-elsewhere', label: 'Switch to “Fix login”, working', icon: 'activity', signal: { words: '1 other working', short: '1' } }
```

The contract, for a host:

1. **Where.** In the container header's row at EVERY width and when folded, as the icon and the
   signal's text, ahead of the name: the name gives way (cut with an ellipsis) before the signal does,
   and a host makes room for it by drawing the rest of the header as it would at a narrower width.
   `signalRun(items)` returns it.
2. **Text, never colour alone.** `words` (24 at most) where the row has room, `short` (4 at most: a
   count, `2`) where it is narrow, always beside the icon and never dropped. The tooltip has `label`
   and the words.
3. **Name.** `label` is the tooltip and the accessible name, as for a pinned run.
4. **Press.** A press is a press of the run (`kehikot.press`, by id), so an agent presses it as any run
   (`agents`, `tool` unchanged). It is drawn once: a signal run is not also a pinned button nor a row
   of the Run menu.
5. **One.** At most one run of a header has a signal (`headerItemsSchema` refuses two), and not one
   that has to be confirmed: a signal is one press.
6. **Gone.** The module takes it away by declaring the header without it, and the row closes up.

A host before 2.197.0 strips `signal` when it parses and draws the run as it is: pinned if it is
pinned, in the Run menu otherwise. A module that wants it seen on such a host pins it too. The
footer has no signal: a footer run drops the field.

## Acts the host carries out (2.40.0)

A press is relayed to the module's page as a message, and a relayed message carries no user
activation: a page that writes the clipboard or opens a window from `onPress` is refused by the
browser, or by the desktop shell, without a word. So a `run` (in the header or the footer) may hand
the host the act itself, which the host does inside the person's own click:

```ts
{ kind: 'run', id: 'copy', label: 'Copy with links', copy: { plain: 'kehikko#12 Fix the bar', html: '<a href="https://github.com/…/12">kehikko#12</a> Fix the bar' } }
{ kind: 'run', id: 'open', label: 'Open in browser', open: 'https://github.com/Jalez/kehikko/pull/12' }
```

| field | the host | limits |
|---|---|---|
| `copy: { plain, html? }` | writes the clipboard with `text/plain` and, when given, `text/html` | `RUN_COPY_PLAIN` 65 536, `RUN_COPY_HTML` 131 072 characters |
| `open: string` | opens the page in the person's default browser, as its own external links | `https:` only, a host, no user name or password, `LIMITS.URL` |

- **One act per run**, never both; a run that copies or opens is a person's (`agents: true` beside
  either does not parse) and asks for no `surface`.
- **Text only.** `html` is written to the clipboard as text/html and never drawn, parsed or opened by
  the host. `open` is refused unless it is `https:` (`runOpenRefusal`).
- **Then the press.** The host does the act first, from the click handler, and then sends the ordinary
  `kehikot.press`, with `carried: 'copy'` or `carried: 'open'` when it did the act (absent when it
  could not: the clipboard refused). The module updates its state ("Copied 3") and declares again.
- **Which host does it.** The greeting's `carries` lists the acts (`['copy', 'open']`); in the client,
  `facts.carries` and `useHost().hostCarries`. A module gives a run `copy` or `open` only when the act
  is listed, and otherwise keeps the act in its own page, where it has the person's click (an in-page
  menu). A host before 2.40.0 strips both fields and only relays the press.
- **An agent's press** never reaches such a run: it does not parse with `agents: true`.

## What is not in 1.1.0

- **`clearable` and `refreshable` stay**, and are not deprecated. Folding the host's clear and refresh into Run items is the last step of the proposal and a breaking one (2.0.0), after the modules that use them have moved.
- **No pinned Run button** (changed in 1.6.0: see [Pinned actions](#pinned-actions-160)).
- **No keyboard binding by the host.** `shortcut` is a hint to draw; the module's own page handles the key.

## A message type the other side does not know

The proposal lists this as not established, and it decides the order things are released in. It is established here, from what the code does:

**The rule.** A receiver that meets a `kehikot.` message whose **type** it does not know drops it and says nothing. It was added by a later version of this package and is not a mistake. A message whose type it knows and whose **shape** it cannot read is a fault worth reporting. The two are told apart by `HOST_MESSAGES` and `MODULE_MESSAGES`: a type in neither list is unknown.

**The module half already does this.** `connect` parses with `hostMessageSchema` and returns on anything that does not parse. A `kehikot.press` sent to a module built on 1.0.0 is dropped in silence, and the host's timeout says "not taken". Nothing breaks in either order.

**The host does not, yet.** The host on `origin/main` (built on 1.0.0) parses with `moduleMessageSchema` and reports *every* failure as a fault on the container: "Paper sent a kehikot.header the host could not read." So a module that declares a header inside a 1.0.0 host is not broken, and is not silent either: the person sees a fault line on its frame, again on every declaration.

**So the order is: host first.** The host moves to 1.1.0 (it then reads `kehikot.header`, whether or not it draws it yet) before any module declares one. From then on the rule above holds on both sides, and the next new message type needs no order at all, provided the host also adopts the rule: check the type against `MODULE_MESSAGES` before reporting.

`view.fold` needs no order: it is a method, and a host without it answers `unknown-method`, the refusal a caller is already told to expect. Neither do `mcp.subjects` and `containers[].folded`: a schema that does not name a field strips it.

## What the host does (not built here)

0. **List `view.fold`** in `src/host/division.ts` in the change that moves to 1.1.0. The host's own guard refuses to start against a protocol that names a method it does not answer; a case that answers `declined` is enough until step 5.
1. **Read `kehikot.header`** into the conversation's watcher, beside filters, and drop it when the frame is replaced. Drop unknown message types in silence (above).
2. **Draw** View, Go and Run from `HEADER_MENUS`, grouping by `group`, with its own Frame menu after them; truncate labels with the full text in a `title`; show `busy` and `failed` on the Run trigger; arm a `confirm` run on the first press. Folded, the module menus hide.
3. **Send `kehikot.press`** with a correlation id, only for an item in the last header and only when `pressRefusal` is `null`; time out (longer than `PRESS_BACKSTOP_MS`); show a refusal's `why`.
4. **`press_item { module, item, value }`** at its own MCP door, through the open page: refuse an item that is not `agents: true`; refuse an item with `tool` by naming that tool and the module's door; refuse with `pressRefusal`'s sentence; refuse when no page is open. And list each container's items in `read_canvas`, which means the page posts each declaration to the host's server.
5. **Answer `view.fold`**, fill `containers[].folded`, and say on the container who asked.

## Inline option actions (2.217.0)

A switch or go option can offer either action independently. For example,

```ts
{ id: 'notes', label: 'Notes', token: 'notes-r7',
  edit: { text: 'Notes' }, remove: { confirm: 'This keeps the underlying file.' } }
```

The token is a nonblank opaque revision (1–256 characters). Change it whenever
the target, editable text, permission or meaning of the confirmation changes.
It is visible to the host. Keep secrets out of it. Initial text can be empty.
Confirmation copy must be nonblank. Both are single lines of at most 200 UTF-16
code units. The host supplies the option label and a separate Delete button.

Handle `optionAction` before ordinary selection in `onPress`. A person presses F2
or the pencil to edit, or Delete or the X to review removal. Cancel sends nothing.
The host sends `kehikot.optionPress` with the usual protocol and correlation id,
`item`, `value` (the option id, even on an inactive row), `token`, `pass` and
`optionAction` ('edit' or 'delete'). Only edits include `text`, trimmed and
nonempty, up to 200 units. The client checks the current header again.
Return the usual asynchronous press answer and redeclare after success.

Before writing, call `vouchPressPass(pass)` on the module server. Require
`person === true`, your own module id and exact equality for item, value,
token, optionAction and text (including absent text for deletion). Fail closed
on a missing or spent pass. Check authority and revision again at the write.
Never fall through to selecting the option on refusal.

Older hosts strip these declarations. Older clients ignore the distinct
message type. Ordinary selection keeps using `kehikot.press`. These actions
are absent from agent presses, the footer and standalone fallback controls.
