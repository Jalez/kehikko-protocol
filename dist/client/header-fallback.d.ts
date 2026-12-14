import { type ReactElement } from 'react';
import { type HeaderItemInput, type PressValue } from '../header.js';
import type { Where } from './host-store.js';
/**
 * 2.176.0. A module's declared header items, drawn by the page itself when no host draws them: the
 * page was opened by its address, or the host framing it says it draws no header, or says nothing
 * and has not pressed one yet. One rule and one look for every module; before this, twelve modules
 * carried a copy of the host's three menus (shown only unhosted, so a framed page on a host that
 * draws no header had no controls at all) and eight carried this control (shown by the rule below,
 * remembered per module in `localStorage`). See docs/header.md, "When the host does not draw it".
 *
 * ONE control, twenty pixels by sixteen, where it takes no row, so it fits a container of any width
 * and a folded one: the module places it (`className`) at the end of a line it already has or over
 * a corner. Behind it, the same items in the host's menus' order (View, Go, Run), each item's
 * `group` and each option's `group` as headings, and the same handler the host's presses reach.
 * No Radix and no portal: a plain panel under a button. More than four options are a native select,
 * the one control that holds sixty choices in a container 220 pixels wide. Every string is text,
 * never markup; an item's `icon` is not drawn — its label says what it is.
 *
 * Drawn with the module's Tailwind, like the rest of `client/`: the module's CSS reads this
 * package's `dist/client` as a source (`@source "../node_modules/kehikot-module-protocol/dist/client";`).
 */
/** What the page needs of the host's standing to decide: `useHost()` (or `hostStore().get()`) gives all three. */
export interface HeaderFallbackHost {
    where: Where;
    /** Whether the host said it draws this module's header (1.4.0); `null` (or absent) when it did not say. */
    drawsHeader?: boolean | null;
    /** Whether a host has pressed a header item on this page since it loaded (2.176.0). Absent: no. */
    headerPressed?: boolean;
}
export interface HeaderFallbackShowsOptions {
    /**
     * Whether to draw it while the page still waits for a greeting (`listening`, at most
     * `GREETING_GRACE_MS`). Default `true`, as docs/header.md has said since 1.4.0: the control is
     * twenty pixels and takes no row. `false` for something that takes a row (a page's own title strip
     * around it), which a framed page would otherwise show and take away as the greeting arrives.
     */
    whileListening?: boolean;
}
/**
 * Whether the page draws its own header control. The rule, written once (docs/header.md):
 * - nobody frames the page (`unhosted`): yes;
 * - no greeting yet (`listening`): yes, unless `whileListening: false`;
 * - the host said whether it draws the header (1.4.0): the opposite of what it said;
 * - the host said nothing (before 1.4.0): until its first header press, which only a host that draws
 *   the header sends. Kept for the page's life, not across loads.
 */
export declare function headerFallbackShows(host: HeaderFallbackHost, options?: HeaderFallbackShowsOptions): boolean;
export type HeaderFallbackPress = (press: {
    item: string;
    value?: PressValue;
}) => unknown;
export interface HeaderFallbackProps {
    /** The host's standing (`useHost()`); the control draws itself only when `headerFallbackShows` says so. */
    host: HeaderFallbackHost;
    /** The items the page declares to the host (`host.header(items)`). None: nothing is drawn. */
    items: readonly HeaderItemInput[];
    /** The handler the host's presses reach (`onPress`), so a press here does what a press there does. */
    onPress: HeaderFallbackPress;
    /** Which edge of the control its panel hangs from. Default `right`. */
    align?: 'left' | 'right';
    /** Where it stands: in a line (`relative shrink-0 ml-auto`) or laid over a corner (`absolute top-1 right-1`). */
    className?: string;
}
/** More options than this are a select rather than a row each. */
export declare const HEADER_FALLBACK_INLINE = 4;
export declare function HeaderFallback({ host, items, onPress, align, className }: HeaderFallbackProps): ReactElement | null;
