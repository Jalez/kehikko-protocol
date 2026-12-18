import { PRESS_PASS, PRESS_PASS_PATH, pressPassResult, type PressPassResult } from '../press-pass.js'
import { askedHosts } from './host-door.js'
import { launchHeaders, launchSecret } from './secret.js'

/**
 * 2.171.0. Ask the host whether a press pass is one it minted for the person's own press (`press-pass.ts`). Spends
 * it: a second ask says no. Null when no host answered; `{ person: false }` for a pass that is not one, or not good.
 * Node-only, like the rest of `/serve`.
 */
export async function vouchPressPass(
  pass: string,
  options: { env?: Record<string, string | undefined>; fetch?: typeof fetch; timeoutMs?: number } = {},
): Promise<PressPassResult | null> {
  if (typeof pass !== 'string' || !PRESS_PASS.test(pass)) return { person: false }
  const asked = options.fetch ?? fetch
  const env = options.env ?? process.env
  /* The launch key, as every other call to the host carries it: a host that holds its reads to the key answers. */
  const headers = launchHeaders(launchSecret(env))
  for (const origin of askedHosts(env)) {
    try {
      const response = await asked(`${origin}${PRESS_PASS_PATH}?pass=${encodeURIComponent(pass)}`, { headers, signal: AbortSignal.timeout(options.timeoutMs ?? 5000) })
      if (!response.ok) continue
      const read = pressPassResult.safeParse(await response.json())
      if (read.success) return read.data
    } catch {
      /* not this one */
    }
  }
  return null
}
