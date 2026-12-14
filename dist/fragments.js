import { z } from './zod.js';
import { EPIC_SLUG, KEHIKKO_KEY } from './ids.js';
import { LIMITS } from './limits.js';
import { spaceRefSchema } from './spaces.js';
import { SPACE_WITH_EPIC, spaceGoesWithEpic } from './compat.js';
/**
 * Schema fragments that more than one file spells, written once: a reference, a step number, the
 * kehikko something happened on. Nothing here is exported from the package.
 * Design notes: docs/wire.md.
 */
/** A reference like `gh#41`, `gl#340`, `gh:owner/repo#12`. The same bound wherever one appears. */
export const ref = /*#__PURE__*/ z.string().min(1).max(LIMITS.REF);
/**
 * A reference a walk is aimed at. Bounded at `GOTO_REF` rather than `REF`, and
 * refused rather than clipped: a clipped ref is a different ref.
 */
export const gotoRef = /*#__PURE__*/ z.string().min(1).max(LIMITS.GOTO_REF);
/** The highest step number a walk or a request can name. */
const STEP_MAX = 999;
/** A step of an epic, counted from one. */
export const stepNumber = /*#__PURE__*/ z.number().int().min(1).max(STEP_MAX);
/** The longest name a kehikko carries on the wire. */
const KEHIKKO_NAME = 80;
/**
 * A kehikko — one canvas — as the wire names it: the host's number for it, what it is called, and
 * the key it keeps.
 *
 * `id` is a row number in the host's database: good for comparing while that database lives, and
 * different after the project is removed and added again, and on another machine. `key` is the one
 * to STORE: it stays through a rename, a reorder and a re-add, and is unique within the project,
 * so it is stored beside (or inside) the project. Optional, not defaulted: a host that
 * does not know the field does not send it, and a reader then has only `id`.
 */
export const kehikkoSchema = /*#__PURE__*/ z.object({
    id: /*#__PURE__*/ z.number().int(),
    name: /*#__PURE__*/ z.string().max(KEHIKKO_NAME),
    key: /*#__PURE__*/ z.string().regex(KEHIKKO_KEY).optional(),
});
/**
 * A place to be taken to, beyond an epic (1.4.0): which parts to pick out, and which kehikko to be
 * on. `parts` are ids from `context.parts`, never names; `kehikko` is a kehikko's `key`, the identity
 * that is stored, never its row number. Both are only meaningful beside an epic.
 */
export const placeParts = /*#__PURE__*/ z.array(/*#__PURE__*/ z.string().regex(EPIC_SLUG) /* a part id's shape is an epic slug's: `PART_ID` in parts.ts */).min(1).max(LIMITS.PLACE_PARTS);
export const placeKehikko = /*#__PURE__*/ z.string().regex(KEHIKKO_KEY);
/**
 * A place, as a notification line and an activity item both carry it (1.4.0, 1.5.0): the epic, the
 * parts to pick out, the kehikko to be on. A press answers with `view.goto` carrying the same three.
 *
 * 2.142.0. `space: []` is Root, the project itself, as everywhere else a space is named (`spaceRefSchema`): a
 * place of Root names no epic and no parts. A place naming no space at all says nothing of where it is, and a
 * host does not guess one. A host before 2.142.0 refuses `space: []`; the protocol's client sends it only to a
 * host that said it takes it (`activitySetResult.roots`), and leaves the space out for any other.
 */
export const placeSchema = /*#__PURE__*/ z
    .object({
    epic: /*#__PURE__*/ z.string().regex(EPIC_SLUG).optional(),
    parts: /*#__PURE__*/ placeParts.optional(),
    kehikko: /*#__PURE__*/ placeKehikko.optional(),
    /** 2.89.0. The space, as a path of ids, with the `epic` it is in (its first id); see `spaces.ts`. 2.142.0: `[]` is Root. */
    space: /*#__PURE__*/ spaceRefSchema.optional(),
})
    .refine(spaceGoesWithEpic, { message: SPACE_WITH_EPIC, path: ['space'] })
    .refine((place) => !(place.space?.length === 0 && place.parts !== undefined), { message: 'a place of Root (`space: []`) names no parts', path: ['parts'] });
/** 2.142.0. Whether a place names Root (`space: []`), the project itself. */
export const placeIsRoot = (place) => place?.space?.length === 0;
/** Both ends of a span are named, or neither is: a half-range is malformed. */
export const bothEndsOrNeither = (span) => (span.from === null) === (span.to === null);
/** A span that names its ends ends after it starts. */
export const endsAfterStart = (span) => span.from === null || span.to === null || span.to > span.from;
