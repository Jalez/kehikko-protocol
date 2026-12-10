import { describe, expect, test } from 'bun:test'

import {
  ANSWERS_MORE_METHODS,
  LIMITS,
  METHODS,
  METHOD_SINCE,
  SERVER_METHODS,
  methodParams,
  methodResults,
  missingSummaryLine,
  needsProject,
  spaceMapNodeSchema,
  spacesCreateParams,
  spacesDescribeResult,
  spacesTreeResult,
  spacesWorkLine,
  summaryRead,
  summaryRefusal,
  summaryText,
  summaryWords,
} from '../src/index.js'

const TEN = 'one two three four five six seven eight nine ten'
const ELEVEN = `${TEN} eleven`

describe('2.159.0 a space’s summary', () => {
  test('the limit is ten words', () => {
    expect(LIMITS.SPACE_SUMMARY_WORDS).toBe(10)
  })

  test('words are what is between runs of white space, and the kept text has one space between each', () => {
    expect(summaryWords('  sign in\tand\n out  ')).toEqual(['sign', 'in', 'and', 'out'])
    expect(summaryText('  sign in\tand\n out  ')).toBe('sign in and out')
  })

  test('summaryRefusal takes ten words and refuses eleven, saying the limit and the count', () => {
    expect(summaryRefusal(TEN)).toBeNull()
    const why = summaryRefusal(ELEVEN)!
    expect(why).toContain('at most 10 words')
    expect(why).toContain('11')
  })

  test('summaryRefusal refuses none, empty and not text, saying what a summary is', () => {
    for (const raw of [undefined, null, '', '   ', 42]) expect(summaryRefusal(raw)).toContain('at most 10 words')
  })

  test('summaryRefusal refuses one too long in characters', () => {
    expect(summaryRefusal('x'.repeat(LIMITS.SPACE_SUMMARY + 1))).toContain(`${LIMITS.SPACE_SUMMARY} characters`)
  })

  test('a reader takes text and anything else as none, never fatal', () => {
    expect(summaryRead(' Sign in  and out ')).toBe('Sign in and out')
    for (const raw of [undefined, null, '', 7, {}]) expect(summaryRead(raw)).toBeNull()
    expect(summaryRead(ELEVEN)).toBe(ELEVEN)
  })

  test('spaces.tree carries each node’s summary, at every depth, and an old node without one reads as null', () => {
    const read = spacesTreeResult.parse({
      tree: [
        { id: 'auth', name: 'Auth', summary: 'Who you are', children: [{ id: 'login', name: 'Login', children: [] }] },
      ],
    })
    expect(read.tree[0]!.summary).toBe('Who you are')
    expect(read.tree[0]!.children[0]!.summary).toBeNull()
    expect(spaceMapNodeSchema.parse({ id: 'x', name: 'X', summary: { bad: true } }).summary).toBeNull()
  })

  test('spaces.create takes a summary, held to the one check; a call without one still parses', () => {
    expect(spacesCreateParams.parse({ space: [], name: 'Auth', summary: ' Who  you are ' }).summary).toBe('Who you are')
    expect(spacesCreateParams.safeParse({ space: [], name: 'Auth' }).success).toBe(true)
    const over = spacesCreateParams.safeParse({ space: ['a'], name: 'Auth', summary: ELEVEN })
    expect(over.success).toBe(false)
    expect(over.error?.issues[0]?.message).toContain('at most 10 words')
  })

  test('spaces.describe is an edit of the tree under parts:set, from a page or a server naming its project', () => {
    expect(METHODS['spaces.describe']).toBe('parts:set')
    expect(METHOD_SINCE['spaces.describe']).toBe('2.159.0')
    expect(ANSWERS_MORE_METHODS as readonly string[]).toContain('spaces.describe')
    expect(SERVER_METHODS as readonly string[]).toContain('spaces.describe')
    expect(needsProject('spaces.describe')).toBe(true)
    expect(methodResults['spaces.describe']).toBe(spacesDescribeResult)
  })

  test('spaces.describe names a space at any depth, never Root, and a summary within the limit', () => {
    const params = methodParams['spaces.describe']
    for (const space of [['auth'], ['auth', 'login', 'errors']]) expect(params.safeParse({ space, summary: TEN }).success).toBe(true)
    expect(params.safeParse({ space: [], summary: TEN }).success).toBe(false)
    expect(params.safeParse({ space: ['auth'], summary: ELEVEN }).success).toBe(false)
    expect(params.safeParse({ space: ['auth'] }).success).toBe(false)
  })

  test('a no says why', () => {
    expect(spacesDescribeResult.safeParse({ outcome: 'declined' }).success).toBe(false)
    expect(spacesDescribeResult.parse({ outcome: 'changed', summary: 'Who you are' }).summary).toBe('Who you are')
  })

  test('missingSummaryLine names each sub-space with none and how to give one; null when every one has one', () => {
    const line = missingSummaryLine([
      { id: 'a', name: 'A', summary: 'Does a' },
      { id: 'b', name: 'B' },
      { id: 'c', name: 'C', summary: '  ' },
    ])!
    expect(line).toContain('B (b)')
    expect(line).toContain('C (c)')
    expect(line).not.toContain('A (a)')
    expect(line).toContain('edit_space describe')
    expect(line).toContain('at most 10 words')
    expect(missingSummaryLine([{ id: 'a', name: 'A', summary: 'Does a' }])).toBeNull()
    expect(missingSummaryLine([])).toBeNull()
  })

  test('the work line asks a new sub-space for a summary', () => {
    expect(spacesWorkLine('kehikko')).toContain('at most 10 words')
  })
})
