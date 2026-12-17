# The shared plumbing of a module: its page, ticket, doors, own API, host hook, not-ready screen and build identity

Added in 0.35.0; 0.36.0 closed the gaps fourteen modules found adopting it (each marked *0.36.0* below). Everything here is a convenience, like the rest of `/client` and `/serve`: a module that hand-rolls all of it is exactly as conforming. It exists because eighteen modules had each typed the same things out — sixteen copies of `page(ticket)`, fourteen JSON body readers, seventeen copies of the middleware that serves the manifest and the page, thirteen hand-rolled host hooks (4,472 lines, all different), and about a dozen wordings each for "waiting", "nothing is framing this page" and "my own server did not answer", several of them drawn for the wrong state.

| piece | where | replaces in a module |
|---|---|---|
| `pageDocument`, `themeScript`, `fillPage` | `/serve` | `page/document.ts`: `PAGE_SHELL`, `page(ticket)`; the placeholders of a page built ahead of its server |
| `mintTicket`, `sameTicket`, `ticketOf`, `refuseTicket`; `TICKET_HEADER` | `/serve`, front door | `TICKET = crypto.randomUUID()`, `ticket !== TICKET`, the header's name |
| `readJsonBody` | `/serve` | `body(request)` in `vite.config.ts` |
| `asker`, `admits`, `saysJson` (*1.1.1*) | `/serve` | nothing: what a door requires of a request, for a module that serves one outside `doors()` |
| `doors`, `doorsHandler`, `doorsFetch` | `/serve` | the `doors()` plugin in `vite.config.ts` (about 75 lines, plus SSE where a module had it); the `fetch` handler of a `Bun.serve` server |
| `establishBuild`, `commitOf`; `buildSchema`, `compareBuilds`, … | `/serve`, front door | nothing: new |
| `ticket`, `ask`, `answered`, `replied`, `probeServer`, `follow`, `pageBuild`, `applyTheme` | `/client` | `src/store/ask.ts` or `src/wire/api.ts`: the ticket reader, the `fetch` wrappers, `EventSource` |
| `held` | `/client` | `src/store/held.ts`: what somebody was typing, kept across a reload |
| `useHost` | `/client/react` | `src/wire/use-kehikot.ts` |
| `hostStore` | `/client` | the same, in a store outside React: its own grace timer, theme and stale reload around `connect` |
| `Cover`, `coverFor`, `COVER_WORDS`, `useServerStanding` | `/client/react` | every module's own waiting / unhosted / no project / no epic / loading / error screens |

A module's `vite.config.ts` after:

```ts
plugins: [
  serves({ id: ID, prefer: PREFERRED_PORT }),
  doors({ manifest: MANIFEST, answer, build: BUILD, page: { title: 'History', ticket: TICKET } }),
  react(),
  tailwindcss(),
],
```

and in its `doors.ts`:

```ts
export const TICKET = mintTicket()
export const BUILD = establishBuild({ version: VERSION, dir: import.meta.dirname })
// …inside answer(method, path, query, body, ticket), before a write:
const refused = refuseTicket(ticket, TICKET)
if (refused) return refused
```

## The page document (`serve/page.ts`)

Generated rather than an `index.html` because the ticket is minted when the server starts and has to reach the page without a door of its own — a `GET /api/ticket` would hand the write credential to anything that asked. The ticket and the build ride in `type="application/json"` islands: inert, read with `JSON.parse` off `textContent`, and written so nothing in them can close the script element (`<` is escaped) or be mangled by `String.replace` reading `$&` out of a random ticket.

### What it paints before any script of the module's has run

Under Vite dev a module's stylesheet arrives from JavaScript, so without help the first frames of every load are the browser's own white, or the system's theme when the host is set to the other one. The head carries two rules — `html.light{background:…;color-scheme:light}` and `html.dark{…}` — and one plain blocking script (not a module: a module script runs after the first paint) that puts `dark` or `light` on `<html>`. That class is also what every module's own stylesheet keys on once it lands, so there is one answer, decided once.

The theme is decided from, in order:

1. `?theme=dark|light` on the page's address (`THEME_PARAM`). It is the only one of the four that is exact on a first load, and it is the host's to send: see "What the host must send for an exact first paint" below.
2. What the host said last time, remembered by `useHost` in the page's own `localStorage` under `THEME_KEY`. Only a module that declared `storage` has one; elsewhere the read throws and is skipped.
3. Nothing framing the page: the system's preference.
4. Framed with nothing to go on: `FRAMED_DEFAULT_THEME`, dark — the host's own default, which it uses whatever the system prefers.

**Why 4 is a guess and not "paint nothing".** The first design left a framed page with no known theme unpainted, on the reasoning that the host draws its themed card colour behind a transparent frame. Measured in WebKit, with the page framed from an origin its `frame-ancestors` allows, a document that has begun loading its modules is an opaque white rectangle whatever its own background and `color-scheme` say (`html` and `body` both computed transparent, pixel `rgb(255,255,255)`, under both system schemes). So unpainted means white, which is wrong for the default host theme. Dark is right for a default host, and after one greeting 2 is right for everybody with storage.

**Why there is no `<meta name="color-scheme">`.** The scheme is set by the same class as the background (`color-scheme` in the two rules), so the two cannot disagree; a static meta would state a scheme before the script has decided one.

### What the host must send for an exact first paint

