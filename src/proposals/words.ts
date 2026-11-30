/**
 * Whether a quote stands in a text as the words it was, and not inside longer ones (2.115.2).
 *
 * A quote is found again as characters, and characters are found inside other words: "two agents want"
 * is in "two agents wanted". Those are not the words that were quoted, and what was proposed in their
 * place runs together with what is left of them ("one agent wantsed"). So a proposal keeps what of a
 * word stood beside its quote when it was filed (`Beside`; nothing, for a quote of whole words), and is
 * found again only where the same stands there.
 *
 * Words are Unicode's. Pure.
 */

/** What of a word stands beside a quote, on either side. `''` on both for a quote of whole words. */
export interface Beside {
  left: string
  right: string
}

/** The most of one side that is looked at, and kept. */
export const BESIDE_MOST = 200

/** A letter, a digit, an accent, a low line: what words are made of. */
const WORD = /[\p{L}\p{N}\p{M}\p{Pc}]/u
const MARK = /\p{M}/u
const NUMBER = /\p{N}/u
const REGION = /\p{Regional_Indicator}/u
const SPACE = /\s/u
/** Nothing one sees, between two parts of a word or of a sign: zero-width joiners, a soft hyphen. */
const UNSEEN = /[\u00ad\u200c\u200d\u2060]/u
/** A skin tone, which is part of the sign before it. */
const TONE = /\p{Emoji_Modifier}/u
/** Inside a word when there is one on both sides of it: well-known, don’t. */
const LINK = /[-'’‐\u2011]/u
/** Inside a number: 1.5, 1,000. */
const POINT = /[.,]/u
/**
 * Scripts that put no space between words, where a run of letters is a sentence. Where a word ends
 * cannot be told without a dictionary, so there the one letter beside the quote is kept.
 */
const SPACELESS = /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Bopomofo}\p{scx=Thai}\p{scx=Lao}\p{scx=Khmer}\p{scx=Myanmar}\p{scx=Tibetan}]/u

const is = (kind: RegExp, one: string): boolean => one !== '' && kind.test(one)

/** The character (code point) that starts here, and the one that ends here. `''` past either end. */
const after = (text: string, at: number): string => (at >= text.length ? '' : String.fromCodePoint(text.codePointAt(at)!))
function before(text: string, at: number): string {
  if (at <= 0) return ''
  if (at > 1) {
    const pair = text.codePointAt(at - 2)!
    if (pair > 0xffff) return String.fromCodePoint(pair)
  }
  return text.charAt(at - 1)
}

/** Whether the text runs on as one word across this place. */
function runsOn(text: string, at: number): boolean {
  if (at <= 0 || at >= text.length) return false
  /* Inside one character. */
  if (text.codePointAt(at - 1)! > 0xffff) return true
  const l = before(text, at)
  const r = after(text, at)
  if (is(MARK, r) || is(TONE, r) || is(UNSEEN, r)) return !is(SPACE, l)
  if (is(UNSEEN, l)) return !is(SPACE, r)
  if (is(REGION, l) && is(REGION, r)) return true
  if (is(WORD, l) && is(WORD, r)) return is(SPACELESS, l) === is(SPACELESS, r)
  if (is(LINK, r) && is(WORD, l)) return is(WORD, after(text, at + r.length))
  if (is(LINK, l) && is(WORD, r)) return is(WORD, before(text, at - l.length))
  if (is(POINT, r) && is(NUMBER, l)) return is(NUMBER, after(text, at + r.length))
  if (is(POINT, l) && is(NUMBER, r)) return is(NUMBER, before(text, at - l.length))
  return false
}

/** Of a script without spaces, where one letter (with its marks) is all that is looked at. */
const alone = (one: string): boolean => is(SPACELESS, one) && is(WORD, one)

/** What of a word stands beside this stretch of a text. */
export function besideAt(text: string, from: number, to: number): Beside {
  let end = to
  while (end - to < BESIDE_MOST && runsOn(text, end)) {
    const next = after(text, end)
    end += text.codePointAt(end - 1)! > 0xffff ? 1 : next.length
    if (alone(next) && !is(MARK, after(text, end))) break
  }
  let start = from
  while (from - start < BESIDE_MOST && runsOn(text, start)) {
    const last = before(text, start)
    start -= text.codePointAt(start - 1)! > 0xffff ? 1 : last.length
    if (alone(last) && !is(MARK, last)) break
  }
  return { left: text.slice(start, from), right: text.slice(to, end) }
}

/** What a proposal kept, or null for one that kept nothing: filed before 2.115.2, or not a `Beside`. */
export function keptBeside(value: unknown): Beside | null {
  if (!value || typeof value !== 'object') return null
  const { left, right } = value as Partial<Beside>
  return typeof left === 'string' && typeof right === 'string' ? { left, right } : null
}

/** Nothing, or one letter of a script without spaces: what stands beside a quote of which nothing was kept. */
const wholeAsFar = (side: string): boolean => [...side].every((one, i) => (i === 0 ? alone(one) && !is(MARK, one) : is(MARK, one)))

/**
 * Whether what stands beside a quote now is what stood there when it was filed. With nothing kept it has
 * to stand whole, as nearly every quote does: whether it always ended inside a word cannot be told.
 */
export function sameBeside(now: Beside, kept: Beside | null): boolean {
  return kept ? now.left === kept.left && now.right === kept.right : wholeAsFar(now.left) && wholeAsFar(now.right)
}

/** Whether a quote begins or ends inside a word, as far as that can be told. */
export const insideWord = (beside: Beside): boolean => !wholeAsFar(beside.left) || !wholeAsFar(beside.right)

/** The word at the end of a quote that is the matter, as it now reads: for a sentence. */
export function wordAt(text: string, from: number, to: number, kept: Beside | null): string {
  const now = besideAt(text, from, to)
  const right = kept ? now.right !== kept.right : !wholeAsFar(now.right)
  const quote = text.slice(from, to)
  const own = right ? (/\S{1,40}$/u.exec(quote)?.[0] ?? '') + now.right : now.left + (/^\S{1,40}/u.exec(quote)?.[0] ?? '')
  const word = [...own.trim()]
  return word.length <= 60 ? word.join('') : right ? `…${word.slice(-59).join('')}` : `${word.slice(0, 59).join('')}…`
}
