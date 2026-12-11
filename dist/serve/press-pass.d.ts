import { type PressPassResult } from '../press-pass.js';
/**
 * 2.170.0. Ask the host whether a press pass is one it minted for the person's own press (`press-pass.ts`). Spends
 * it: a second ask says no. Null when no host answered; `{ person: false }` for a pass that is not one, or not good.
 * Node-only, like the rest of `/serve`.
 */
export declare function vouchPressPass(pass: string, options?: {
    env?: Record<string, string | undefined>;
    fetch?: typeof fetch;
    timeoutMs?: number;
}): Promise<PressPassResult | null>;