A framed page that has never been greeted has nothing to go on but 4, so under a host set to LIGHT it paints dark until the greeting lands — a dark rectangle for the length of a module load. The fix is the host's half: **append `theme=dark|light` (`THEME_PARAM`) to the module's entry address when it sets the frame's `src`**, with the theme the host is drawing in at that moment, keeping whatever query the entry already has (`/app?theme=light`, `/app?mode=print&theme=light`). Nothing else is needed from it: the theme changing later is said by `kehikot.context`, as now, and the frame is not reloaded for it.

This package's half is done and needs no change in a module: the blocking script reads the parameter first, so the class is on `<html>` before the first paint; `useHost` then finds a theme already decided and leaves it until the host says one. `doors()` serves the page at `/app` whatever its query. Measured in WebKit, framed cross-origin by a white page that never greets, with the module script held back: `/app?theme=light` has `light` on `<html>` and the background `oklch(1 0 0)` before that script has run, under either system scheme, where `/app` has `dark` and `oklch(0.145 0 0)`. A value that is neither word is ignored. A window a module opens itself (a presenter, a print view) can pass the same parameter and needs no theme code of its own.

### A page built ahead of its server (*0.36.0*)

A module served from a build (`vite build`, then a `Bun.serve` process) cannot print the ticket at build time: it does not exist yet. Build the page from `pageDocument({ title })` with no ticket, and let the server fill it per process:

```ts
page: () => fillPage(readFileSync(INDEX, 'utf8'), { ticket: TICKET, build: BUILD })
```

`fillPage` replaces each island where the built page has one and adds it before `</body>` where it has none, with the same escaping `pageDocument` uses. There is no placeholder for the two sides to agree on.

Options: `title`, `ticket` (omit for a page that never writes), `build`, `origins` (who may frame the page; `doors()` fills it in, *1.1.1*), `entry` (default `/src/main.tsx`), `lang`, `background` (the two colours, when the module's palette is not the scaffold's; anything that is not plainly a colour is ignored), `head` (extra markup, trusted).

## The ticket (`serve/ticket.ts`)

One header name for every module, `x-module-ticket` (`TICKET_HEADER`). Eight modules used `x-<name>-ticket`; a module moving onto `doors()` and `ask()` moves to the shared name on both sides at once, which is safe because the page and the server are one process's two halves.

`sameTicket` hashes both sides and compares in constant time. No module did; every copy was `!==`.

`refuseTicket(carried, minted, sentence?)` is the refusal: 403, `{ ok: false, error, refused: 'ticket' }`. The mark is what lets the page's `ask()` tell *this page is older than its server* from any other refusal — a 403 a module sends for its own reasons stays an ordinary refusal.

## The body reader (`serve/body.ts`)

The fourteen copies agreed on the bound (a megabyte; paper 6 MB, notifications 256 kB, terminal 64 KiB) and disagreed on the rest. What this does, and where it differs:

- Reads a body for POST, PUT, PATCH and DELETE. Most copies read POST only; slides read all four. A module that never looks at a DELETE's body is unaffected.
- Not JSON, or JSON that is not an object (an array, a string): `null`, as in every copy. The door words the refusal itself, which matters for `/mcp`, whose refusals are JSON-RPC.
- Too large: **413** `{ ok: false, error }` from `doors()`, and `answer` is never called. Every copy but terminal's returned `null` here, so an oversized write was called "not a request". Nothing past the bound is kept, and the rest of the request is discarded unread rather than the socket being destroyed, so the refusal can actually be delivered.
- The bound is `maxBodyBytes` on `doors()`.
- A body has to say it is JSON (*1.1.1*): one that arrives with any other `content-type`, or with none, is refused with **415** `{ ok: false, error }` (`BODY_NOT_JSON`) and `answer` is never called. `application/json` with parameters (`; charset=utf-8`) is JSON. A request with no body — a DELETE, a POST that only names something in its address — needs no content type. `ask()` and `listTools()` have always sent `application/json`; a hand-written `fetch` or `curl` has to as well (`curl --json '{…}'`, or `-H 'content-type: application/json'`). `saysJson(type)` is the test, for a module that reads a body itself.

## The doors (`serve/doors.ts`)

`doors({ manifest, answer, stream?, build?, page, pages?, ancestors?, openHealth?, ours?, maxBodyBytes?, beatMs? })` is a Vite plugin (serve only). It goes after `serves()` and does not touch it. `doorsHandler(options, transform?)` is the same thing as a plain `(request, response, next)` handler for a module with its own server, and for tests.

- **The manifest** at `WELL_KNOWN`, and nowhere else. With `build`, the manifest served carries it.
- **The page** at `/app`, `/app/` and `/` (plus `pages`), through `transformIndexHtml`, with `cache-control: no-store` (the ticket is per process; a cached page has every write refused) and `content-security-policy: frame-ancestors …` from `frameAncestors()`. Eight modules sent no `cache-control`; they gain it.
- **`answer(method, path, query, body, ticket)`** for `/healthz`, `/mcp` and `/api/*` (or whatever `ours` says). Sync or a promise. `null` hands the request on to Vite. A `Reply` is `{ status, body, headers?, raw? }`: `body` is sent as pretty-printed JSON, `null` sends none, and `raw: { bytes, type }` sends bytes or text as they are (a PDF, `text/plain`).
- **`stream(method, path, query, emit, ticket)`**, asked first: `{ reply }` refuses with JSON, `{ close }` opens a server-sent-event stream (`: open`, events emitted while it was deciding, then each event; a `: beat` comment every 25 s; `close()` when the reader goes away), `null` is not a stream door. `emit(data, name?)` — a name makes it a named event.
- With `build`: the health check's answer gains `build`, and every answer carries `x-module-build`.

