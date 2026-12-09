/**
 * The React half of the client: `useHost` (the host as one value), `Cover` (the one not-ready
 * screen) and `useFocus` (the parts focus). Optional — a second subpath the plain client never
 * imports, and a module may hand-roll all of it.
 * Design notes: docs/module-plumbing.md, and docs/client.md for the connection underneath.
 */
export { GREETING_GRACE_MS, type Where } from './host-store.js';
export { useFocus, type Focus } from './focus.js';
export { useHost, useKept, useDrawn, hostFields, JSON_KEPT, KEEP_AFTER_MS, type Host, type KeepsFor, type KeptCodec, type UseHostOptions } from './host.js';
export { type HostActions, type HostFields, type HostStanding, type KeepViewOptions, type ScrollBox, type Steadiness } from './host-store.js';
export { Cover, coverFor, useServerStanding, COVER_CSS, COVER_STYLE_ID, COVER_WORDS, TRY_AGAIN, type CoverProps, type CoverState, } from './cover.js';
export { AgentTile, useTileSize, TILE_CSS, TILE_STYLE_ID, type AgentTileProps } from './tile.js';
export { TILE_MARKS } from './marks.js';
export { ReportErrors, PAGE_FAILED, type ReportErrorsProps } from './boundary.js';
export { useNews } from './news.js';
