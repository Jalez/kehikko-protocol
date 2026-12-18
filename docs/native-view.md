# Native views

A native view is a web page drawn by the app itself, shown in part of a module's own frame (2.205.0, capability
`view:native`, `src/native-view.ts`). It is for a module whose job is showing web pages — Browser — where a picture
streamed from a page the module's server renders cannot be as smooth or as sharp as a browser's own.

On macOS the desktop app draws the page with Chromium off-screen and puts its frames on a layer under the window's
webview: the module leaves that part of its frame transparent, so the page shows through it. Everything drawn over
that part — the host's menus and dialogs, the module's own find bar — is HTML above the page, as with any page.

## Asking

```ts
const opened = nativeOpenResult.parse(await host.request('view.native.open', { url: 'https://example.com', rect }))
if (opened.outcome === 'opened') {
  // Drive the page: any DevTools protocol client, at this address, for this page only.
  attach(opened.devtools)
} else {
  // No native view here (opened.why says why): go on as without one.
}
```

- `rect` is where in the module's **own frame** the page goes, in the frame's CSS pixels from its top left. A module
  never says, or learns, where its frame is on the canvas: the host adds that.
- After a layout change in the module's own page, `view.native.place { surface, rect }` says the new place; `shown:
  false` hides the page while the module's own page covers all of it (a settings screen, say), `shown: true` brings it
  back.
- `view.native.close { surface }` closes it. The host closes a module's views itself when its frame goes, and a later
  `place` is then answered `no-such-surface`.

## What the host does

- **Keeps the page in place.** The host knows where the frame is and moves the page with it while the canvas scrolls.
- **Shows a still picture while a container moves, resizes or folds.** The page is on a layer that the window
  composites apart from the webview's own pictures, so while a container moves the two would be a frame apart: a
  sliver of nothing at the container's edge. Before each move, resize or fold the host takes a still picture of the
  page and draws it in the container's body, holds the page, and puts the page back once the container has settled.
  The page is live again a couple of frames later; the module is not told.
- **Answers `declined`** where there is no native view: Kehikot in a browser rather than the desktop app, a platform
  the app does not draw pages on, the app's runtime not downloaded yet, or more views open than the app allows.
  `why` says which in words a person reads. A module keeps its own way of showing pages for these.
- **Holds the method to the capability**, as every method: a module whose manifest does not declare `view:native` is
  not answered.

## The DevTools address

`devtools` is a WebSocket on this machine (`ws://127.0.0.1:<port>/…`) speaking the Chrome DevTools protocol for that
page and nothing else. A token in the address is the only key to it, and it stops working when the view closes. The
module's server attaches to it as it would to a browser it started itself, so whatever it does with a page —
navigate, read, type, click, take a picture for an agent — goes on working unchanged.

Input reaches the page the same way: the module's frame receives the person's pointer, wheel and keys over the
transparent part, as it would over a picture, and passes them on over DevTools.

## Compatibility

All three methods are said in the greeting's `answersMore` (2.118.0). An older host answers `unknown-method`, which
a module reads as `declined`.