- **Nothing the doors send is cached** (*0.36.0*). Every answer — JSON, no body, `raw`, the manifest — carries `cache-control: no-store`, as the page and the streams always did: an answer is this process's, now, and a cached one is an agent's comment that never appears. A reply that names its own `cache-control` in `headers` keeps it.
- **A stream's socket** (*0.36.0*) is told `setNoDelay(true)` when the stream opens, so an event leaves when it is emitted, and `close()` is called once whether the reader's going is reported as `close`, as `error`, or as both.

Everything that is not theirs goes to `next()` with the request unread, which Vite needs.

### What a door requires of a request (*1.1.1*)

A door answers a request that came from the module's own page, or from a program on this computer, and no other. It is decided before anything is read or routed, for every path that is the doors' own (the manifest, the page, and whatever `ours` says), from two headers a browser writes and a page cannot: `Origin`, and `Sec-Fetch-Site` where there is no `Origin`. `asker(headers)` reads them and `admits(who, document?)` decides:

| the request | read as | a door | the page (`/app`, `pages`) |
|---|---|---|---|
| an `Origin` that is the address the request was sent to (its `Host`) | `page` | answers | answers |
| no `Origin`, `Sec-Fetch-Site: same-origin` (the page's own GET, an `EventSource`, an image) | `page` | answers | answers |
| no `Origin`, no `Sec-Fetch-Site` (`curl`, a host's server, an agent's MCP client, node, bun) | `program` | answers | answers |
| no `Origin`, `Sec-Fetch-Site: none` (an address typed, or opened from another program) | `person` | answers | answers |
| no `Origin`, `Sec-Fetch-Mode: navigate` from another origin (a host framing the page, a link) | `navigation` | 403 | answers |
| any other `Origin`, `Origin: null`, or `Sec-Fetch-Site: same-site` / `cross-site` without a navigation | `elsewhere` | 403 | 403 |

The refusal is `403 { ok: false, error }` (`ELSEWHERE_REFUSAL`), and `answer` and `stream` are never asked. Three things follow from the table:

- **`same-site` is not `same-origin`.** Every port of `127.0.0.1` is one site, so a page served from another port of this computer is `elsewhere`, like a page from anywhere else.
- **The page is a document, and only the page is.** A host frames `/app` from another origin, so a navigation to it is answered, and who may frame it stays `frame-ancestors`' to say. A door is not something to frame or link to from another origin.
- **A module's page on an opaque origin is `elsewhere` to its own server**: its requests carry `Origin: null`. `openHealth` is the one door for it — a GET of `/healthz` is answered wherever it came from — and such a module asks nothing else of its own server from the page.

Nothing here replaces the ticket: a program on this computer is still answered, and a write still needs the ticket the page was given. What the doors leave to Vite — source files, assets — is not asked at all; `serves()` turns the dev server's own cross-origin sharing off (`server.cors: false`) unless the module's config sets `server.cors` itself, which a module framed on an opaque origin has to, for its scripts.

### The same doors for a server that is not node's (*0.36.0*)

`doorsFetch(options, transform?)` takes the same options and returns `(request: Request) => Promise<Response | null>`: every door above, with `null` where the other form calls `next()`. It is the whole `fetch` of a `Bun.serve` module —

```ts
const through = doorsFetch({ manifest: MANIFEST, answer, stream, build: BUILD, page: () => fillPage(built(), { ticket: TICKET, build: BUILD }) })
Bun.serve({ hostname: '127.0.0.1', port, idleTimeout: 0, fetch: async (request) => (await through(request)) ?? asset(request) ?? notFound() })
```

— and in a test it is one request through the real doors, header names included, with no fake request or response to build: `await through(new Request('http://x/api/write', { method: 'POST', body, headers }))`, where `headers` has `content-type: application/json` beside the ticket. A body is counted as it arrives and refused with the same 413; a stream is a `ReadableStream` closed when the request is aborted or the reader cancels.

### What `doors()` does not have: a startup hook

Asked for, and left out. Of the fourteen modules on `doors()`, eleven run nothing at server start beside it, two write one line to the log, and one (tests) installs signal handlers that need nothing from the server. The module that does need the HTTP server at start — terminal, for its WebSocket — is not on `doors()` and needs `server.httpServer`, which is Vite's to give: a second small plugin beside `doors()` is the simpler thing.

## Asking your own server (`client/ask.ts`)

`ask(path, { method?, query?, body?, ticket?, keepalive?, signal? })` never throws and never returns a `Response`. It resolves to `{ ok: true, status, body }` or `{ ok: false, kind, status, error, body }`, where `kind` is exactly one of:

| kind | when | `error` |
|---|---|---|
| `down` | `fetch` threw: nothing answered | `This app’s own server is not answering.` |
| `stale` | a 403 marked `refused: 'ticket'` | `This page is older than its server.` (`PAGE_OLD`: the fact, whether or not anything reloads) |
| `refused` | any other non-2xx, a 2xx whose body says `ok: false`, or a 2xx with a body that is not JSON | the server's own `error` sentence (or JSON-RPC's `error.message`), else `This app’s own server answered <status>.`; for a 2xx that is not JSON, `NOT_A_REPLY` |
| `cancelled` | the caller's `signal` aborted | `That was cancelled.` — nothing was learned about the server, and the standing does not move |

