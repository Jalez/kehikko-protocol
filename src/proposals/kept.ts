import { hunksOf } from './diff.js'

/**
 * What a proposal takes out of the text around its words, and whether a later version of it takes out
 * text the earlier one left alone (2.115.0). From Paper's `kept.ts` (kehikko-paper#90), for any text:
 * prose, markdown, a list, markup, code. Pure: strings in, strings out, no filesystem and no DOM.
 *
 * A proposal is a whole passage and what replaces it, and is drawn as the words that differ. An agent
 * that takes the drawn words for the proposal, and files it again with only those, deletes the rest of
 * the passage. `lostBetween` is what that filing is refused with, `droppedWords` the same question for
 * a rewrite of a whole text, and `changeSaid` the change in lines, as every answer to an agent says it.
 */

interface Token {
  text: string
  /** Where it is in its string. */
  at: number
  /** A line break between two lines of running prose, which re-wrapping may move: never counted as lost. */
  soft?: boolean
}

/** Scripts written without spaces between words: one character is one token, so that part of a sentence going is seen. */
const UNSPACED = String.raw`\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}`
const TOKENS = new RegExp(String.raw`\\(?:[a-zA-Z@]+\*?|[^a-zA-Z@\s])|\n|[^\S\n]+|[${UNSPACED}]\p{M}*|(?:(?![${UNSPACED}])[\p{L}\p{N}_])(?:(?![${UNSPACED}])[\p{L}\p{N}\p{M}_])*|.`, 'gsu')
const WORD = /^[\p{L}\p{N}_]/u
/** Markup is never reworded: one of these that went is a deletion, whatever came. */
const MARKUP = /^[\\{}[\]<>&$%^~#|`*\n]/

/** A prose line long enough to have been wrapped; a shorter one ended where somebody ended it. */
const WRAPPED = 40

/**
 * Whether the break between two lines is only where prose was wrapped. A blank line, a list item, a
 * heading, a table row, an indented line, a fence, a comment, a hard break: those breaks mean something.
 */
function wraps(before: string, after: string): boolean {
  if (before.length < WRAPPED || !/^[\p{L}\p{N}"'“‘(]/u.test(before) || /^\d+[.)]\s/.test(before)) return false
  if (/ {2}$|\\$/.test(before) || /[%#]|\/\//.test(before)) return false
  return /^[\p{L}\p{N}"'“‘(]/u.test(after) && !/^\d+[.)]\s/.test(after)
}

/** A text in the units two versions are compared in: words, control sequences, single marks, line breaks. Other white space is left out. */
function tokensOf(text: string): Token[] {
  const lines = text.split('\n')
  const out: Token[] = []
  let line = 0
  for (const found of text.matchAll(TOKENS)) {
    const piece = found[0]
    if (piece === '\n') {
      const before = lines[line] ?? ''
      const after = lines[line + 1] ?? ''
      line++
      out.push({ text: '\n', at: found.index, ...(wraps(before.replace(/\r$/, ''), after) ? { soft: true } : {}) })
      continue
    }
    if (/^\s+$/.test(piece)) continue
    out.push({ text: piece, at: found.index })
  }
  return out
}

/** Above this many pairs a stretch is cut at the tokens both sides hold once, and each piece compared by itself. */
const MAX_CELLS = 4_000_000

/** The tokens that occur once in each stretch, in an order both sides share. */
function anchors(a: readonly string[], b: readonly string[], a0: number, a1: number, b0: number, b1: number): [number, number][] {
  const once = (list: readonly string[], from: number, to: number) => {
    const at = new Map<string, number>()
    for (let i = from; i < to; i++) at.set(list[i]!, at.has(list[i]!) ? -1 : i)
    return at
  }
  const inB = once(b, b0, b1)
  const both = [...once(a, a0, a1)].flatMap(([token, i]): [number, number][] => {
    const j = inB.get(token) ?? -1
    return i >= 0 && j >= 0 ? [[i, j]] : []
  })
  both.sort((x, y) => x[0] - y[0])
  /* The longest increasing run of `b` positions. */
  const ends: number[] = []
  const back = new Array<number>(both.length).fill(-1)
  for (let i = 0; i < both.length; i++) {
    let lo = 0
    let hi = ends.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (both[ends[mid]!]![1] < both[i]![1]) lo = mid + 1
      else hi = mid
    }
    back[i] = lo ? ends[lo - 1]! : -1
    ends[lo] = i
  }
  const out: [number, number][] = []
  for (let i = ends.length ? ends[ends.length - 1]! : -1; i >= 0; i = back[i]!) out.push(both[i]!)
  return out.reverse()
}

/**
 * The longest run of tokens two sides share, in order, as pairs of indexes. `heavy` tokens of `a` are
 * matched before any number of others, so that a token which has to stay is only called lost when no
 * reading of the two keeps it. Texts too long for that are cut at shared landmarks first; a stretch
 * with none is taken as not shared, which errs on the side of asking.
 */
function align(a: readonly string[], b: readonly string[], heavy?: readonly boolean[]): [number, number][] {
  const pairs: [number, number][] = []
  const within = (a0: number, a1: number, b0: number, b1: number): void => {
    while (a0 < a1 && b0 < b1 && a[a0] === b[b0]) pairs.push([a0++, b0++])
    const tail: [number, number][] = []
    while (a1 > a0 && b1 > b0 && a[a1 - 1] === b[b1 - 1]) tail.push([--a1, --b1])
    const n = a1 - a0
    const m = b1 - b0
    if (n && m) {
      if (n * m > MAX_CELLS) {
        let i = a0
        let j = b0
        const cuts = anchors(a, b, a0, a1, b0, b1)
        for (const [x, y] of cuts) {
          within(i, x, j, y)
          pairs.push([x, y])
          i = x + 1
          j = y + 1
        }
        if (cuts.length) within(i, a1, j, b1)
      } else {
        const cols = m + 1
        const most = Math.min(n, m) + 1
        const table = new Float64Array((n + 1) * cols)
        for (let i = n - 1; i >= 0; i--) {
          const weight = heavy?.[a0 + i] ? most : 1
          for (let j = m - 1; j >= 0; j--) {
            const skip = Math.max(table[(i + 1) * cols + j]!, table[i * cols + j + 1]!)
            table[i * cols + j] = a[a0 + i] === b[b0 + j] ? Math.max(skip, weight + table[(i + 1) * cols + j + 1]!) : skip
          }
        }
        for (let i = 0, j = 0; i < n && j < m; ) {
          const here = table[i * cols + j]!
          if (here === table[(i + 1) * cols + j]!) i++
          else if (here === table[i * cols + j + 1]!) j++
          else pairs.push([a0 + i++, b0 + j++])
        }
      }
    }
    for (const one of tail.reverse()) pairs.push(one)
  }
  within(0, a.length, 0, b.length)
  return pairs
}

const words = (tokens: readonly Token[]) => tokens.map((one) => one.text)

/** The stretches of `text` whose tokens are picked, each as it is written there. */
function stretches(text: string, tokens: readonly Token[], picked: (i: number) => boolean): string[] {
  const out: string[] = []
  for (let i = 0; i < tokens.length; i++) {
    if (!picked(i)) continue
    let last = i
    while (last + 1 < tokens.length && picked(last + 1)) last++
    out.push(text.slice(tokens[i]!.at, tokens[last]!.at + tokens[last]!.text.length))
    i = last
  }
  return out
}

/** The words and markup of `before` that `after` does not have, each stretch as written. */
export function removedFrom(before: string, after: string): string[] {
  const a = tokensOf(before)
  const stays = new Set(align(words(a), words(tokensOf(after))).map(([i]) => i))
  return stretches(before, a, (i) => !stays.has(i) && !a[i]!.soft)
}

/** What a later version of a proposal takes out of the text that the version before it left there. */
export interface Lost {
  /** Each stretch, as it is written in the text. */
  text: string[]
  /** Part of it went with less put in its place than was taken, or was markup: a deletion rather than a rewording. */
  shrinks: boolean
}

/**
 * What `later` takes out of `base` that `earlier` left there, or null when it takes nothing. What the
 * earlier version ADDED may go: it was never in the text. What it already removed may stay removed.
 * Re-wrapping prose loses nothing; a break that ends a paragraph, an item, a row does.
 */
export function lostBetween(base: string, earlier: string, later: string): Lost | null {
  const was = tokensOf(base)
  const first = tokensOf(earlier)
  const now = tokensOf(later)
  /* Which tokens of the EARLIER version are the text's own, and of which of its tokens. */
  const own = new Map(align(words(was), words(first)).flatMap(([i, j]): [number, number][] => (was[i]!.soft || first[j]!.soft ? [] : [[j, i]])))
  const matched = align(words(first), words(now), first.map((_, j) => own.has(j)))
  const stays = new Set(matched.map(([j]) => j))
  const gone = new Set([...own].filter(([j]) => !stays.has(j)).map(([, i]) => i))
  if (!gone.size) return null
  let shrinks = false
  let j0 = 0
  let k0 = 0
  for (const [j, k] of [...matched, [first.length, now.length] as [number, number]]) {
    let went = 0
    for (let at = j0; at < j; at++) {
      if (!own.has(at)) continue
      went++
      if (MARKUP.test(first[at]!.text)) shrinks = true
    }
    let came = 0
    for (let at = k0; at < k; at++) if (now[at]!.text !== '\n') came++
    if (went > came) shrinks = true
    j0 = j + 1
    k0 = k + 1
  }
  return { text: stretches(base, was, (i) => gone.has(i)), shrinks }
}

/** How many words of `before` go in `after` with nothing in their place, how many go and come in all, and how many `before` has. */
export function droppedWords(before: string, after: string): { dropped: number; went: number; came: number; of: number } {
  const a = tokensOf(before)
  const b = tokensOf(after)
  const count = (tokens: readonly Token[], from: number, to: number) => {
    let n = 0
    for (let i = from; i < to; i++) if (WORD.test(tokens[i]!.text)) n++
    return n
  }
  let dropped = 0
  let wentAll = 0
  let cameAll = 0
  let i0 = 0
  let j0 = 0
  for (const [i, j] of [...align(words(a), words(b)), [a.length, b.length] as [number, number]]) {
    const went = count(a, i0, i)
    const came = count(b, j0, j)
    dropped += Math.max(0, went - came)
    wentAll += went
    cameAll += came
    i0 = i + 1
    j0 = j + 1
  }
  return { dropped, went: wentAll, came: cameAll, of: count(a, 0, a.length) }
}

/** A rewrite of a whole text may drop this many words, or this share of them when that is more, before it has to say it deletes. */
export const WHOLE_DROPS_MOST = { words: 10, share: 0.05 } as const

/** Whether replacing `before` by `after` drops more than `WHOLE_DROPS_MOST` without saying so. */
export function dropsMuch(before: string, after: string, size = droppedWords(before, after)): boolean {
  const { dropped, of } = size
  return dropped > Math.max(WHOLE_DROPS_MOST.words, of * WHOLE_DROPS_MOST.share)
}

/** As much of a change as one answer prints; `read_proposal` has both texts whole. */
export const CHANGE_SAID_MOST = 12_000

const clipped = (text: string): string => (text.length <= CHANGE_SAID_MOST ? text : `${text.slice(0, CHANGE_SAID_MOST)}\n… ${(text.length - CHANGE_SAID_MOST).toLocaleString('en')} more characters, not shown here.`)

/** Stretches of text named one by one, as JSON strings, so that a line break in one is a line break and not the end of it. */
export const stretchesSaid = (text: readonly string[]): string => clipped(text.map((one) => JSON.stringify(one)).join(', '))

/**
 * A change as an agent reads it back: the lines that go (`-`), the lines that come (`+`), then
 * everything removed named by itself, so that a deletion is not something to be found by comparing.
 */
export function changeSaid(file: string, before: string, after: string): string {
  const out: string[] = []
  for (const one of hunksOf(before, after)) {
    /* Whole lines: the hunk widened to the lines it stands in, on both sides by the same shared words. */
    const from = before.lastIndexOf('\n', one.oldFrom - 1) + 1
    const end = before.indexOf('\n', one.oldTo)
    const lead = before.slice(one.oldFrom === 0 ? 0 : from, one.oldFrom)
    const tail = before.slice(one.oldTo, end === -1 ? before.length : end)
    const goes = `${lead}${one.oldText}${tail}`.split('\n')
    const comes = `${lead}${one.newText}${tail}`.split('\n')
    while (goes.length && comes.length && goes[0] === comes[0]) (goes.shift(), comes.shift())
    while (goes.length && comes.length && goes[goes.length - 1] === comes[comes.length - 1]) (goes.pop(), comes.pop())
    out.push(...goes.map((line) => `- ${line}`), ...comes.map((line) => `+ ${line}`))
  }
  const removed = removedFrom(before, after)
  return [
    `The change to ${file} (- goes, + comes):`,
    clipped(out.length ? out.join('\n') : '(no line differs)'),
    removed.length ? `Removed: ${stretchesSaid(removed)}` : 'Removed: nothing.',
  ].join('\n')
}
