import type { ActivityItem, AddressIntent, AddressOpenResult, CanvasContainer, CodeLocation, EpicPart, FilterChoice, FilterGroup, FooterItemInput, HeaderItemInput, LocationIntent, LocationSetResult, ModuleContext, Passage, SharedAddress, SharedLocation } from '../index.js';
import type { PageTheme } from '../page.js';
import type { FindCount } from '../find.js';
import { type ContextScope } from '../context.js';
import { type ModuleScope } from '../scope.js';
import { type AskOptions, type ConnectOptions, type Connection, type HostEvents } from './connect.js';
import type { PointerTarget } from './connect.js';
import { type Covered } from '../reveal.js';
/**
 * The host as one value outside React: everything `useHost` arranges — the grace before
 * "unhosted", the theme on `<html>`, the flattened context, the kept state, the stale reload — for
 * a page whose state lives in a store of its own. `useHost` is this, bound to a component.
 * See docs/module-plumbing.md.
 */
/** How long, in ms, a page stays `listening` before it will say nobody is there (`unhosted`). */
export declare const GREETING_GRACE_MS = 700;
/**
 * 2.51.0. How long, in ms, `useKept` waits after the last change before it sends `state.set`: a run
 * of presses through a switch is one write. A write still waiting when the person moves to another
 * kehikko, or the page stops, is sent at once, for the kehikko it was about.
 */
export declare const KEEP_AFTER_MS = 300;
/**
 * Whether anything is framing this page: `listening` (not heard yet, under a second), `unhosted`
 * (nobody is there, the standalone case) or `hosted`.
 */