So no module is silent and none shows a raw "Failed to fetch". A refusal keeps its `body`, so a conflict's payload is still readable. `answered(asked)` returns the body or throws `AskFailed` (with `kind`, `status`, `body`) for code written around `try`/`catch`.

Every outcome also updates one fact per page, `serverStanding()`: `up`, `down`, or `stale`. `stale` does not heal — the ticket in the document will never be right again. It is also set, without failing the request, when an answer's `x-module-build` is not the stamp of the build printed into the page: the server answering is another process, so a read from it is a true read and every write from this page would be refused. `useServerStanding()` is that fact as React state.

The options added in *0.36.0*, each off unless named, so a call written for 0.35.0 sends what it sent:

- **`query`** takes a list for a key that repeats: `{ doc: ['a.tex', 'b.tex'] }` is `doc=a.tex&doc=b.tex`. `null` and `undefined` are left out of a list as they are of the record.
- **`ticket: true`** carries the ticket on a GET, for a door that fences its reads (a quiz whose answers are withheld). The default is unchanged: every method but GET and HEAD.
- **`keepalive: true`** asks the browser to finish the request after the page has gone — the save sent from `pagehide`. A browser refuses a keepalive body past 64 KiB outright, so past `KEEPALIVE_BYTES` (48 000) the request is sent without it rather than not at all.

