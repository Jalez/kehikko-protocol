import { z } from './zod.js';
import { HEADER_ITEM_SHAPES, checkPressable, headerIdSchema, headerLabelSchema, pressRefusal } from './header.js';
import { LIMITS } from './limits.js';
/**
 * The footer a module declares (2.38.0): one row at the bottom of its container, drawn by the host
 * in the same look as the header, instead of a status bar each module draws for itself. What a
 * footer says — a status line, a count, a meter — and what it offers — a run, a toggle, a switch, a
 * jump — are the module's; the host draws the latest list and reports a press, exactly as for the
 * header. Design notes: docs/footer.md.
 */
/** Where in the row an item stands: the left, the middle or the right group. */
export const FOOTER_ALIGNS = ['start', 'center', 'end'];
/** How much a text or a meter asks to be noticed. A host never says it with colour alone. */
export const FOOTER_LEVELS = ['normal', 'warn', 'critical'];
/**
 * The kinds of footer item: two that only say something, the header's four that can be pressed, and
 * (2.46.0) a field the person types into.
 */
export const FOOTER_KINDS = ['text', 'meter', 'switch', 'toggle', 'go', 'run', 'input'];
/**
 * The kinds a host before 2.46.0 draws: what a module may count on when the greeting says
 * `footer: true` and names no `footerKinds`.
 */
export const FOOTER_KINDS_2_38 = ['text', 'meter', 'switch', 'toggle', 'go', 'run'];
/**
 * Whether the host draws footer items of this kind (2.46.0): `footer` and `footerKinds` as the
 * greeting said them (`HostFacts`, or `drawsFooter` and `footerKinds` on `hostStore`). No footer at
 * all is no kind; a host that draws a footer and names no kinds draws the 2.38.0 ones.
 */
export function footerDraws(facts, kind) {
    if (facts.footer !== true)
        return false;
    const kinds = facts.footerKinds ?? FOOTER_KINDS_2_38;
    return kinds.includes(kind);
}
/** The kinds a person (or an agent, when the item says so) can press. */
export const FOOTER_PRESSABLE = ['switch', 'toggle', 'go', 'run'];
/** What every footer item has besides its kind's own fields. */
const placed = {
    /** The group the item stands in. Items keep declaration order within their group. */
    align: /*#__PURE__*/ z.enum(FOOTER_ALIGNS).default('start'),
    /**
     * The first to go when the row is narrow (see `footerLayout`): under `FOOTER_ICONS_BELOW` an optional
     * text or meter is not drawn, and an optional pressable item moves into the row's "⋯" menu.
     */
    optional: /*#__PURE__*/ z.boolean().default(false),
    /** More than the row has room for, as a sentence shown on hover and focus. Text, never markup. */
    tooltip: /*#__PURE__*/ z.string().min(1).max(LIMITS.FOOTER_TOOLTIP).optional(),
};
const level = /*#__PURE__*/ z.enum(FOOTER_LEVELS).default('normal');
const textItem = /*#__PURE__*/ z.object({
    kind: /*#__PURE__*/ z.literal('text'),
    id: headerIdSchema,
    /** The words: a status line or a count. One line; a host cuts it with an ellipsis and shows it whole on hover. */
    text: /*#__PURE__*/ z.string().min(1).max(LIMITS.FOOTER_TEXT),
    level,
    ...placed,
});
const meterItem = /*#__PURE__*/ z.object({
    kind: /*#__PURE__*/ z.literal('meter'),
    id: headerIdSchema,
    /** What is being measured: `Context`, `Usage`. Also the meter's accessible name. */
    label: headerLabelSchema,
    /** How full, from 0 to 1. A module that thinks in percent divides by 100. */
    value: /*#__PURE__*/ z.number().min(0).max(1),
    level,
    /** What to show for the value instead of the rounded percentage: `41k / 200k`. */
    text: /*#__PURE__*/ z.string().min(1).max(LIMITS.FOOTER_METER_TEXT).optional(),
    ...placed,
});
/**
 * 2.47.0. The readout a pressable footer item acts on: the id of a `text`, `meter` or `input` in the
 * same footer that it sits beside (Compact beside the context meter, Reload beside the address). A
 * hint, never a refusal: it is how a module says a switch or a toggle in its footer acts on what the
 * footer shows rather than on how the module is set up, which `rowsAdvice` would otherwise point out.
 * See docs/footer.md, "What goes in the header, and what in the footer".
 */
