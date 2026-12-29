import { z } from './zod.js';
/**
 * 2.171.0. A person's press, proven (Jalez/kehikko#779). A module may need a third party to believe that the person,
 * not an agent, asked for something — a work queue marking a dev-server lease as the person's, outside the limit it
 * keeps for agents. A claim is not proof: an agent's shell can type any flag, and a module's page ticket is readable
 * by any program on this machine. Only the host knows a click came from its own page.
 *
 * So a host that relays a press of a module's run item from the person's own click (never an agent's `press_item`)
 * mints a one-time pass and sends it with the press (`press.pass`). The module hands it on to whoever must believe it,
 * who asks the host at `PRESS_PASS_PATH` whether it is one it minted: the host answers `person: true` once, within
 * `PRESS_PASS_MS`, with the module and item it was minted for, and `person: false` for anything else.
 */
/** A pass's spelling: 24 to 64 URL-safe characters (a host mints 24 random bytes, base64url). */
export declare const PRESS_PASS: RegExp;
/** The host's route: `GET /host/press-pass?pass=<pass>` → `pressPassResult`. Spends the pass. */
export declare const PRESS_PASS_PATH = "/host/press-pass";
/**
 * How long a pass is good for, in ms: long enough for what the press starts to reach its third party (a try installs
 * before it leases), short enough that one left lying about is soon nothing.
 */
export declare const PRESS_PASS_MS: number;
export declare const pressPassSchema: z.ZodString;
/**
 * 2.199.0. The item a pass is minted for when the host shows a module's page (`kehikot.visible` with `visible: true`):
 * the person showed it. Not an item a module may declare in its header.
 */
export declare const SHOWN_ITEM = "kehikot.shown";
/** What the host says of a pass: whether it is one it minted for the person's press, and for what. */
export declare const pressPassResult: z.ZodObject<{
    person: z.ZodBoolean;
    optionAction: z.ZodOptional<z.ZodEnum<["edit", "delete"]>>;
    value: z.ZodOptional<z.ZodString>;
    token: z.ZodOptional<z.ZodString>;
    text: z.ZodOptional<z.ZodString>;
    module: z.ZodOptional<z.ZodString>;
    item: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    person: boolean;
    value?: string | undefined;
    item?: string | undefined;
    text?: string | undefined;
    module?: string | undefined;
    token?: string | undefined;
    optionAction?: "edit" | "delete" | undefined;
}, {
    person: boolean;
    value?: string | undefined;
    item?: string | undefined;
    text?: string | undefined;
    module?: string | undefined;
    token?: string | undefined;
    optionAction?: "edit" | "delete" | undefined;
}>;
export type PressPassResult = z.infer<typeof pressPassResult>;