**The sentence is `error`.** A refusal's sentence is read from the body's `error` (a string, or JSON-RPC's `error.message`), and thirteen of fourteen modules spell it that way through the same one-line `bad(why, status)`. A door that spells it `why` or `message` gets "…answered 400." and a mapping function in its page; spell it `error` and neither side maps anything.

**When "no" is an answer: `replied(asked)`.** Some doors answer no in a shape of their own — `{ ok: false, nowhere: true }` at 200, a 409 with what is there now — and to `ask` each is a refusal whose `body` the page then digs out. `replied` is that digging, once: the body when the server said yes; the body with `ok: false` and the sentence as `error` when it said no; and `AskFailed` thrown for the three things that are not the server's answer at all — nothing answered, a stale page, and a reply that is not a JSON object (a 2xx carrying HTML, which `ask` alone resolves as `ok` with `body: null`).

```ts
const body = replied(await ask<{ ok: boolean; held?: Held; nowhere?: boolean; error?: string }>('/api/checklist', { query: { id } }))
```

**A caller that gave up.** An aborted `ask` resolves as a refusal with `status: null`; the server's standing is not touched. It is the caller's own doing, so the caller checks its own `signal.aborted` before reading the result.

**A blip is not an outage** (2.183.0). A read whose `fetch` threw is asked again, quietly, after 250 ms and 1 s (`QUIET_RETRY_MS`); a write is not, because it may have landed. That `ask` still answers `down` to its caller when the retries fail too, but the page's standing turns `down` only when nothing has answered for `DOWN_AFTER_MS` (10 s); any answer before then, a refusal included, ends it. While `down`, `/healthz` is asked again with a backoff (1 s, doubling to 15 s) while the page is visible, so a cover that said `down` goes away by itself when the server is back. A page keeps what it showed through a blip: draw the cover from the standing (`useServerStanding`, `coverFor`), never from one failed `ask`.

**Is the server there?** `probeServer(path = '/healthz')` asks and returns the standing. It is for the page that asks nothing on a timer, which otherwise learns its server has gone only on the next press: call it from a cover's Try again before reading again, let a stream do it (`probe`, below), or — for a page with no stream and nothing else to ask; a page that `subscribe`s ([events](events.md)) does not need it — `watchServer({ path?, every? })` from the entry, which probes every 15 s while the page is visible and once each time it is shown again, and returns the function that stops it. `useServerStanding` could not do this by itself: it reports what the last `ask` learned and asks nothing.

`follow(path, onEvent, { query?, events?, probe?, onAttachment? })` is the server-sent-event side: JSON events, `connecting` / `attached` / `detached` said out loud, and a reconnect with a growing pause when `EventSource` has given up for good (which is what a server that is still starting looks like).

- **`events: ['line', 'ended']`** (*0.36.0*) hears those named events too, each handed to `onEvent(event, name)`. Without it only unnamed events are heard, which is `EventSource`'s own rule: a named event reaches only a listener for its name.
- **`probe: true`** (*0.36.0*) calls `probeServer()` each time the stream drops (a string is the door to ask). An `EventSource` cannot tell a refused stream — a ticket in the address that a restarted server no longer honours — from a server that has stopped: both are an error with nothing attached. The probe can: the standing turns `down`, or `stale` (the answer's `x-module-build` is another process's), and the covers and the stale reload follow from that. Off by default, because it is a request a page pinned to 0.35.0 does not expect.

### A stale page reloads itself, once

`reloadWhenStale()` watches the standing and, 900 ms after it turns `stale` (long enough to read the sentence), calls `reloadStalePage()`. `useHost` arranges this by default (`reloadWhenStale: false` turns it off) and `Cover` does for `state="stale"`. A reload gets a fresh document, and with it the new ticket and build.

The loop guard: `reloadStalePage` records the time in `sessionStorage`, or in `history.state` where there is no storage (an opaque origin), and does nothing if it reloaded within the last ten seconds. A fresh page is never stale against the process that served it, so the guard is for a fault — a cached document, a proxy rewriting headers — not for the ordinary path.

What a reload costs is whatever the page held unsaved — unless the page holds it (next section). A write that was refused for the ticket could not have succeeded from that page in any case.

`PAGE_STALE` ends "reloading…", and is what a stale `ask` carries as its `error` whatever the page then does. A page that turned the reload off says `PAGE_OLD` — "This page is older than its server." — in its place.

## Keeping unsaved work across a reload (`client/held.ts`, *0.36.0*)

**No reload can be caught in time, so what must survive is written as it changes.** Three things reload a module's page: the plumbing (a stale page), the person, and — measured, under Vite dev — **Vite's own client, which reloads the page the moment its dev server answers again, usually before the plumbing's stale path has run. `reloadWhenStale: false` does not stop it and nothing in a page can.** A "flush before reload" hook would therefore cover one of the three, some of the time; none was added. `beforeunload` and `pagehide` are too late for a write that has to be awaited.

`held(name, read?)` is the one way to do it, which four modules had each written out as `store/held.ts`:

```ts
const drafts = held('kehikot.notes.drafts')              // once, at module scope; holds `Draft`s
const here = drafts.at(projectPath)                      // the scope: what a host changes under a page without reloading it
here.keep(`reply:${note.id}`, { base: '', text, aim })   // on every keystroke
here.read(`reply:${note.id}`)                            // as the box mounts: the words, or null
here.keep(`reply:${note.id}`, null)                      // saved, emptied, or cancelled
```

- **Written as you type**, synchronously, to `sessionStorage`: it lives as long as the tab, so a reload of the frame or of the whole host keeps it and closing the tab ends it. Nothing is sent anywhere.
- **Every access is in a `try`.** A page with no storage (an opaque origin; a manifest without `storage`) behaves as if nothing had ever been held, and nothing throws.
- **Keyed twice, so a draft cannot land on another target.** `at(scope)` is the open project (`null` is the scope of "none"); the target is a string naming exactly what the words were aimed at (`reply:<note>`, `step:<slug>|<position>`). `read` gives back only what was kept under that scope and that target.
- **A draft nobody changed is not a draft.** The default reader, `heldDraft`, drops empty words and words that are still `base` — on the way in as well, so `keep` with an unchanged draft forgets it. `base` is what was there when the typing started: it is how a box tells "the person changed this" from "this is what was loaded", and "the store still holds what I started from" from "somebody has written since" (compare `base` with what is loaded now, and say so rather than overwrite).
- **Any shape**, with a reader of the module's own: `held<string[]>('kehikot.explorer.open', (stored) => …)` for which folders are open, a scroll position, which session's transcript was open. The reader returns `null` for anything it does not recognise, and a `null` is never stored.
- **`at(scope)` is the same object for the same scope**, so it can be an effect dependency or a context value without a memo.

**Is anything typed and not sent?** `drafts.any()` — under any scope — or `here.any()`. That is the plumbing's whole answer to "unsent input": it does not watch a page's boxes, and a page that holds what is typed does not need it to. The modules that turned `reloadWhenStale` off to protect a half-typed box, and scan the document for non-empty inputs to decide whether to draw a cover, can hold the words instead, leave the reload on, and find the words in the box afterwards.

**Say it to the host too** (*2.196.0*). Before a host loads a page again by itself, for an update of the module, it asks whether that loses anything (`kehikot.unsaved`). Answer with `onUnsaved`, in the events of `connect`, `hostStore` or `useHost`: `() => false` for a page that takes no input or holds all of it as above, otherwise whether a box it does not hold has words in it. An open dialog is answered for you. Without `onUnsaved` the page answers nothing, and an update of a page the person has used waits until they leave its kehikko.

## The host hook (`client/host.ts`)

`useHost<Kept>(id, events?, options?)`. Built on `connect` with three orderings that are easy to get wrong (connection stored before it listens; handlers read through a ref; the discarded mount's answer ignored) and nothing else in common, so `useKehikot` can be retired without touching it.

It returns `where` (`listening` → `unhosted` after `GREETING_GRACE_MS`, or `hosted`), the whole `context`, and flattened: `project`, `projectPath`, `projectId` (*2.1.0*; `null` from an older host — key machine-level state by it, see [project-data.md](project-data.md#machine-level-state-is-keyed-by-the-id-project-level-state-needs-no-key)), `epic` (each `null` for an empty string too, and from 0.36.0 for one that is only spaces), `passage`, `containers`, `parts`, `selection`, `chosen` (the filter choice), `kehikko` (*0.36.0*; `{ id, name, key? }`, and `key` (*1.1.0*) is the one to store: `id` is the host's row number and changes when a project is added again, see [ids.md](ids.md#which-ids-are-stable-and-which-are-only-good-for-now)), `theme`; then `kept` and `remember(next)`; `point(passage)`; a stable `request`; `resize`, `filters`, `clearable`, `refreshable`, `connection`, and `read()` (*0.36.0*).

- **A field that still says the same thing is the same object** (*0.36.0*). Every context is parsed afresh off the wire, so in 0.35.0 `passage`, `chosen`, `parts`, `containers`, `selection` were new objects each time the host spoke, and a module that wanted one as an effect dependency wrapped the hook to hold it steady (`useSettled`, `useSame`, a `JSON.stringify` key). Now each keeps its identity for as long as it is deeply equal to what it was, and `[host.passage]` is a dependency that runs when the passage changed. `context` itself is still new every time.
- **`read()` is the standing ahead of the render**, for a handler. The mailbox replays a greeting and the events behind it synchronously, before React has drawn the greeting, so an `onEvent` that reads the hook's value finds `projectPath` still `null` — and kept a ref of its own, re-derived from the raw context. `host.read().projectPath` is that ref.

- **Theme.** Every context puts `dark`/`light` on `<html>` (both spelled, so a host asking for light over a machine set to dark gets it) and remembers it for the next load's first paint. `theme` before the greeting is what the document already decided. No module toggles classes by hand.
- **Kept state.** `options.kept` is a codec, `{ read(state): Kept | null, write(kept): string }`; the default is JSON. `read` returning `null` for anything unrecognised is the point: an older version's string gives first-run behaviour. The kept value is set before the context on the greeting, so the first hosted render already has it. `remember` holds the value and sends `state.set`, fire and forget, stamped with the kehikko it is for; `remember(next, after)` waits `after` ms for more, and a write still waiting is sent when the context names another kehikko or the page stops. 2.51.0: the host keeps it per container and says it as `context.kept`, which the store takes on the greeting and on a move to another kehikko.
- **One field of the kept view: `useKept(host, key, initial, valid?)`** (2.51.0), as `useState`. The kept value is a JSON object with one key per field; a set keeps the other keys and is sent after `KEEP_AFTER_MS`. Use it for what the header's switches and toggles choose — view, sort, show, angle — and for a selected item that is a way of looking rather than a subject. Each container keeps its own, and it is back after a restart. Nothing goes to browser storage.
- **Events.** `onGoto`, `onEvent`, `onHello`, `onContext`, and `onClear` / `onRefresh` — all of which arrive. From 1.1.0 also `onPress`, with `header(items)` beside `filters`: see [the header](header.md).
- **Stale pages** reload, as above.

### The same thing outside React: `hostStore` (*0.36.0*)

`hostStore(id, events?, options?)` from `/client` is everything above with no component: `get()` (the standing — the same object until something changes, so it is a `useSyncExternalStore` snapshot), `subscribe(heard)`, `start()`, `stop()`, and the same `remember`, `point`, `request`, `resize`, `filters`, `clearable`, `refreshable`, `connection`. It takes the same options (`grace`, `kept`, `applyTheme`, `reloadWhenStale`, and `connect`'s). `useHost` is a thin binding over it and adds nothing of its own, so the two cannot drift. Handlers are called after the standing has changed.

```ts
const host = hostStore(ID, { onGoto, onRefresh: () => void refresh() }, { gotoBackstop: 900 })
host.subscribe(() => moved(host.get()))     // where, projectPath, epic, parts, chosen, … already flattened and steady
host.start()
```

What stays in a module: anything it derives (`pickedParts` headings, a JSON string of containers for an effect dependency), its own reading state machines (`sight` in references, diff, tests, paper), and anything it asks the host (`live.get`, `tracker.get`, `epics.list`) — those go through `request`.

## The not-ready screen (`client/cover.ts`)

`<Cover state name? onRetry? detail? strip?>`: the kehikko mark, one sentence, optionally a second smaller line, and for `down` and `refused` a Try again button. With `strip` it is one line instead — the sentence and the button, no mark — along the bottom edge of something that stays on screen. `coverFor(host, { project?, epic? })` says which state a host's standing calls for, or `null`.

| state | sentence |
|---|---|
| `waiting` | Waiting for Kehikot… |
| `unhosted` | Nothing is framing this page — open *Name* in Kehikot. |
| `no-project` | No project is open — open one in Kehikot. |
| `no-epic` | No epic is open — open one in Kehikot. |
| `loading` | Loading… |
| `down` | *Name*’s own server is not answering. + **Try again** (`Slides’ own server…` for a name ending in s) |
| `stale` | This page is older than its server — reloading… (and, when the reload could not start, `This page is older than its server.`) |
| `refused` | *Name* was told no. — a module's own finding; give the other side's sentence as `detail` |
| `empty` | Nothing here yet. — a module's own finding; usually worded by the module as the child |

They are `COVER_WORDS[state](name)`; a module with a better sentence for a state passes it as the child. `coverFor` checks `listening` first, which is the fix for the five modules that drew "no project" (or the unhosted screen) for the first second of every load.

What `needs` can say, and the server's standing (*0.36.0*):

| `needs` | covers, in order |
|---|---|
| *(omitted)*, `{ project: true }` | waiting, unhosted, no-project |
| `{ epic: true }`, `{ project: true, epic: true }` | waiting, unhosted, no-project, no-epic |
| `{ project: false, epic: true }` | waiting, unhosted, no-epic — a module that needs an epic and reads no project folder |
| `{ host: true }` | waiting, unhosted — a module that needs a host and nothing of it (it reads the selection) |
| `{}` | waiting — a page that works with nothing framing it, and should not be covered by "unhosted" |

Pass the server's standing with the host's and the answer is the whole ladder every module wrote around it — `stale` before everything, `down` after whatever the host lacks:

```ts
const server = useServerStanding()
const cover = coverFor({ where, projectPath, server }) ?? (!list ? 'loading' : null)
```

`refused` and `empty` are not read off any standing, so `coverFor` never answers them: a module that asked something and was told no, or read everything and found nothing, passes the state itself. One thing asked for and not added. **A shared look for a refused write**: the five modules that draw one agree on the shape (the server's sentence in a bordered line) and on nothing else (five colour tokens, three placements), and a component here would need its own stylesheet and theme fallbacks to save one `className` at each site.

The look matches the host's `ModuleCover`: the same mark, muted, centred, one sentence; 14px with a 40px mark in an ordinary container, scaling down to 12px and 28px in one 220 wide. The mark is drawn finished and breathes only in the states where something is on its way (`waiting`, `loading`, `stale`); it does not draw itself in, because the host's cover has just done that and a container should not animate twice on the way to its content.

**Styling: one injected stylesheet, not inline styles and not Tailwind classes.** Inline styles cannot say three things this needs: a different fallback colour under `.dark`, the breathing keyframes with `prefers-reduced-motion`, and dropping the mark in a frame too short for it (`max-height: 150px`; a module's frame is its viewport). Tailwind classes would need every module's build told to scan this package. So `Cover` adds one `<style id="kehikot-cover-style">` to the document the first time it is drawn (in an insertion effect, so the first frame is styled): about 1.5 kB of unlayered rules under one class, which need no configuration. Colours are the module's own tokens where it has them — `var(--muted-foreground, …)`, `--foreground`, `--border` — with themed fallbacks.

It fills a parent that has a height or is a flex column, and is as tall as its content otherwise, so a module that reports its content height to the host does not feed the cover's height back into itself.

## Build identity (`build.ts`, `serve/build.ts`, `client/build.ts`)

A module's server establishes, once per process, what it is built from:

```ts
{ version: '1.0.0',                        // the module's own version
  commit: '44c15cb9…' | null,              // the checkout's commit at start; null when not a git checkout
  started: '2026-10-09T15:14:31.032Z',     // when this process started: its identity
  protocol: '0.35.0' }                     // PACKAGE_VERSION of this package, as the module has it installed
```

It answers one question — *is this the same server process, and the same code, as before?* — and it is said in four places:

| where | how | who reads it |
|---|---|---|
| the manifest | optional `build` | a host, when it discovers the module |
| `/healthz` | `build` added to the answer by `doors()` | a host, any time: the server *now* |
| the page | `<script id="build" type="application/json">` beside the ticket | the page itself (`pageBuild()`) |
| `kehikot.ready` | optional `build`, repeated by `connect` from the page | a host: the build *this page* was served by |

plus `x-module-build: <buildStamp>` on every answer from the doors, which is what the page's `ask()` compares.

`compareBuilds(before, now)` is `same` (one process), `restarted` (another process, same version, commit and protocol package), `changed` (another process, other code) or `unknown` (a side did not say). `buildIsStale(page, server)` is true for `restarted` and `changed`. `sameProcess`, `sameCode`, `buildStamp`, `describeBuild` and `readBuild` (never throws) are the parts.

`commit` is read with `git rev-parse HEAD` when the process starts. Under Vite dev the code served can move on without a restart; the identity says what the process started from, which is the thing a host compares with the checkout.

**Compatibility.** Both new fields are optional and `.catch(undefined)`: a malformed `build` reads as absent and never fails a manifest or a handshake. `manifestSchema` and `readySchema` are plain `z.object`s, not strict, so a host on an older copy of this package strips the unknown key and behaves exactly as before. `PROTOCOL` is unchanged.

### The start token (2.60.0)

A host that starts a module hands it a fresh token per start in `KEHIKOT_START_TOKEN`
(`START_TOKEN_ENV`). `establishBuild` reads it into `build.start`, and the module's server says it
back: in the manifest's `build`, on `/healthz`, and in `x-kehikot-start` (`START_HEADER`) on every
answer of the doors and of `run`. A module does nothing for it beyond calling `establishBuild` once,
as before.

It answers one question a port cannot: *is the program answering here the process I started?* A port
is a number anything can bind — another module that drifted, a dev server somebody ran, a copy of the
module left from an earlier start. `startVerdict(expected, said)` says `same`, `other` (route nothing
to it as this module) or `unsaid` (the host did not start it, or the module is built before 2.60.0:
fall back to the manifest's `id`).

The token is an identity, not a credential: it is readable by any program on the machine that asks
the manifest, it grants nothing, and no door checks a request against it.

### For the host (not built here)

- **Is this page older than its server?** `buildIsStale(ready.build, health.build)`, where `ready.build` came with the page's `kehikot.ready` and `health.build` is `GET <origin>/healthz` now. That is the page-side seam, `isStale()` in the host's `src/host/standing.ts`.
- **Is the server older than its checkout?** Compare `health.build.commit` (or `manifest.build.commit`) with the checkout's `HEAD` for the registered directory, and `health.build.version` with the version the checkout declares. That is the server-side seam, `Staleness.staleness(id)` in the host's `server/stale.ts`.
- **Which protocol package is a module built with?** `build.protocol`, to show beside each module.
- **Did a restart happen?** `compareBuilds(lastSeen, health.build) !== 'same'`.
- **Exact first paint.** Append `theme=dark|light` (`THEME_PARAM`) to a module's entry address when framing it — see "What the host must send for an exact first paint".
- A page that uses `useHost` or `Cover` reloads itself when it notices; a host need not reload the frame for that.

## When a door’s tools change (2.62.0)

An agent lists a door's tools once, when its conversation starts. When a module is updated its tools
may change, and the agent would keep calling the old list. MCP's answer is
`notifications/tools/list_changed`, which a server sends on its listening stream (Streamable HTTP: a
`GET` of the door with `accept: text/event-stream`). The doors serve that stream for every module with
an HTTP MCP door in its manifest — nothing to write (`serve/tools-changed.ts`):

- `initialize`'s answer gets `capabilities.tools.listChanged: true`, which is what an agent reads to listen.
- The stream opens with an event id and no data (`retry: 1000`), so an agent that loses it — the process
  restarting for an update — reconnects saying the last id it had (`last-event-id`).
- Each id starts with a mark of the tool list it was sent under (`toolsMark`, from the door's own
  `tools/list`). A process whose tools have another mark tells a reconnecting agent at once.
- A module whose tools change while it runs calls `toolsChanged()`; every open stream whose mark moved
  is told, once.
- At most `MAX_TOOL_STREAMS` open; past that, and for a door that lists no tools, a `GET` is answered
  405 as before — "this server sends nothing on its own".

Best effort: an agent that stopped reconnecting before the new process was up keeps its old list until
its conversation restarts, which the session's notes say (`CHANGED_TOOLS_LINE`).

### The host’s watch (2.186.0)

A host may serve agents' listening streams itself, so a module process holds no socket per agent: it asks the door's
`tools/list` for each agent's query once, keeps the mark, and asks again when the module process is started anew. What
it cannot see that way is a running module calling `toolsChanged()`. For that it holds one watch per module process: a
listening `GET` of the MCP door with `x-kehikot-tools-watch: 1` (`TOOLS_WATCH_HEADER`) and the launch secret, as every
MCP call carries.

- The watch opens with `retry: 1000` and a comment, and asks the module for nothing.
- Every `toolsChanged()` call is told to it as `event: tools-changed` (`TOOLS_WATCH_EVENT`) with `{}` as data, whether
  or not any mark moved: which queries moved is for the host to ask.
- At most `MAX_TOOLS_WATCHES` (8) open; past that the `GET` is answered 405.
- Nothing changes for a module: `toolsChanged()` is called as before.

## Testing a module on the plumbing

A test that sends a body through `doorsHandler` or `doorsFetch` says `content-type: application/json` on it, as `ask()` does; one that sends none of a browser's headers is read as a program and answered. A test that greets a page gives the greeting any origin it likes while the document carries no `origins` island (a test document does not); to test the refusal, pass `connect(id, events, { origins })` or add the island.

Three things are page-wide and outlive a test case, so a suite resets them between cases: `mailbox.forget?.()` (the backlog — a greeting posted in one case is otherwise replayed into the next; a page must never call it, see [client.md](client.md)), `resetServerStanding()` (`stale` does not heal), and `sessionStorage.clear()` for a module that uses `held`. One request through the real doors is `doorsFetch` (above).

## What the breaking release after 0.37 changed

Each of these was listed here as a gap that could only be closed by changing what a 0.35.0 call
does. [MIGRATING.md](../MIGRATING.md) has the before and after for every one.

- **An aborted `ask` is `cancelled`**, a kind of its own: not a refusal, and not a server that stopped. `AskFailure` is `'down' | 'stale' | 'refused' | 'cancelled'`.
- **A 2xx that is not JSON is a refusal** (`NOT_A_REPLY`, `status` kept). A 2xx with no body at all is still `ok: true, body: null`.
- **A stale `ask` says `PAGE_OLD`** — the fact, and no promise. "reloading…" (`PAGE_STALE`) is said by the stale `Cover`, which is the thing reloading, and only while it is: a cover whose reload could not start says `PAGE_OLD` too.
- **`CoverState` has `refused` and `empty`**, a module's own findings (`coverFor` never answers them); the button is drawn for `refused` as well as `down`.
- **`Cover` takes `strip`**: one line — the sentence and the button — along the bottom of something that stays on screen. Terminal drew this by hand from `COVER_WORDS` and `TRY_AGAIN`.
- **`useHost` / `hostStore` take `same`**: a page's own rule for when a field is the one it was, per field (`{ passage: (was, now) => … }`), in place of deep equality. Paper kept the passage in state of its own for this.
- **`watchServer()`** (`/client`): `probeServer` on a clock while the page is visible, for a page that asks its server nothing else. References and atlas listened for Vite's `vite:ws:disconnect`, which exists only in development.
- **`doors({ ancestors })`**: origins that may frame the page besides the environment's. **`doors({ openHealth: true })`**: `/healthz` readable from any origin, for a module framed on an opaque one (atlas wrote the two headers by hand). **A reply header with an empty value** takes a default off the answer: `'cache-control': ''` sends none (paper sent `private` to say the same thing).
- **`useKehikot` is gone.**
- **The parts declaration is a refusal**: see [manifest.md](manifest.md).

Not changed, and why: **`follow` still probes nothing by default.** Turning `probe` on would make
every test that follows a fake stream ask `/healthz` through a `fetch` it did not fake, and read
`down`; it stays an option the three modules that follow a stream can name.

## What the plugin and the hook do not cover

- **A ticket carried in the request body** (paper, terminal) or a ticket element under another id (`kehikot-paper-ticket`, `terminal-ticket`, `orchestrator-ticket`): those modules move to the header and the shared id when they move onto `ask()`.
- **A WebSocket** (terminal) needs `server.httpServer`; it stays a plugin of its own beside `doors()`.
- **An extra frame ancestor** (references adds one origin): `doors({ ancestors: [origin] })`.
- **A module that is not this shape at all** (atlas: Vite root `page/`, root element `#atlas`, its own wire client, a Bun production server). `doorsHandler` and `pageDocument` are usable from its `server.ts`; nothing here was tried against it.
