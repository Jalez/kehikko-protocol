import { describe, expect, test } from 'bun:test'

import { NOTES_VERSION, parentLine } from '../src/index.js'

/** 2.131.0: the root space is called Root, not the project's name. Wording only. */

describe('2.131.0 the root space is called Root', () => {
  test('the parent line calls the project the root space, called Root', () => {
    expect(parentLine('kehikko')).toContain('root space, called Root')
    expect(parentLine('kehikko')).not.toContain('named as the project')
  })

  test('running sessions hear it once', () => {
    expect(NOTES_VERSION).toBeGreaterThanOrEqual(18)
  })
})
