import { describe, expect, test } from 'bun:test'

import { MAP_TOOL_NAMES, NOTES_VERSION, kehikkoFlowsFileSchema, mapLine, startNotes } from '../src/index.js'

/** 2.130.0: a space has one kehikko, and the Spaces Map is the only map. Additive: the flow shapes stay, deprecated. */

describe('2.130.0 one kehikko per space', () => {
  test('the map line names no tool for a place’s several kehikot', () => {
    expect(MAP_TOOL_NAMES).toEqual(['read_map', 'link_spaces'])
    expect(mapLine('kehikko')).not.toContain('link_kehikot')
    expect(mapLine('kehikko')).toContain('each one’s kehikko')
  })

  test('running sessions hear it once', () => {
    expect(NOTES_VERSION).toBeGreaterThanOrEqual(17)
    const text = startNotes({ self: { module: 'kehikot.claude', name: 'Claude', door: 'kehikko-claude' }, place: { project: '/p', epic: 'auth', parts: [], kehikko: null }, modules: [], absent: [], hostDoor: 'kehikko' })
    expect(text).not.toContain('link_kehikot')
  })

  test('the deprecated flow shapes still read a file, so nothing that imports them breaks', () => {
    expect(kehikkoFlowsFileSchema.safeParse({ version: 1, places: {} }).success).toBe(true)
  })
})