const actsOn = { actsOn: /*#__PURE__*/ headerIdSchema.optional() };
/**
 * 2.207.0. Draw this pressable item in the row's "⋯" menu at every width, never in the row itself: a checklist
 * and the one button it sets up (what a copy takes, then Copy) that belong together in a menu rather than spread
 * along the row. Items marked so stand in "⋯" in declaration order, with whatever else a narrow row puts there.
 * A host before 2.207.0 strips the field and draws the item as any other: in the row, in "⋯" when narrow.
 */
const inMenu = { menu: /*#__PURE__*/ z.boolean().default(false) };
/* The header's own kinds, with the same fields and rules. A run in a footer is always a button, so
   `pinned` means nothing here, and `surface` (full screen) and `signal` (2.197.0) are the header's alone: all three are stripped. */
const switchItem = /*#__PURE__*/ HEADER_ITEM_SHAPES.switch.extend(placed).extend(actsOn).extend(inMenu);
const toggleItem = /*#__PURE__*/ HEADER_ITEM_SHAPES.toggle.extend(placed).extend(actsOn).extend(inMenu);
const goItem = /*#__PURE__*/ HEADER_ITEM_SHAPES.go.extend(placed).extend(actsOn).extend(inMenu);
const runItem = /*#__PURE__*/ HEADER_ITEM_SHAPES.run.omit({ surface: true, pinned: true, signal: true }).extend(placed).extend(actsOn).extend(inMenu);
/**
 * A field the person types one line into (2.46.0): an address, a search, a filter. The module owns
 * the text: `value` is what it holds now, and the host draws it in the field until the person types.
 * Enter sends the typed text as a press (`text`, `place: 'footer'`); Escape puts `value` back.
 */
const inputItem = /*#__PURE__*/ z.object({
    kind: /*#__PURE__*/ z.literal('input'),
    id: headerIdSchema,
    /** The field's accessible name: `Address`, `Search`. Not drawn beside it; the placeholder is what shows. */
    label: headerLabelSchema,
    /** The text the module holds now. Drawn in the field whenever the person is not typing in it. */
    value: /*#__PURE__*/ z.string().max(LIMITS.FOOTER_INPUT).default(''),
    /** What the empty field says: `Type an address`. Text, never markup. */
    placeholder: /*#__PURE__*/ z.string().min(1).max(LIMITS.FOOTER_PLACEHOLDER).optional(),
    /** Take the width the row has left over. Without it the field keeps a modest width and still shrinks. */
    grow: /*#__PURE__*/ z.boolean().default(false),
    /** Whether an agent may submit text into it through the host. False unless said. */
    agents: /*#__PURE__*/ z.boolean().default(false),
    ...placed,
});
/**
 * One item of a module's footer. `text`: a status line or a count. `meter`: how full something is,
 * with how worried to be about it. `switch`, `toggle`, `go`, `run`: the header's kinds, the same
 * fields and the same press. `input` (2.46.0): a one-line field, submitted with Enter.
 */
export const footerItemSchema = /*#__PURE__*/ z
    .discriminatedUnion('kind', [textItem, meterItem, switchItem, toggleItem, goItem, runItem, inputItem])
    .superRefine((item, ctx) => {
    if (pressableFooterItem(item))
        checkPressable(item, ctx);
});
/** A module's whole footer: every item, in order within its group. Ids are unique within the footer. */
export const footerItemsSchema = /*#__PURE__*/ z
    .array(footerItemSchema)
    .max(LIMITS.FOOTER_ITEMS)
    .refine((items) => new Set(items.map((item) => item.id)).size === items.length, {
    message: 'two footer items cannot share an id',
});
/** Whether a footer item can be pressed: one of the header's kinds. A field is submitted, not pressed (`inputFooterItem`). */
export function pressableFooterItem(item) {
    return FOOTER_PRESSABLE.includes(item.kind);
}
/** Whether a footer item is a field the person types into (2.46.0). */
export function inputFooterItem(item) {
    return item.kind === 'input';
}
/**
 * Why a press on a footer item cannot be taken, or `null` when it can: `pressRefusal`'s rule over the
 * footer's pressable items, a sentence for a text or a meter, which only say something, and for a
 * field (2.46.0) the typed `text`, which its press has to carry.
 */
