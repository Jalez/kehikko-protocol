import { z } from 'zod'
import { EPIC_SLUG, MODULE_ID } from './ids.js'
import { LIMITS } from './limits.js'
import { SPACE_ID, spaceIdsOf, type SpaceLike } from './spaces.js'

/**
 * 2.133.0. Module instances belong to the SPACE, not the kehikko.
 *
 * A kehikko is an arrangement: which modules, where, how large, folded. What a module holds for its
 * container — a conversation, a terminal, a view, a scroll, a draft, a selection — is its INSTANCE, and an
 * instance is (project, space, module). Swapping a space's kehikko re-arranges the same instances: a
 * module on both kehikot shows the same state, a module only on the new one gets the space's instance of
 * it (made the first time), and a module the swap dropped keeps its instance for when it comes back.
 *
 * One container per module per kehikko (the host's rule), one instance per module per space. The same
 * module in two sibling spaces is two instances; the same module on a swapped-in kehikko is the SAME one.
 *
 * The key is `<space ids joined by '/'>:<module id>`, the root space (the project itself) being the empty
 * path: `:kehikot.claude`, `billing:kehikot.claude`, `billing/sign-in:kehikot.claude`. The project is not
 * in it: everything kept INSIDE a project is already the project's, and a module keeping an instance's
 * state at machine level keys it with `projectId` beside it. It is as stable as the
 * space's id, which a move keeps and a rename never touches. Design notes: docs/instances.md.
 */

/** The longest key: a space path at its deepest, each id at its longest, and a module id. */
const INSTANCE_KEY_MAX = LIMITS.SPACE_DEPTH * (LIMITS.EPIC_SLUG + 1) + 64

const SPACE_PART = EPIC_SLUG.source.replace(/^\^|\$$/g, '')
const MODULE_PART = MODULE_ID.source.replace(/^\^|\$$/g, '')

/** An instance key's spelling: a space path (possibly empty), a colon, a module id. */
export const INSTANCE_KEY = new RegExp(`^(?:${SPACE_PART}(?:/${SPACE_PART})*)?:${MODULE_PART}$`)

const instanceKeyString = z.string().max(INSTANCE_KEY_MAX).regex(INSTANCE_KEY)

/**
 * What a host tells a module about the instance a context is for (`context.instance`, 2.133.0): its key,
 * the space by ids (`[]` for the root), and the module. The project is `context.projectId`.
 */
export const instanceSchema = z
  .object({
    key: instanceKeyString,
    space: z.array(z.string().regex(SPACE_ID)).max(LIMITS.SPACE_DEPTH),
    module: z.string().regex(MODULE_ID),
  })
  .refine((instance) => instance.key === instanceKey(instance.space, instance.module), {
    message: "an instance's key is its space and module",
    path: ['key'],
  })
export type Instance = z.infer<typeof instanceSchema>

/** The key of a module's instance in a space (`null` or `[]` is the root space). Pure. */
export function instanceKey(space: SpaceLike | null | undefined, module: string): string {
  return `${spaceIdsOf(space).join('/')}:${module}`
}

/** A key read back into its space and module, or `null` when it is not a key's spelling. Never throws. */
export function readInstanceKey(key: unknown): { space: string[]; module: string } | null {
  if (!instanceKeyString.safeParse(key).success) return null
  const text = key as string
  const at = text.lastIndexOf(':')
  const path = text.slice(0, at)
  return { space: path === '' ? [] : path.split('/'), module: text.slice(at + 1) }
}

/**
 * Where a context stands, as a module keys its instance state: the host's `instance.key` when it sent
 * one, else the key made from `context.space` (a host before 2.133.0, which keeps one view per kehikko and
 * says so by sending no instance). The space, never the kehikko: a module that files by this keeps the
 * space's state through a kehikko swap on every host. Picked children do not make another instance; the
 * space they were picked in does. Pure.
 */
export function instanceKeyOf(
  context: { instance?: { key: string } | null; space?: { path: readonly { id: string }[] } | null } | null | undefined,
  module: string,
): string {
  return context?.instance?.key ?? instanceKey(context?.space ?? null, module)
}

/**
 * The space a conversation place stands for, by ids: its `space` when it says one, else the place's epic
 * and its one part (one picked part is standing in that part; several are picked within the epic), else
 * the root (`[]`). Never the kehikko: since 2.133.0 a place's `kehikko` is not part of where it is filed.
 */
export function placeSpaceIds(place: { epic?: string | null; parts?: readonly string[]; space?: readonly string[] } | null | undefined): string[] {
  if (!place) return []
  if (place.space && place.space.length > 0) return [...place.space]
  if (!place.epic) return []
  const parts = place.parts ?? []
  return parts.length === 1 ? [place.epic, parts[0]!] : [place.epic]
}

/** The instance key a conversation place is filed under, for one module. Pure. */
export function placeInstanceKey(place: Parameters<typeof placeSpaceIds>[0], module: string): string {
  return instanceKey(placeSpaceIds(place), module)
}

/** Whether two places are the same SPACE (2.133.0): what a conversation is filed under, the kehikko aside. */
export function sameSpacePlace(a: Parameters<typeof placeSpaceIds>[0], b: Parameters<typeof placeSpaceIds>[0]): boolean {
  if (!a || !b) return !a && !b
  return placeSpaceIds(a).join('/') === placeSpaceIds(b).join('/')
}