export type Where = 'listening' | 'unhosted' | 'hosted';
/** How the string a host keeps for a module becomes a value, and back. */
export interface KeptCodec<Kept> {
    /** `null` for anything unrecognised: an older version's string should give first-run behaviour, not a guess. */
    read: (state: string | null) => Kept | null;
    write: (kept: Kept) => string;
}
/** The default: JSON, and `null` for anything that does not parse. */
export declare const JSON_KEPT: KeptCodec<unknown>;
export interface HostStoreOptions<Kept = unknown> extends ConnectOptions {
    /** Override `GREETING_GRACE_MS`, or pass `0` to never conclude "unhosted" from silence. */
    grace?: number;
    /** How the kept state is read and written. Default `JSON_KEPT`. Read at mount. */
    kept?: KeptCodec<Kept>;
    /** `false` leaves `<html>` alone. Default `true`: the host's theme is put on it, and (2.82.0) the container's background unless `appearance: false`. */
    applyTheme?: boolean;
    /**
     * `false` leaves a page that is older than its own server as it is. Default `true`: it reloads,
     * once, a moment after `ask()` notices (see `reloadWhenStale`).
     */
    reloadWhenStale?: boolean;
    /**
     * When a field of the context counts as the one it was, for a page whose rule is looser than
     * "says the same thing all the way down": a passage whose section ends somewhere else is still
     * the same passage. Per field; a field without a rule here is compared deeply. Read at mount.
     */
    same?: Steadiness;
    /**
     * 2.70.0. Keep this container's view with the host by itself: the page's main scroll position and
     * the value of each of its header's switches and toggles, given back on the next greeting (the
     * scroll is restored; a switch or toggle that is not on its kept value is pressed, through
     * `onPress`, as a person would). Kept in the same string as the page's own kept state, which it
     * never touches (`kept-view.ts`). On by default; `false` keeps nothing, and an object narrows it.
     * Written only to a host that answers `state.set` for this module (`declares.uses: ['state:keep']`).
     */
    keepView?: boolean | KeepViewOptions;
}
/** 2.70.0. What the scroll position is read from and written to. An element, or the document's scroller. */
export interface ScrollBox {
    scrollTop: number;
    readonly scrollHeight: number;
    readonly clientHeight: number;
}
/** 2.70.0. What of the view is kept, and where it is heard. */
export interface KeepViewOptions {
    /**
     * The main scroller: `true` (the default) is the element marked `data-kehikot-scroll`, else the
     * document's own scroller; a function names another. `false` keeps no scroll position.
     */
    scroll?: boolean | (() => ScrollBox | null);
    /** `false` keeps no header values. Default `true`. */
    header?: boolean;
    /** Header item ids whose value is not kept: a switch that follows something else, a toggle that starts a thing. */
    except?: readonly string[];
    /** Where a scroll, and the person's own wheel, key or press, is heard: `window` by default. For tests. */
    events?: PointerTarget | null;
}
/** The fields of a standing that keep their identity while they say the same thing. */
export type SteadyField = 'passage' | 'location' | 'address' | 'addresses' | 'containers' | 'parts' | 'selection' | 'chosen' | 'kehikko';
/** A page's own rule for "the same", per field: `(was, now) => true` keeps the object it was. */
export type Steadiness = {
    [Field in SteadyField]?: (was: HostFields[Field], now: HostFields[Field]) => boolean;
};
/** The flattened fields of a context: what a screen reads, each `null` or empty rather than absent. */
export interface HostFields {
    /** What the open project is called. A name, not a path. */
    project: string | null;
    /** The absolute directory of the open project. `null` also for an empty string, or one that is only spaces. */
    projectPath: string | null;
    /**
     * 2.1.0. The open project's permanent id (`context.projectId`): what to key machine-level state by,
     * with `projectPath` as the fallback while it is `null` (an older host). See `projectKey`.
     */
    projectId: string | null;
    epic: string | null;
    /**
     * 2.9.0. Whether the host is showing one epic (`epic`) or the whole project (`project`, "All epics";
     * `epic` is then `null` and `parts` empty). `epic` from a host that does not say. See `scopeOf`.
     */
    scope: ContextScope;
    /**
     * 2.29.0. The scope this container works at (`context.scope`, read by `readScope`): `machine`,
     * `project`, `epic`, `part` or `kehikko`. `epic` from a host that does not say. `scope` above is the
     * same reading narrowed to the two words of 2.9.0.
     */
    workingScope: ModuleScope;
    passage: Passage | null;
    /**
     * 2.13.0. Where in a change's code somebody is pointing on this kehikko, and why
     * (`context.location`), or `null`. The same object while it says the same thing: a repeated
     * "comment here" is a new one, because `at` moved.
     */
    location: SharedLocation | null;
    /**
     * 2.16.0. The last web address handed to this kehikko to be shown (`context.address`), or `null`.
     * The same object while it says the same thing; handed over again, it is a new one, because `at`
     * moved. A module that shows pages opens it when `addressIsNews`.
     */
    address: SharedAddress | null;
    /**
     * 2.166.0. The newest address per sender and slot on this kehikko (`context.addresses`), newest first: the panes a
     * module that shows pages keeps side by side. `[]` from an older host. The same array while it says the same thing.
     */
    addresses: readonly SharedAddress[];
    containers: readonly CanvasContainer[];
    /** The parts of the open epic, with which are picked out. Empty is the whole epic. */
    parts: readonly EpicPart[];
    selection: readonly string[];
    /** What the person chose in the filters this page offered with `filters()`. */
    chosen: FilterChoice;
    /**
     * Which kehikko (canvas) this page is on, or `null`. Compare with an event's `kehikko` to tell
     * near from far. `key` is the identity to store; `id` is the host's row number, which changes when
     * a project is added again and differs between machines. `key` is absent from a host that does not send it.
     */
    kehikko: ModuleContext['kehikko'];
}
/** Where the host stands, as one value. A new object whenever anything in it changed, and only then. */
export interface HostStanding<Kept = unknown> extends HostFields {
    /** `listening` for under a second, then `unhosted`, or `hosted` from the greeting on. */
    where: Where;
    /** The whole context as the host last said it, or `null` before the greeting. */
    context: ModuleContext | null;
    /** What is on `<html>`: the host's theme once it has said one, the page's own first guess before. */
    theme: PageTheme;
    /**
     * What the host kept for this module, read through the codec. `null` when nothing, or nothing recognised.
     * 2.51.0: for this CONTAINER — this module on the kehikko it was last told it is on — from a host
     * that says `context.kept`; replaced when the context names another kehikko. From an older host,
     * the one string per module its greeting carried.
     */
    kept: Kept | null;
    /**
     * The methods this host said it will answer for this module (1.4.0), or `null` before the
     * greeting and from a host that does not say. `answers?.includes('parts.set')` is true or
     * false only when the host spoke; `null` means ask and see.
     */
    answers: readonly string[] | null;
    /** Whether the host draws this module's header (1.4.0), or `null` when it did not say. See docs/header.md. */
    drawsHeader: boolean | null;
    /**
     * 2.176.0. Whether a host has pressed one of this page's header items since it loaded (a press in
     * the footer does not count). Only a host that draws the header sends one, so it settles
     * `drawsHeader: null`; `headerFallbackShows` (`client/header-fallback`) reads it. Optional so a
     * standing made by hand in a test need not say it: absent is `false`.
     */
    headerPressed?: boolean;
    /**
     * 2.38.0. Whether the host draws this module's declared footer, or `null` when it did not say (a host
     * before 2.38.0, which does not). Declare a footer and draw none of your own only when this is `true`.
     * See docs/footer.md.
     */
    drawsFooter: boolean | null;
    /** 2.40.0. The acts the host carries out itself for a run (`copy`, `open`), or `null` when it did not say (none). */
    hostCarries: readonly string[] | null;
    /**
     * 2.46.0. The footer item kinds the host draws, or `null` when it did not say (a host before 2.46.0:
     * the 2.38.0 kinds, no field). `footerDraws({ footer: drawsFooter, footerKinds }, 'input')` is the rule.
     */
    footerKinds: readonly string[] | null;
    /**
     * 2.42.0. How much of this page's frame the host's revealed header and footer cover now, in CSS
     * pixels from the top and from the bottom (`kehikot.covered`). Only ever non-zero for a module whose
     * manifest says `reveal: 'over'`, on a host that honours it; `{ top: 0, bottom: 0 }` otherwise. The
     * frame is not resized for it: move what must stay readable (`keepInView`), never refit.
     */
    covered: Covered;
    /**
     * 2.45.0. Whether the host has this page on screen (`kehikot.visible`). `true` until a host says
     * otherwise — a host before 2.45.0 never does, and a page it frames is taken as shown. `false`
     * while the host keeps the page hidden on a kehikko the person left; nothing on it is being looked
     * at then.
     */
    visible: boolean;
}
/** What a page says to its host, the same from the hook and from the store. */
export interface HostActions<Kept = unknown> {
    /**
     * Keep a value with the host (`state.set`) and hold it here. Fire and
     * forget: a host may refuse, and then the choice holds for this session.
     * Silent when nothing is framing the page.
     *
     * 2.51.0. Sent with the kehikko it is for (`state.set`'s `kehikko`), so a host keeps it for this
     * container. `after` (ms) waits for more before sending, the newest value winning; a write still
     * waiting is sent at once when the context names another kehikko, when the page stops, and by the
     * next `remember` without `after`. `useKept` passes `KEEP_AFTER_MS`.
     */
    remember: (next: Kept, after?: number) => void;
    /**
     * Say which passage this page is pointing at (`passage.set`), or `null` for
     * none. Fire and forget, like `remember`.
     */
    point: (passage: Passage | null) => void;
    /**
     * 2.13.0. Say where in a change's code the person is pointing (`location.set`), and why (`show`
     * when not said, or `comment`); `null` clears it. Resolves with the host's answer, or `null` when
     * nothing is framing the page or the host did not answer in the shape `locationSetResult` says.
     * Never rejects.
     */
    locate: (location: CodeLocation | null, intent?: LocationIntent) => Promise<LocationSetResult | null>;
    /**
     * 2.16.0. Hand a web address to the canvas (`address.open`), for whichever module shows pages.
     * Resolves with the host's answer, or `null` when nothing is framing the page, the host does not
     * answer `address.open` (`answers`), or it did not answer in the shape `addressOpenResult` says.
     * Never rejects. A page that gets `null` or `declined` may do what it did before, on the press.
     */
    openAddress: (url: string, options?: {
        title?: string;
        intent?: AddressIntent;
        slot?: string;
    }) => Promise<AddressOpenResult | null>;
    /** Ask the host something. Rejects with `HostRefused`, always; safe before the greeting. Stable. */
    request: (method: string, params?: Record<string, unknown>, options?: AskOptions) => Promise<unknown>;
    resize: (height: number) => void;
    filters: (groups: FilterGroup[]) => void;
    clearable: (label: string | null) => void;
    refreshable: (state: {
        can?: boolean;
        at?: string | null;
        busy?: boolean;
    }) => void;
    /** Declare this page's header items, whole (`kehikot.header`); `[]` withdraws them. See `Connection.header`. */
    header: (items: HeaderItemInput[]) => void;
    /** Declare this page's footer items, whole (`kehikot.footer`, 2.38.0); `[]` withdraws them. See `Connection.footer`. */
    footer: (items: FooterItemInput[]) => void;
    /** Say what this page's things are doing, whole (`activity.set`, 1.5.0); `[]` for nothing. See `Connection.activity`. */
    activity: (items: ActivityItem[]) => void;
    /** 2.69.0. Say what the open search comes to now (`kehikot.find.result`), from an `onFind`. See `Connection.findResult`. */
    findResult: (count: FindCount | 'unsupported') => void;
    /** 2.70.0. Say the page is drawn, so the host's cover comes off. See `Connection.ready` and `holdCover`. */
    ready: () => void;
    /** 2.84.0. Say the page is drawing what a new context asks for, so the host may cover it saying `label`. See `Connection.loading`. */
    loading: (label?: string | null) => void;
    /** 2.70.0. Hear presses on a nested window too, and tell the host of them. See `Connection.pointerFrom` and `relayPointer`. */
    pointerFrom: (target: PointerTarget) => () => void;
}
export interface HostStore<Kept = unknown> extends HostActions<Kept> {
    /** The standing now. The same object until something changes, so it is a `useSyncExternalStore` snapshot. */
    get: () => HostStanding<Kept>;
    /** Hear every change, after `get()` already says it. Returns the function that stops hearing. */
    subscribe: (heard: () => void) => () => void;
    /** Start listening. Whatever has already arrived is replayed inside this call. Once. */
    start: () => HostStore<Kept>;
    /** Stop for good: the connection, the grace, the stale watch. A stopped store says nothing more. */
    stop: () => void;
    /** The connection, or `null` before `start` and after `stop`. */
    connection: () => Connection | null;
}
/**
 * The flattened fields of a context. Pure, so a test can build a `Host` from a plain object.
 * Given the fields as they were, each one that still says the same thing IS the one it was: every
 * context is parsed afresh off the wire, and an effect that depends on `passage` should run when
 * the passage changed, not whenever the host spoke. `same` replaces that rule for the fields it names.
 */
export declare function hostFields(context: ModuleContext | null, was?: HostFields, same?: Steadiness): HostFields;
/**
 * Build the store. Nothing is heard until `start()`. `events` are the page's own handlers, called
 * AFTER the standing has changed — so a handler that reads `get()` finds what it was just told,
 * which matters for a greeting replayed before anything has rendered.
 */
export declare function hostStore<Kept = unknown>(id: string, events?: HostEvents, options?: HostStoreOptions<Kept>): HostStore<Kept>;
