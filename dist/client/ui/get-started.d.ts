import { type ReactElement } from 'react';
import { type ContextAgent } from '../../get-started.js';
import { type ModuleSkill } from '../../skills.js';
/**
 * 2.149.0. No blank module: the screen a module draws when it has nothing to show yet. One sentence,
 * then a row per skill that fills it (`starts` in `declares.skills`): what the skill does, the command
 * that runs it in the kehikko's agent (`context.agent`), and Copy. A module that may call services
 * (`services:call`) also gets "Ask the agent", which asks the host to start a conversation fed that
 * command — the host's own dialog asks the person every time. Built like `Cover`: one small unlayered
 * stylesheet under one class, so no module's Tailwind has to be told about this package. Fits at 380,
 * 280 and 200 pixels: the rows stack under 420. The words are `GET_STARTED_WORDS`.
 * Design notes: docs/client.md, "Get started".
 */
export declare const GET_STARTED_STYLE_ID = "kehikot-get-started-style";
export declare const GET_STARTED_CSS = "\n.kehikot-get-started{box-sizing:border-box;container-type:inline-size;width:100%;max-width:640px;margin:0 auto;padding:12px;display:flex;flex-direction:column;gap:8px;font:400 13px/1.45 ui-sans-serif,system-ui,sans-serif;color:var(--foreground,inherit)}\n.kehikot-get-started *{box-sizing:border-box}\n.kehikot-get-started>p{margin:0;color:var(--muted-foreground,oklch(0.5 0 0));overflow-wrap:anywhere}\n.dark .kehikot-get-started>p{color:var(--muted-foreground,oklch(0.62 0 0))}\n.kehikot-get-started ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}\n.kehikot-get-started [data-row]{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--border,oklch(0.85 0 0));border-radius:6px;background:var(--card,transparent);min-width:0}\n.kehikot-get-started [data-row] p{margin:0;min-width:0;overflow-wrap:anywhere}\n.kehikot-get-started [data-acts]{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}\n.kehikot-get-started code{font:500 12px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;padding:2px 6px;border-radius:4px;background:var(--muted,oklch(0.95 0 0));color:var(--foreground,inherit);user-select:all;overflow-wrap:anywhere;min-width:0;max-width:100%}\n.kehikot-get-started button{font:inherit;font-size:12px;color:var(--foreground,inherit);background:transparent;border:1px solid var(--border,currentColor);border-radius:6px;padding:2px 10px;min-height:24px;cursor:pointer;white-space:nowrap}\n.kehikot-get-started button:hover{background:var(--accent,transparent)}\n.kehikot-get-started button:focus-visible{outline:2px solid var(--ring,currentColor);outline-offset:2px}\n.kehikot-get-started button:disabled{opacity:.6;cursor:default}\n.kehikot-get-started [data-said]{font-size:12px;color:var(--muted-foreground,oklch(0.5 0 0))}\n.kehikot-get-started [data-said]:empty{display:none}\n@container (min-width:420px){.kehikot-get-started [data-row]{flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between}.kehikot-get-started [data-row]>p:first-child{flex:1 1 40%}.kehikot-get-started [data-said]{flex-basis:100%}}\n@container (max-width:240px){.kehikot-get-started{padding:6px}.kehikot-get-started [data-row]{padding:6px}.kehikot-get-started [data-acts] button{flex:1 1 auto}}\n";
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
