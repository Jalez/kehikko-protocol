import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Fragment, useEffect, useRef, useState } from 'react';
import { HEADER_MENUS, HEADER_MENU_NAMES, optionSections } from '../header.js';
/**
 * Whether the page draws its own header control. The rule, written once:
 * - nobody frames the page (`unhosted`): yes;
 * - still waiting for a greeting (`listening`, at most `GREETING_GRACE_MS`): not yet — a framed page
 *   would flash it, and an unframed one turns `unhosted` within the grace;
 * - the host said whether it draws the header: the opposite of what it said;
 * - the host said nothing (before 1.4.0): until its first header press, which only a host that draws
 *   the header sends. Kept for the page's life, not across loads.
 */
export function headerFallbackShows(host) {
    if (host.where === 'unhosted')
        return true;
    if (host.where !== 'hosted')
        return false;
    return !(host.drawsHeader ?? host.headerPressed === true);
}
const TITLES = { view: 'View', go: 'Go', run: 'Run' };
/** More options than this are a select rather than a row each. */
export const HEADER_FALLBACK_INLINE = 4;
const ROW = 'hover:bg-accent flex w-full min-w-0 items-center gap-1.5 rounded px-1.5 py-0.5 text-left disabled:opacity-50';
const HEADING = 'text-muted-foreground truncate px-1.5 pt-0.5 text-[0.65rem]';
function join(...names) {
    return names.filter(Boolean).join(' ');
}
export function HeaderFallback({ host, items, onPress, align = 'right', className }) {
    const [open, setOpen] = useState(false);
    const [armed, setArmed] = useState(null);
    const box = useRef(null);
    const shows = headerFallbackShows(host) && items.length > 0;
    useEffect(() => {
        if (!open) {
            setArmed(null);
            return;
        }
        const away = (event) => {
            if (box.current && event.target instanceof Node && box.current.contains(event.target))
                return;
            setOpen(false);
        };
        const key = (event) => {
            if (event.key === 'Escape')
                setOpen(false);
        };
        window.addEventListener('pointerdown', away, true);
        window.addEventListener('keydown', key);
        window.addEventListener('blur', away);
        return () => {
            window.removeEventListener('pointerdown', away, true);
            window.removeEventListener('keydown', key);
            window.removeEventListener('blur', away);
        };
    }, [open]);
    /* Hidden while open (a host greeted, or pressed): closed, so it does not come back open. */
    useEffect(() => {
        if (!shows)
            setOpen(false);
    }, [shows]);
    if (!shows)
        return null;
    const busy = items.some((item) => item.kind === 'run' && item.state === 'busy');
    const failed = !busy && items.some((item) => item.kind === 'run' && item.state === 'failed');
    return (_jsxs("div", { ref: box, className: join('z-40 text-[0.72rem] whitespace-normal', className), "data-header-fallback": true, children: [_jsxs("button", { type: "button", "aria-label": `Menu${busy ? ' — running' : failed ? ' — the last run failed' : ''}`, "aria-expanded": open, "aria-haspopup": "menu", title: "View, go and run", className: join(
                /* As tall as a line of the words it stands among, so the line is no taller for it. */
                'bg-background/90 hover:bg-accent relative flex h-4 w-5 items-center justify-center rounded border leading-none', failed && 'text-destructive'), onClick: () => setOpen((was) => !was), children: ["\u22EF", busy || failed ? (_jsx("span", { className: join('absolute -top-0.5 -right-0.5 size-1.5 rounded-full', failed ? 'bg-destructive' : 'bg-foreground animate-pulse'), "aria-hidden": true })) : null] }), open && (_jsx("div", { role: "menu", className: join('bg-background absolute top-full mt-0.5 max-h-[80cqh] w-56 max-w-[calc(100cqw-1rem)] overflow-auto rounded border p-1 shadow-md', align === 'right' ? 'right-0' : 'left-0'), children: HEADER_MENU_NAMES.map((menu) => {
                    const mine = items.filter((item) => HEADER_MENUS[item.kind] === menu);
                    if (!mine.length)
                        return null;
                    return (_jsxs("div", { role: "group", "aria-label": TITLES[menu], className: "border-b py-0.5 last:border-b-0", children: [_jsx("p", { className: "text-muted-foreground px-1.5 text-[0.65rem]", children: TITLES[menu] }), grouped(mine).map((item, at, all) => (_jsxs(Fragment, { children: [item.group && item.group !== all[at - 1]?.group ? (_jsx("p", { className: HEADING, "data-group": item.group, children: item.group })) : null, _jsx(Rows, { item: item, armed: armed === item.id, onArm: setArmed, onPress: (press, stay) => {
                                            setArmed(null);
                                            if (!stay)
                                                setOpen(false);
                                            void onPress(press);
                                        } })] }, item.id)))] }, menu));
                }) }))] }));
}
/** Items naming the same group drawn together, in the order the first of each group came (as the host does). */
function grouped(items) {
    const groups = [];
    for (const item of items) {
        const name = item.group ?? null;
        const group = groups.find((one) => one.name === name);
        if (group)
            group.items.push(item);
        else
            groups.push({ name, items: [item] });
    }
    return groups.flatMap((group) => group.items);
}
function Rows({ item, armed, onArm, onPress, }) {
    const hint = item.shortcut ? _jsx("span", { className: "text-muted-foreground shrink-0 text-[0.65rem]", children: item.shortcut }) : null;
    if (item.kind === 'toggle') {
        return (_jsxs("button", { type: "button", role: "menuitemcheckbox", "aria-checked": item.checked, className: ROW, "data-item": item.id, onClick: () => onPress({ item: item.id, value: !item.checked }, true), children: [_jsx("span", { className: "w-3 shrink-0", children: item.checked ? '✓' : '' }), _jsx("span", { className: "min-w-0 flex-1 truncate", children: item.label }), hint] }));
    }
    if (item.kind === 'run') {
        const busy = item.state === 'busy';
        return (_jsxs("button", { type: "button", role: "menuitem", className: join(ROW, armed && 'text-destructive'), "data-item": item.id, disabled: busy || Boolean(item.disabled), title: item.disabled ?? undefined, onClick: () => {
                if (item.confirm && !armed)
                    onArm(item.id);
                else
                    onPress({ item: item.id });
            }, children: [_jsx("span", { className: "min-w-0 flex-1 truncate", children: armed ? 'Press again to confirm' : busy ? `${item.label}…` : item.label }), item.result && !armed ? (_jsx("span", { className: join('max-w-28 shrink-0 truncate text-[0.65rem]', item.state === 'failed' ? 'text-destructive' : 'text-muted-foreground'), title: item.result, children: item.result })) : null, hint] }));
    }
    const on = item.kind === 'switch' ? item.value : null;
    if (item.options.length > HEADER_FALLBACK_INLINE) {
        return (_jsxs("label", { className: "flex min-w-0 items-center gap-1.5 px-1.5 py-0.5", children: [_jsx("span", { className: "text-muted-foreground max-w-[45%] shrink-0 truncate", title: item.label, children: item.label }), _jsxs("select", { className: "border-input bg-background min-w-0 flex-1 rounded border px-1 py-0.5", "aria-label": item.label, "data-item": item.id, value: on ?? '', onChange: (event) => event.target.value && onPress({ item: item.id, value: event.target.value }, item.kind === 'switch'), children: [on === null && _jsx("option", { value: "", children: "\u2026" }), optionSections(item.options).map((section, at) => {
                            const options = section.options.map((option) => (_jsx("option", { value: option.id, children: option.label }, option.id)));
                            return section.group ? (_jsx("optgroup", { label: section.group, children: options }, `${at}:${section.group}`)) : (_jsx(Fragment, { children: options }, `${at}:`));
                        })] })] }));
    }
    return (_jsxs(_Fragment, { children: [_jsx("p", { className: HEADING, title: item.label, children: item.label }), optionSections(item.options).map((section, at) => (_jsxs(Fragment, { children: [section.group ? (_jsx("p", { className: join(HEADING, 'pl-5'), "data-group": section.group, children: section.group })) : null, section.options.map((option) => (_jsxs("button", { type: "button", role: on === null ? 'menuitem' : 'menuitemradio', "aria-checked": on === null ? undefined : option.id === on, className: ROW, "data-item": item.id, "data-option": option.id, title: option.detail, onClick: () => onPress({ item: item.id, value: option.id }, item.kind === 'switch'), children: [on !== null && _jsx("span", { className: "w-3 shrink-0", children: option.id === on ? '✓' : '' }), _jsx("span", { className: "min-w-0 flex-1 truncate", children: option.label })] }, option.id)))] }, `${at}:${section.group ?? ''}`)))] }));
}
