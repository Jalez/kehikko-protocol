import { LIMITS } from './limits.js'

/* Text somebody else wrote, as a person is shown it. Apart from what uses it (`service-calls.ts`, `page-window.ts`, `services.ts`), which import one another. */

/**
 * Text somebody else wrote as a person is shown it and as it is sent on: the same text. Line breaks and
 * tabs stay; what is not seen but is read (control characters, marks that turn the reading direction
 * round, tag characters, zero-width spaces, halves of characters) is taken out. The joiners that scripts
 * and emoji need stay.
 */
export function plainWords(text: string): string {
  return text
    .replace(/\r\n?|[\x85\u2028\u2029]/g, '\n')
    .replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f\xad\u061c\u180e\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff\ufff9-\ufffb]/g, '')
    .replace(/[\u{e0000}-\u{e0fff}]/gu, '')
    .replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '')
}

/** A sentence somebody else wrote, as a `why`: one line, seen as it is read, not over `LIMITS.REASON`. */
export function whySaid(text: unknown, otherwise: string): string {
  const said = typeof text === 'string' ? plainWords(text).replace(/\s+/g, ' ').trim() : ''
  const chosen = said || otherwise
  return chosen.length <= LIMITS.REASON ? chosen : `${plainWords(chosen.slice(0, LIMITS.REASON - 1))}…`
}
