import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Copy, Sparkles } from 'lucide-react';
import { useCallback, useId, useState } from 'react';
import { GET_STARTED_WORDS, skillCommand } from '../../get-started.js';
import { servicesCallResult } from '../../service-calls.js';
import { startingSkills } from '../../skills.js';
import { Button } from './button.js';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from './empty.js';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from './item.js';
import { Kbd } from './kbd.js';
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
export const GET_STARTED_STYLE_ID = 'kehikot-get-started-style';
/** @deprecated 2.153.0: empty — `GetStarted` is drawn with the module's Tailwind (see `GET_STARTED_STYLE_ID`). */
export const GET_STARTED_CSS = '';
const clipboard = (text) => typeof navigator !== 'undefined' && navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject(new Error('no clipboard'));
/** What one call of `agent.tasks.start` came to, in the sentence a row shows. Pure. */
export function askSaid(answer) {
    const said = servicesCallResult.safeParse(answer);
    if (!said.success)
        return GET_STARTED_WORDS.notStarted('');
    const { outcome, why, answer: given } = said.data;
    if (outcome === 'asked')
        return GET_STARTED_WORDS.asked;
    if (outcome === 'answered') {
        const started = given?.outcome === 'started';
        return started ? GET_STARTED_WORDS.started : GET_STARTED_WORDS.notStarted(typeof given?.why === 'string' ? given.why : '');
    }
    return GET_STARTED_WORDS.notStarted(why);
}
/*
 * The container queries: `@max-[419px]/get-started:` (narrow, a row's actions go under its words) and
 * `@max-[239px]/get-started:` (tiny). `get-started` is the section's container name, so a module whose own
 * body is a container (most are) does not change what they measure. Spelled out in full in every class
 * list, never built from a constant: Tailwind finds a class only by reading it whole in the source.
 */
/** A command in a sentence, with the punctuation touching it: `(or $name)` gives `(`, `$name`, `)`. */
const COMMAND = /(\S*?[/$][A-Za-z0-9](?:[\w-]*\w)?\S*)/;
const PARTS = /^(\S*?)([/$][A-Za-z0-9](?:[\w-]*\w)?)(\S*)$/;
/**
 * The how-to sentence with each command drawn as a `Kbd`: a chip moves to the next line whole, with the
 * bracket or stop that touches it, instead of breaking at its hyphens; it wraps inside only when it is
 * wider than the line. The words are the same.
 */