export function footerPressRefusal(items, press) {
    const item = items.find((one) => one.id === press.item);
    if (item && inputFooterItem(item)) {
        if (typeof press.text !== 'string')
            return `"${item.id}" is a field: say the text to submit.`;
        return press.text.length > LIMITS.FOOTER_INPUT ? `"${item.id}" takes at most ${LIMITS.FOOTER_INPUT} characters.` : null;
    }
    if (item && !pressableFooterItem(item))
        return `"${item.id}" only says something; it cannot be pressed.`;
    const pressable = items.filter(pressableFooterItem);
    if (!item) {
        /* Name every item that takes a press, fields included, when the id is not there. */
        const names = items.filter((one) => pressableFooterItem(one) || inputFooterItem(one)).map((one) => one.id);
        return `There is no "${press.item}" here now. ${names.length ? `What can be pressed: ${names.join(', ')}.` : 'Nothing here can be pressed.'}`;
    }
    return pressRefusal(pressable, press);
}
/** The rounded percentage a meter shows when it gives no `text`: `62%`. */
export function meterSaid(item) {
    return item.text ?? `${Math.round(item.value * 100)}%`;
}
/* ------------------------------------------------------------------------ *
 * Fit: one row at every width
 * ------------------------------------------------------------------------ */
/** Under this many pixels of footer, pressable items with an icon are the icon alone, meters lose their label and optional items go. The header's `ICONS_BELOW`. */
export const FOOTER_ICONS_BELOW = 300;
/** Under this many, every pressable item is in one "⋯" menu, and only the first text and the meters that are not optional stay. The header's `MERGE_BELOW`. */
export const FOOTER_MERGE_BELOW = 220;
/** The mode for a footer this wide; `null` is "not measured yet", drawn as the widest. */
export function footerModeFor(width) {
    if (width === null)
        return 'words';
    if (width < FOOTER_MERGE_BELOW)
        return 'merged';
    return width < FOOTER_ICONS_BELOW ? 'icons' : 'words';
}
/**
 * What a footer draws at a width, and the order it gives way in as the room runs out:
 *
 *  1. the gaps close, and every text is cut with an ellipsis, whole in its tooltip (at every width);
 *  2. under `FOOTER_ICONS_BELOW`, an `optional` text or meter goes, an `optional` pressable item
 *     moves into "⋯", a pressable item with an icon is the icon alone, and meters lose their label;
 *  3. under `FOOTER_MERGE_BELOW`, every pressable item is in "⋯", the centre group joins the left,
 *     only the first text is kept, and only the meters that are not optional.
 *
 * A field (2.46.0) stays in the row at every width, shrinking, unless it is `optional`: it goes with
 * the optional texts and meters under `FOOTER_ICONS_BELOW`. It is never in "⋯".
 *
 * A pressable item marked `menu` (2.207.0) is in "⋯" at every width, in declaration order with the rest.
 *
 * Nothing pressable is ever lost: an item not drawn in the row is in "⋯". Pure, the same rule for
 * every host; a host may be stricter (drop a group it cannot fit) but never wraps to a second row.
 */
export function footerLayout(items, width) {
    const mode = footerModeFor(width);
    const overflow = [];
    const kept = [];
    let texts = 0;
    for (const item of items) {
        if (pressableFooterItem(item) && item.menu) {
            overflow.push(item);
            continue;
        }
        if (mode === 'words') {
            kept.push(item);
            continue;
        }
        if (pressableFooterItem(item)) {
            if (mode === 'merged' || item.optional)
                overflow.push(item);
            else
                kept.push(item);
            continue;
        }
        if (item.optional)
            continue;
        if (mode === 'merged' && item.kind === 'text') {
            if (texts++ > 0)
                continue;
        }
        kept.push(item);
    }
    const at = (align) => kept.filter((item) => (mode === 'merged' && align === 'start' ? item.align !== 'end' : item.align === align));
    return {
        mode,
        start: at('start'),
        center: mode === 'merged' ? [] : at('center'),
        end: at('end'),
        overflow,
        iconsOnly: mode !== 'words',
        meterLabels: mode === 'words',
    };
}
