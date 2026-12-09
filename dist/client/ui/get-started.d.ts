import { type ReactElement } from 'react';
import { type ContextAgent } from '../../get-started.js';
import { type ModuleSkill } from '../../skills.js';
/**
 * 2.149.0. No blank module: the screen a module draws when it has nothing to show yet. One sentence,
 * then a row per skill that fills it (`starts` in `declares.skills`): what the skill does, the command
 * that runs it in the kehikko's agent (`context.agent`), and Copy. A module that may call services
 * (`services:call`) also gets "Ask the agent", which asks the host to start a conversation fed that
 * command — the host's own dialog asks the person every time. The words are `GET_STARTED_WORDS`.
 *
 * 2.153.0: drawn with shadcn/ui's own pieces — `Empty` for the panel, an outline `Item` per skill, `Kbd`
 * for the command and `Button` (outline, sm) for Copy — in the module's theme tokens and nothing else,
 * so it is the module's look in light and dark. Like every component here, the module's Tailwind reads
 * this package as a source (`@source`). The layout answers its OWN width, never the viewport's: the
 * section is a named container (`get-started`) and every responsive class is a container query on it.
 * Under 420 px a row's actions go under its words; under 240 px the icon and the panel's own border go
 * and each button takes the row's width. A command wraps anywhere, so nothing overflows at 380, 280 or
 * 200 px; in the how-to sentence a command is a `Kbd` too, so it moves to the next line whole.
 * Design notes: docs/client.md, "Get started".
 */
/**
 * @deprecated 2.153.0: `GetStarted` no longer adds a stylesheet; it is drawn with the module's Tailwind.
 * Kept so 2.x stays additive; nothing reads it, and it goes at the next major.
 */
export declare const GET_STARTED_STYLE_ID = "kehikot-get-started-style";
/** @deprecated 2.153.0: empty — `GetStarted` is drawn with the module's Tailwind (see `GET_STARTED_STYLE_ID`). */
export declare const GET_STARTED_CSS = "";
/** The least of a manifest `GetStarted` reads: its skills, and whether it may call services. */
export interface GetStartedManifest {
    declares?: {
        skills?: readonly ModuleSkill[] | null;
        uses?: readonly string[] | null;
    } | null;
}
export interface GetStartedProps {
    /** The module's own manifest, as built: its `starts` skills are the rows; `services:call` in `uses` offers "Ask the agent". */
    manifest: GetStartedManifest;
    /** `context.agent`, as the host told it; absent or null shows both spellings. */
    agent?: ContextAgent | null;
    /** The one sentence above the rows, when the module has a better one than "Nothing here yet." */
    children?: string;
    /**
     * How the page asks the host (`useHost().request`). Without it there is no "Ask the agent", whatever
     * the manifest says. Called only from the person's press, which is what the host requires.
     */
    request?: (method: string, params: Record<string, unknown>) => Promise<unknown>;
    /** Puts text on the clipboard. Default: `navigator.clipboard.writeText`. */
    copy?: (text: string) => Promise<void>;
}
/** What one call of `agent.tasks.start` came to, in the sentence a row shows. Pure. */
export declare function askSaid(answer: unknown): string;
/**
 * Draw "get started": the sentence, a row per `starts` skill, and how to run one. With no such skill it
 * is the sentence alone. Never moves focus and never scrolls; every control is a native button.
 */
export declare function GetStarted({ manifest, agent, children, request, copy }: GetStartedProps): ReactElement;
