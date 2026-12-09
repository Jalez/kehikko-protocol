import { describe, expect, test } from 'bun:test'

import { messageFromPlaceSchema, methodParams, noticeAboutSchema, placeSpace, recordedPlaceResult, spaceIdsSchema, spaceRefSchema } from '../src/index.js'

/* Root, depth 1 and depth 4: one rule for a place at every depth. */
const DEPTHS: { epic: string | null; parts: string[]; space: string[] }[] = [
  { epic: null, parts: [], space: [] },
  { epic: 'auth', parts: [], space: ['auth'] },
  { epic: 'auth', parts: ['sign-in'], space: ['auth', 'sign-in', 'errors', 'retries'] },
]

describe('2.150.1: Root is a place, `space: []`', () => {
  test('a place’s space takes Root, depth 1 and depth 4, and nothing else', () => {
    for (const { space } of DEPTHS) expect(placeSpace.parse(space)).toEqual(space)
    expect(placeSpace.safeParse(['Not An Id']).success).toBe(false)
    expect(placeSpace.safeParse(Array.from({ length: 33 }, (_, i) => `s${i}`)).success).toBe(false)
  })

  test('a module’s recorded place keeps its space at every depth, Root’s `[]` included', () => {
    for (const { epic, parts, space } of DEPTHS) {
      const said = recordedPlaceResult.parse({ ok: true, place: { conversation: 'c1', epic, parts, kehikko: 'k1a2b3c4', space } })
      expect(said.place?.space).toEqual(space)
    }
  })

  test('a sender’s place keeps its space at every depth', () => {
    for (const { epic, parts, space } of DEPTHS) {
      expect(messageFromPlaceSchema.parse({ epic, parts, kehikko: null, space }).space).toEqual(space)
    }
  })

  test('a notice about Root, a top-level space or a deep one', () => {
    for (const { space } of DEPTHS) expect(noticeAboutSchema.parse({ space }).space).toEqual(space)
  })

  test('the space goes with its epic, the same rule for Root: none', () => {
    const goto = methodParams['view.goto']
    expect(goto.safeParse({ epic: 'auth', space: [] }).success).toBe(false)
    expect(goto.safeParse({ epic: 'auth', space: ['auth', 'sign-in', 'errors', 'retries'] }).success).toBe(true)
    expect(goto.safeParse({ epic: 'auth', space: ['billing'] }).success).toBe(false)
  })

  test('a space that is a node of the tree still has at least one step; a reference may be Root', () => {
    expect(spaceIdsSchema.safeParse([]).success).toBe(false)
    expect(spaceRefSchema.safeParse([]).success).toBe(true)
  })
})
