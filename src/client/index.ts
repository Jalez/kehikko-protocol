/**
 * The module half of the wire, for a page that would rather not write it again: the browser code,
 * kept apart from the front door. A convenience, never a requirement. Import it from the page's
 * ENTRY, store the connection FIRST, then call `listen()`.
 * Design notes: docs/client.md.
 */

export { mailbox, makeMailbox, KEEP, type MessageSource } from './mailbox.js'

/* When the page fails (2.59.0): every uncaught error, said to the host, and a way to say one yourself. */
export {
  pageErrors,
  makePageErrors,
  reportPageError,
  describeError,
  trimStack,
  PAGE_ERRORS_MAX,
  PAGE_ERRORS_GLOBAL,
  STACK_LINES,
  NO_MESSAGE,
  type PageError,
  type PageErrors,
  type ErrorTarget,
} from './errors.js'

export {
  connect,
  mayGreet,
  pageOrigins,
  HostRefused,
  ANSWER_WITHIN_MS,
  PERSON_ANSWERS_WITHIN_MS,
  GOTO_BACKSTOP_MS,
  PRESS_BACKSTOP_MS,
  NOBODY_TO_ASK,
  POINTER_SLOP_PX,
  ROWS_ADVICE_AFTER_MS,
  type AskOptions,
  type Connection,
  type ConnectOptions,
  type HostEvents,
  type HostFacts,
  type PointerEventLike,
  type PointerTarget,
  type PressAnswer,
  type Refusal,
  type FindAnswer,
  type FindAsk,
  type KeyEventLike,
  type KeyTarget,
} from './connect.js'

/* 2.117.0: a page shown in a window of its own, on a press, on every host. */
export { openPageWindow, type PageWindowHost } from './page-window.js'
export { PAGE_WINDOW_SAYS, pageWindowFits, pageWindowOffered, type PageWindowResult } from '../page-window.js'

/* 2.69.0: the client's own search of a page's visible text, the default answer to the host's find bar. */
export {
  pageFind,
  FIND_HIGHLIGHT,
  FIND_HIGHLIGHT_CURRENT,
  FIND_MARK_ATTRIBUTE,
  FIND_SKIP_ATTRIBUTE,
  FIND_STYLE_ID,
  FIND_RECOUNT_MS,
  FIND_MARK_MAX,
  FIND_CSS,
  type PageFind,
  type PageFindOptions,
  type HighlightApi,
} from './find.js'
export { findMatches, stepMatch, type FindCount, type FindOptions, type FindDirection } from '../find.js'

/* A page asking its own server: the ticket, one fetch helper, one stream helper, the theme. */
export {
  ask,
  answered,
  replied,
  probeServer,
  watchServer,
  ticket,
  AskFailed,
  onServerStanding,
  serverStanding,
  resetServerStanding,
  standingRules,
  QUIET_RETRY_MS,
  DOWN_AFTER_MS,
  HEAL_MS,
  HEAL_MOST_MS,
  reloadStalePage,
  reloadWhenStale,
  STALE_RELOAD_MS,
  PAGE_STALE,
  PAGE_OLD,
  NOT_A_REPLY,
  CANCELLED,
  WATCH_SERVER_MS,
  KEEPALIVE_BYTES,
  SERVER_DOWN,
  type AskFailure,
  type Asked,
  type AskOptions as AskServerOptions,
  type ServerStanding,
} from './ask.js'
export { follow, type Attachment, type FollowOptions } from './stream.js'
/* The stream `follow` reads with (2.152.0): `EventSource`'s rules over `fetch`, so it carries the ticket. */
export { StreamSource, type StreamMessage, type StreamSourceInit } from './source.js'
/* The page half of `events`/`publish` (2.32.0): a page never polls its own module. */
export { subscribe, type SubscribeOptions } from './subscribe.js'
export { rooted, type Query, type QueryValue } from './query.js'
export { applyTheme, applyBackground, pageBackground, pageTheme, systemTheme } from './theme.js'
/* What the host's revealed rows cover of a page that says `reveal: 'over'`, and how to keep the last line out from under them (2.42.0). */
export { keepInView, NOT_COVERED, type Covered } from '../reveal.js'
export { pageBuild } from './build.js'
/* A call the host is too old for (2.22.0): read it off a `HostRefused`, show the one line. */
export { hostTooOld, FIT_SAYS, type HostTooOld } from '../fit.js'

/* What a page holds across a reload of itself: written as it changes, read back by the next load. */
export { held, heldDraft, type Draft, type Held, type HeldAt, type HeldReader } from './held.js'

/* The host as a store, for a page whose state lives outside React. `useHost` is this, bound to a component. */
export {
  hostStore,
  hostFields,
  GREETING_GRACE_MS,
  JSON_KEPT,
  KEEP_AFTER_MS,
  type HostActions,
  type HostFields,
  type HostStanding,
  type HostStore,
  type HostStoreOptions,
  type KeptCodec,
  type KeepViewOptions,
  type ScrollBox,
  type SteadyField,
  type Steadiness,
  type Where,
} from './host-store.js'

/* 2.70.0. What every container gets by default: its view kept (`hostStore`'s `keepView`), and presses from nested frames. */
export {
  KEPT_VIEW_MARK,
  KEEP_SCROLL_ATTRIBUTE,
  KEEP_SCROLL_AFTER_MS,
  RESTORE_SCROLL_WITHIN_MS,
  unwrapKept,
  wrapKept,
  viewOf,
  headerValues,
  type KeptView,
} from './kept-view.js'
export {
  relayPointer,
  pointerShim,
  pointerShimScript,
  RELAY_POINTER,
  RELAYED_EVENTS,
  type PointerSink,
  type FrameLike,
  type RelayMessages,
  type RelayOptions,
} from './relay.js'
export { HOLD_COVER_MS, LOADING_COVER_AFTER_MS } from '../constants.js'
