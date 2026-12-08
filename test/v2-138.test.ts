import { describe, expect, test } from 'bun:test'

import { doorPlaceSchema, sessionAddressText } from '../src/index.js'

/** 2.138.0: a session's address, one spelling on every door. */

const PLACE = { token: 'a'.repeat(32), projectId: 'p-1234567890abcdef', project: '/p', epic: null, parts: [], kehikko: null }

describe('DoorPlace.address', () => {
  test('is kept as the host said it, with the whole id', () => {
    const address = { module: 'kehikot.claude', session: 'a18908c0-8fd8-4f00-b948-9ea5610e02f8' }
    expect(doorPlaceSchema.parse({ ...PLACE, address }).address).toEqual(address)
  })

  test('absent from an older host, and a bad one is dropped, not a refusal of the place', () => {
    expect(doorPlaceSchema.parse(PLACE).address).toBeUndefined()
    expect(doorPlaceSchema.parse({ ...PLACE, address: { module: 'Not A Module', session: '' } }).address).toBeUndefined()
  })
})

describe('sessionAddressText', () => {
  test('is the JSON an agent passes back to send_message, module first', () => {
    expect(sessionAddressText({ module: 'kehikot.claude', session: 'a18908c0-8fd8-4f00-b948-9ea5610e02f8' })).toBe('{"module":"kehikot.claude","session":"a18908c0-8fd8-4f00-b948-9ea5610e02f8"}')
  })
})
