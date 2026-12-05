import { describe, expect, test } from 'bun:test'

import {
  ANSWERS_MORE_METHODS,
  CAPABILITIES,
  CAPABILITY_SINCE,
  CHECKOUTS_KEEPER,
  CHECKOUT_DEFAULTS,
  METHODS,
  METHOD_SINCE,
  SERVER_METHODS,
  SERVER_METHOD_SINCE,
  SERVICES,
  checkoutRemoveParams,
  checkoutRemoveResult,
  checkoutSizesResult,
  checkoutsKeeperSchema,
  checkoutsListResult,
  mergedCheckout,
  methodParams,
  needsProject,
  resultSchemaFor,
  serviceDescriptor,
} from '../src/index.js'

const SHA = 'a'.repeat(40)
const OTHER = 'b'.repeat(40)

describe('2.127.0 checkouts.list', () => {
  test('is a method under checkouts:read, asked by a server naming its project, said in answersMore', () => {
    expect(METHODS['checkouts.list']).toBe('checkouts:read')
    expect(CAPABILITIES['checkouts:read']).toContain('worktrees')
    expect(METHOD_SINCE['checkouts.list']).toBe('2.127.0')
    expect(CAPABILITY_SINCE['checkouts:read']).toBe('2.127.0')
    expect(SERVER_METHODS).toContain('checkouts.list')
    expect(SERVER_METHOD_SINCE['checkouts.list']).toBe('2.127.0')
    expect(needsProject('checkouts.list')).toBe(true)
    expect(ANSWERS_MORE_METHODS).toContain('checkouts.list')
    expect(methodParams['checkouts.list'].safeParse({}).success).toBe(true)
    expect(resultSchemaFor('checkouts.list')).toBe(checkoutsListResult)
  })

  test('an entry carries space, folder, branch, main, the recorded head and merged', () => {
    const read = checkoutsListResult.parse({
      checkouts: [{ space: ['auth', 'login'], spaceName: 'Login', repository: '.', folder: '/p-worktrees/auth/login', branch: 'space/auth/login', main: '/p', head: SHA, merged: true, base: 'main', change: 'o/r#3', madeAt: 1, finished: false }],
    })
    expect(read.checkouts[0]!.head).toBe(SHA)
    /* A head that is not a commit is not known, never a match. */
    const odd = checkoutsListResult.parse({ checkouts: [{ ...read.checkouts[0]!, head: 'HEAD~1' }] })
    expect(odd.checkouts[0]!.head).toBeNull()
    expect(checkoutsListResult.safeParse({ checkouts: [{ ...read.checkouts[0]!, folder: 'relative/x' }] }).success).toBe(false)
  })
})

describe('2.127.0 checkouts.keeper', () => {
  test('is a service with remove and sizes routes on its own origin', () => {
    expect(SERVICES[CHECKOUTS_KEEPER].schema).toBe(checkoutsKeeperSchema)
    expect(serviceDescriptor('checkouts.keeper', { name: 'Worktrees', remove: '/api/keeper/remove', sizes: '/api/keeper/sizes' })).not.toBeNull()
    expect(serviceDescriptor('checkouts.keeper', { name: 'Worktrees', remove: 'https://elsewhere/x', sizes: '/api/s' })).toBeNull()
    expect(serviceDescriptor('checkouts.keeper', { name: 'Worktrees', remove: '/api/../x', sizes: '/api/s' })).toBeNull()
  })

  test('a removal of a worktree names its project, branch and main; one of an unused folder needs none', () => {
    expect(checkoutRemoveParams.safeParse({ why: 'finish', folder: '/w/a', project: '/p', branch: 'space/a', main: '/p' }).success).toBe(true)
    expect(checkoutRemoveParams.safeParse({ why: 'finish', folder: '/w/a' }).success).toBe(false)
    expect(checkoutRemoveParams.safeParse({ why: 'remove', folder: '/w/a', project: '/p' }).success).toBe(false)
    expect(checkoutRemoveParams.safeParse({ why: 'unused', folder: '/w/a' }).success).toBe(true)
    expect(checkoutRemoveParams.safeParse({ why: 'agent', folder: '/w/a' }).success).toBe(false)
    expect(checkoutRemoveResult.parse({ outcome: 'kept', why: 'it has 2 untracked files' })).toEqual({ outcome: 'kept', why: 'it has 2 untracked files', branchDeleted: false, bytes: null })
  })

  test('sizes list Kehikot-made ones with their space and others with none', () => {
    const read = checkoutSizesResult.parse({ checkouts: [{ folder: '/w/a', branch: 'x', space: null, spaceName: '', bytes: 10, measuredAt: 1 }] })
    expect(read.checkouts[0]!.space).toBeNull()
  })
})

describe('2.127.0 mergedCheckout', () => {
  test('a merge commit: merged and contained', () => {
    expect(mergedCheckout({ merged: true, head: null, localHead: SHA, contained: true })).toBe(true)
  })
  test('a squash or rebase: merged and the recorded head is the local HEAD', () => {
    expect(mergedCheckout({ merged: true, head: SHA, localHead: SHA, contained: false })).toBe(true)
  })
  test('a squash with a commit made after it merged: kept', () => {
    expect(mergedCheckout({ merged: true, head: SHA, localHead: OTHER, contained: false })).toBe(false)
  })
  test('the tracker does not say merged: never, even when contained', () => {
    expect(mergedCheckout({ merged: null, head: SHA, localHead: SHA, contained: true })).toBe(false)
    expect(mergedCheckout({ merged: false, head: SHA, localHead: SHA, contained: true })).toBe(false)
  })
  test('no recorded head: only ancestry counts', () => {
    expect(mergedCheckout({ merged: true, head: null, localHead: SHA, contained: false })).toBe(false)
    /* A HEAD git could not read is no commit, and two of them are no match. */
    expect(mergedCheckout({ merged: true, head: '', localHead: '', contained: false })).toBe(false)
  })
  test('the defaults are the person’s starting settings', () => {
    expect(CHECKOUT_DEFAULTS).toEqual({ folders: 15, quietDays: 30, auto: true, waitHours: 1 })
  })
})
