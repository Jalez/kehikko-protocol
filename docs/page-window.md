# A page in a window of its own

`page.window` (2.117.0). A module that keeps a page somebody else made — a prototype an agent handed in, a
report with scripts — can ask the host to show it in a window outside the canvas. The host asks the person
**every time**, and opens it in a separate program that knows no module and no host.

```ts
import { openPageWindow, pageWindowOffered } from 'kehikot-module-protocol/client'

pageWindowOffered(host.answers)                       // offer the press only when this is true
const said = await openPageWindow(host, { title, html })  // in the handler of the person's press, nothing awaited before
```

| `outcome` | means | what a module does |
| --- | --- | --- |
| `opened` | The person said Open, and the window is open. | Nothing; they see it. |
| `declined` | The person said no, or the host did not ask them: no press, or a question is open already. | Say the `why` beside the control. Never ask again by itself. |
| `unavailable` | Nothing here can open one, or it is not known whether it was opened. | Say the `why`, and offer what works without it (Save a copy). |
| `too-big` | The page is over 5 MB. | Say so; offer the copy. |

A no always has a `why`, one line of words of at most 400 characters. The answer waits on a person, so it is asked
with `PERSON_ANSWERS_WITHIN_MS`. `openPageWindow` never throws, and `pageWindowSaid` reads an answer asked for another way.

## The call

`page.window { title, html }`, answered `{ outcome, why }` (`pageWindowParams`, `pageWindowResult`).

- **`title`**: one line, at most 80 characters. What is not seen but is read is taken out (`plainWords`): control
  characters, marks that turn the reading direction round, zero-width spaces, halves of characters. A title
  nobody can see is refused. What the person is shown is what the window gets.
- **`html`**: the whole page, sent on byte for byte; at most 5 MB of UTF-8 (`LIMITS.PAGE_WINDOW_HTML`). Never cut.
- **Nothing else.** There is no module, project, address, size or place to name: the asker, its frame and its
  project are what the host knows of the frame that asked. A key beside the two is left out.

## Who may

- **A module's page, and only on the person's fresh press in it**, by the host's own rule for one, read when the
  call arrives. It is not in `SERVER_METHODS`.
- **Nothing for agents.** No tool of the host's door reaches it, and a header press of an agent's (`press_item`)
  is no press of the person's. A host adds no way around that.
- **One open question at a time**, whichever module asks. A call while one is open is `declined` at once, and is
  not kept for later.
- **No "do not ask again"**, for a module, a project or a page.

## What a host does

`readPageWindow(params, { pressed, asking, can })` is the reading of a call; it is pure and never throws. A host
calls it with the params **as they came** (the schema alone would answer a page that is too large as a call that is
malformed), and then shows and opens what it gave back, never the params.

1. **Ask, in its own dialog, every time:** which module asks (its registered name), the title, the size, one
   sentence of what the window is, and Open and Cancel. Text only. Cancel, Escape, and the page that asked going away
   are a no.
2. **Open it in a separate program**, not in a window of its own process and not in the person's browser: the
   page's bytes go to it directly (standard input), never by an address of the host's or of a module's. The
   host knows the program by its pid, says in a row of its own that it is open, with **Stop**, and stops every one
   when it quits. How many may be open is the host's to bound.
3. **The title bar says whose it is and is not**, and the title cannot push that out of sight (hence 80
   characters): what it is, the title, and that it is not Kehikot.
4. **All or nothing.** A host whose program cannot set every one of the limits below answers `unavailable`, and
   so does a host that has no such program (a plain browser).

`pageWindowConformance` in `/testing` holds a host to it: no press, every time, two asks, a no, too large by bytes,
an unreadable call, an unseen title, a forged asker, nothing to open it with. `fakePageWindowHost` stands in for
one in a module's tests: an app, a plain host, an older one, a person who says no, a window that fails.

## What it protects against

Each is the window program's to hold, and it opens nothing when it cannot. What was read in the engine's source and
not yet tried by hand on the built app is marked *by source*.

- **A page that loops or grows** holds up neither the canvas nor another module: it is another program, and Stop
  ends one pid.
- **Reach to a module or to the host:** none is given. No bridge into the app, no address, no ticket, no origin.
- **The person's sign-ins:** a store that is not kept, and is not their browser's.
- **Data leaving:** every load is blocked but the page itself, `preconnect` and DNS prefetch among them (*by source*),
  and WebRTC is off (Lockdown Mode, *by source*).
- **Camera, microphone, file picker, downloads, new windows, navigation, other programs' links:** denied, each one.

## What it does not protect against

Said as plainly, in a host's own words too:

- **A page can still use 100% CPU and memory until it is stopped.**
- **A hole in the web engine is not covered.** It is the same engine, the program is not sandboxed by the system, and the
  engine's network process can reach TCP. So never promise that a page has no way out; say what is blocked.
- **Phishing inside the window** is limited to a title bar that says what it is. A page can draw a sign-in form.
- **The clipboard** can be written after a press in the page.
- **Some pages do not work in it:** Lockdown Mode takes WebGL, Web Audio, FileReader and more away, and slows scripts.

## Older hosts, and the capability

`page.window` is under **`view:expand`**: what this container shows, shown elsewhere, on the person's press. It has
no capability of its own, on purpose. A host does not frame a module that DECLARES a capability it does not know
(`fitOf`: "needs a newer Kehikot"), as `services:call` showed, and a module that can offer "Save a copy" instead should
run on every host. So:

- **A host before 2.117.0** frames the module as ever. Its greeting does not list `page.window`
  (`hello.answers`), so `pageWindowOffered` is false and nothing is asked; asked all the same it
  answers `unknown-method`, which `openPageWindow` says as `unavailable`.
- **A host from 2.117.0 that cannot open one** lists it and answers `unavailable`.
- **A module that declared `view:expand` before** may ask too. It grants nothing the person does not say yes
  to: the press and the question hold every time, whoever asks.

The protocol has no list of capabilities a module can do without. If more methods come to need one, the shape would
be a top-level manifest field (as `opens` and `events` are, so an older host reads past it) that a host adds to
`declares.uses` when it knows the word. It is not part of this version.