function commandsAsKeys(sentence) {
    return sentence.split(COMMAND).map((part, at) => {
        const [, before = '', command = part, after = ''] = at % 2 ? (PARTS.exec(part) ?? []) : [];
        return at % 2 ? (_jsxs("span", { className: "whitespace-nowrap", children: [before, _jsx(Kbd, { className: "pointer-events-auto h-auto px-1 font-mono text-[0.7rem] whitespace-normal text-foreground [overflow-wrap:anywhere] select-all", children: command }), after] }, at)) : (part);
    });
}
function Row({ skill, agent, ask, copy, }) {
    const command = skillCommand(skill.name, agent);
    const [said, setSaid] = useState('');
    const [asking, setAsking] = useState(false);
    const onCopy = useCallback(() => {
        copy(command).then(() => setSaid(GET_STARTED_WORDS.copied), () => setSaid(GET_STARTED_WORDS.notCopied));
    }, [copy, command]);
    const onAsk = useCallback(() => {
        if (!ask || asking)
            return;
        setAsking(true);
        ask(command, GET_STARTED_WORDS.title(skill.name))
            .then(setSaid, (error) => setSaid(GET_STARTED_WORDS.notStarted(error instanceof Error ? error.message : '')))
            .finally(() => setAsking(false));
    }, [ask, asking, command, skill.name]);
    return (_jsx("li", { "data-skill": skill.name, className: "min-w-0", children: _jsxs(Item, { role: "group", "aria-label": GET_STARTED_WORDS.row(skill.summary, command), "data-row": "", variant: "outline", size: "sm", className: "min-w-0 gap-x-3 gap-y-2 bg-card px-3 text-card-foreground @max-[239px]/get-started:px-2.5 @max-[239px]/get-started:py-2", children: [_jsxs(ItemContent, { className: "min-w-0 @max-[419px]/get-started:basis-full", children: [_jsx(ItemTitle, { className: "w-auto max-w-full min-w-0", children: _jsx(Kbd, { "data-command": "", className: "pointer-events-auto h-auto max-w-full justify-start px-1.5 py-0.5 text-left font-mono text-foreground [overflow-wrap:anywhere] select-all", children: command }) }), _jsx(ItemDescription, { className: "line-clamp-none text-pretty [overflow-wrap:anywhere]", children: skill.summary })] }), _jsxs(ItemActions, { className: "flex-wrap @max-[239px]/get-started:w-full @max-[239px]/get-started:[&>button]:flex-1", children: [_jsxs(Button, { type: "button", variant: "outline", size: "sm", onClick: onCopy, "aria-label": `${GET_STARTED_WORDS.copy} ${command}`, children: [_jsx(Copy, { "aria-hidden": "true" }), GET_STARTED_WORDS.copy] }), ask ? (
                        /*
                         * `aria-disabled`, not `disabled`, while the host is asked: a disabled button drops the focus the
                         * person's press put on it, and nothing here moves focus.
                         */
                        _jsx(Button, { type: "button", size: "sm", onClick: onAsk, "aria-disabled": asking || undefined, "aria-label": `${GET_STARTED_WORDS.ask}: ${command}`, "data-ask": "", className: "aria-disabled:cursor-default aria-disabled:opacity-50", children: GET_STARTED_WORDS.ask })) : null] }), _jsx("p", { "data-said": "", role: "status", "aria-live": "polite", className: "basis-full text-xs text-muted-foreground empty:sr-only", children: said })] }) }));
}
/**
 * Draw "get started": the sentence, a row per `starts` skill, and how to run one. With no such skill it
 * is the sentence alone. Never moves focus and never scrolls; every control is a native button.
 */
export function GetStarted({ manifest, agent = null, children, request, copy = clipboard }) {
    const lede = useId();
    const skills = startingSkills(manifest);
    const mayCall = (manifest.declares?.uses ?? []).includes('services:call') && typeof request === 'function';
    const ask = useCallback(async (brief, title) => askSaid(await request('services.call', { service: 'agent.tasks', op: 'start', body: { brief, title } })), [request]);
    return (_jsx("section", { "aria-labelledby": lede, "data-get-started": "", className: "@container/get-started w-full min-w-0", children: _jsxs(Empty, { className: "mx-auto w-full max-w-xl gap-4 border p-4 md:p-4 @max-[239px]/get-started:gap-3 @max-[239px]/get-started:border-0 @max-[239px]/get-started:p-0", children: [_jsxs(EmptyHeader, { className: "max-w-md", children: [_jsx(EmptyMedia, { variant: "icon", "aria-hidden": "true", className: "@max-[239px]/get-started:hidden", children: _jsx(Sparkles, {}) }), _jsx(EmptyTitle, { id: lede, className: "text-base [overflow-wrap:anywhere] @max-[239px]/get-started:text-sm", children: children ?? GET_STARTED_WORDS.lede })] }), skills.length ? (_jsxs(EmptyContent, { className: "max-w-none items-stretch gap-3 text-left", children: [_jsx("ul", { className: "flex min-w-0 flex-col gap-2", children: skills.map((skill) => (_jsx(Row, { skill: skill, agent: agent, ask: mayCall ? ask : null, copy: copy }, skill.name))) }), _jsx(EmptyDescription, { "data-how": "", className: "text-center text-xs [overflow-wrap:anywhere]", children: commandsAsKeys(GET_STARTED_WORDS.how(agent, skills[0].name)) })] })) : null] }) }));
}
