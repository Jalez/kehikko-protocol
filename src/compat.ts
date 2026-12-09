import { SPACE_ID, pickedOf, spaceIdsOf, type SpaceLike } from './spaces.js'

/**
 * 2.137.0. The older place words, epic and parts, read and said for hosts, modules and records from before spaces
 * (2.89.0). Nothing new reads them: a space is its ids at every depth (`subtree.ts`). These are the ONE mapping
 * between the two, used only at the edges, and they go with the next breaking release.
 */

/**
 * The epic and parts an older module is told for a space (the compatibility mapping): `epic` is the
 * top-level space; `parts` are the picked children when the space is top-level with several picked,
 * the space itself at depth 2, and for anything deeper its depth-2 ancestor. No space is no epic. Pure.
 */
export function epicPartsOf(space: SpaceLike | null | undefined): { epic: string | null; parts: string[] } {
  const ids = spaceIdsOf(space)
  const epic = ids[0] ?? null
  if (epic === null) return { epic: null, parts: [] }
  if (ids.length === 1) return { epic, parts: [...pickedOf(space)] }
  return { epic, parts: [ids[1]!] }
}

/**
 * A space from what an older place says, the mapping read backwards: an epic alone is its top-level
 * space; one part is that child; several parts are the epic with those children picked. Pure; ids only.
 */
export function spaceFromEpicParts(epic: string | null | undefined, parts: readonly string[] = []): { ids: string[]; picked: string[] } | null {
  if (typeof epic !== 'string' || !SPACE_ID.test(epic)) return null
  const ids = parts.filter((part) => SPACE_ID.test(part))
  if (ids.length === 1) return { ids: [epic, ids[0]!], picked: [] }
  return { ids: [epic], picked: ids }
}

/**
 * Whether an older place (epic and parts) and a space name the same thing: the space read through
 * `epicPartsOf` gives the same epic and the same parts. Lets a host keep a space it remembers when an
 * older module hands back the epic and parts it was told. Pure.
 */
export function spaceAgrees(space: SpaceLike | null | undefined, epic: string | null | undefined, parts: readonly string[] = []): boolean {
  const said = epicPartsOf(space)
  return said.epic === (epic ?? null) && [...said.parts].sort().join('+') === [...parts].sort().join('+')
}

/** The refinement every place with a `space` shares: the space's first id is the place's epic — none for Root (`[]`), the same rule. */
export const spaceGoesWithEpic = (place: { epic?: string | null; space?: readonly string[] }): boolean =>
  place.space === undefined || (place.space[0] ?? null) === (place.epic ?? null)

export const SPACE_WITH_EPIC = 'a place with a space names its epic: the space’s first id'

