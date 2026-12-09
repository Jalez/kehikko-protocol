import { BUILD_ELEMENT } from '../build.js';
import { MESSAGE } from '../constants.js';
import { LIMITS } from '../limits.js';
import { BACKGROUND_ATTR, BACKGROUND_CSS, BACKGROUND_KEY, BACKGROUND_PARAM, NO_MESSAGE, PAGE_ERRORS_GLOBAL, PAGE_ERRORS_MAX, STACK_LINES, ORIGINS_ELEMENT, PAGE_BACKGROUND, ROOT_ELEMENT, THEME_KEY, THEME_PARAM, TICKET_ELEMENT } from '../page.js';
const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** JSON that cannot close the script element it is printed into. */
const island = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
/** Only what a colour needs; anything else would be CSS written by whoever set the option. */
const colour = (value, fallback) => value && /^[#(),.%\/\sA-Za-z0-9-]+$/.test(value) ? value : fallback;
/**
 * What a framed page paints when nothing has told it a theme: the host's own default, which is
 * dark whatever the system prefers. Leaving the frame unpainted is not an option — measured in
 * WebKit, a framed document that has started loading its modules is an opaque white rectangle.
 */
export const FRAMED_DEFAULT_THEME = 'dark';
/** The blocking script. It cannot import, so the names it needs are written into it; nothing in it throws. */
export function themeScript() {
    return ('(function(){var d=document.documentElement,t=null;'
        + `try{var q=new URLSearchParams(location.search).get(${island(THEME_PARAM)});if(q==="dark"||q==="light")t=q}catch(e){}`
        + `if(!t)try{var s=localStorage.getItem(${island(THEME_KEY)});if(s==="dark"||s==="light")t=s}catch(e){}`
        + `if(!t){var framed=true;try{framed=window.parent!==window}catch(e){}t=${island(FRAMED_DEFAULT_THEME)};`
        + 'if(!framed)try{t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}catch(e){t="light"}}'
        + 'if(t){d.classList.remove(t==="dark"?"light":"dark");d.classList.add(t)}'
        /* 2.82.0. The container's background: `?background=`, else what the host said last time — only
           in a frame, since a page opened on its own has no canvas to show through. */
        + `var b=null;try{var p=new URLSearchParams(location.search).get(${island(BACKGROUND_PARAM)});if(p==="none"||p==="card")b=p}catch(e){}`
        + `if(!b)try{if(window.parent!==window){var r=localStorage.getItem(${island(BACKGROUND_KEY)});if(r==="none"||r==="card")b=r}}catch(e){}`
        + `if(b)d.setAttribute(${island(BACKGROUND_ATTR)},b);`
        + 'if(t)d.style.colorScheme=t;'
        + '})()');
}
/**
 * The page's first word about failing (2.59.0), as one blocking script ahead of everything else: it
 * keeps every uncaught error and unhandled rejection (at most `PAGE_ERRORS_MAX` different ones, as
 * `kehikot.page.error`), and when the frame's parent greets the page it says them — so a page whose
 * own scripts never ran (an import that does not link, a bundle that threw before the client was
 * imported) still tells its host why it is not answering. The client takes over when it loads
 * (`errors.ts`): it reads `list` and sets `off`. It cannot import, so the names it needs are written
 * into it; nothing in it throws.
 */
export function errorsScript() {
    const most = (n) => String(n);
    return (`(function(){var w=window;if(w[${island(PAGE_ERRORS_GLOBAL)}])return;var g={list:[],off:false},to=null;w[${island(PAGE_ERRORS_GLOBAL)}]=g;`
        + 'function post(m){if(to)try{to.s.postMessage(m,to.o)}catch(e){}}'
        + 'function add(where,err,fallback){if(g.off)return;try{var msg="",stack="";'
        + 'if(err&&typeof err==="object"){msg=(err.name&&err.message?err.name+": ":"")+(err.message||err.name||"");stack=typeof err.stack==="string"?err.stack:""}'
        + 'else if(err!=null&&err!=="")msg=String(err);'
        + `if(!msg)msg=fallback||${island(NO_MESSAGE)};msg=msg.slice(0,${most(LIMITS.PAGE_ERROR_MESSAGE)});`
        + `stack=stack.split("\\n").slice(0,${most(STACK_LINES)}).join("\\n").slice(0,${most(LIMITS.PAGE_ERROR_STACK)});`
        + 'for(var i=0;i<g.list.length;i++)if(g.list[i].message===msg&&g.list[i].where===where)return;'
        + `if(g.list.length>=${most(PAGE_ERRORS_MAX)})return;var m={type:${island(MESSAGE.PAGE_ERROR)},message:msg,where:where,stack:stack};g.list.push(m);post(m)}catch(e){}}`
        + 'w.addEventListener("error",function(e){add("error",e.error,(e.message||"")+(e.filename?" ("+e.filename+":"+e.lineno+")":""))});'
        + 'w.addEventListener("unhandledrejection",function(e){add("rejection",e.reason,"A promise was rejected with nothing.")});'
        + `w.addEventListener("message",function(e){if(g.off)return;var d=e.data;if(!d||d.type!==${island(MESSAGE.HELLO)}||e.source!==w.parent)return;`
        + 'to={s:e.source,o:e.origin&&e.origin!=="null"?e.origin:"*"};for(var i=0;i<g.list.length;i++)post(g.list[i])});'
        + '})()');
}
const islandOf = (id, value) => `<script id="${id}" type="application/json">${island(value)}</script>`;
/**
 * Put this process's ticket and build, and the origins that may frame it, into a page that was
 * built ahead of it (`vite build` over a `pageDocument` written without them): each island is
 * replaced where the built page has one and added before `</body>` where it has none. No
 * placeholder to agree on, and the escaping is here.
 */
export function fillPage(html, filled) {
    let page = html;
    for (const [id, value] of [
        [TICKET_ELEMENT, typeof filled.ticket === 'string' ? filled.ticket : null],
        [BUILD_ELEMENT, filled.build ?? null],
        [ORIGINS_ELEMENT, filled.origins ?? null],
    ]) {
        if (value === null)
            continue;
        const was = new RegExp(`<script id="${id}" type="application/json">[^<]*</script>`);
        /* A function, so `$&` in a ticket is a dollar and an ampersand. */
        if (was.test(page))
            page = page.replace(was, () => islandOf(id, value));
        else if (page.includes('</body>'))
            page = page.replace('</body>', () => `${islandOf(id, value)}\n</body>`);
        else
            page += `${islandOf(id, value)}\n`;
    }
    return page;
}
/**
 * The ticket printed into a page, or null for none (2.148.0). What the doors accept on a write from
 * the page itself, read once from whatever document a module builds.
 */
export function ticketIn(html) {
    const found = new RegExp(`<script id="${TICKET_ELEMENT}" type="application/json">([^<]*)</script>`).exec(html);
    if (!found)
        return null;
    try {
        const value = JSON.parse(found[1]);
        return typeof value === 'string' && value ? value : null;
    }
    catch {
        return null;
    }
}
/**
 * A page with its ticket taken out (2.148.0): what `/app` sends a request that carried neither the
 * launch secret nor the session cookie. The island stays, holding `null`, so the page reads no
 * ticket and its `ask()` says so instead of reloading for a newer one.
 */
export function withholdTicket(html) {
    const was = new RegExp(`<script id="${TICKET_ELEMENT}" type="application/json">[^<]*</script>`, 'g');
    return html.replace(was, () => islandOf(TICKET_ELEMENT, null));
}
export function pageDocument(options) {
    const light = colour(options.background?.light, PAGE_BACKGROUND.light);
    const dark = colour(options.background?.dark, PAGE_BACKGROUND.dark);
    const ticket = typeof options.ticket === 'string'
        ? `${islandOf(TICKET_ELEMENT, options.ticket)}\n`
        : '';
    const build = options.build
        ? `${islandOf(BUILD_ELEMENT, options.build)}\n`
        : '';
    const origins = options.origins ? `${islandOf(ORIGINS_ELEMENT, options.origins)}\n` : '';
    return `<!doctype html>
<html lang="${escapeHtml(options.lang ?? 'en')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(options.title)}</title>
<style>html.light{background:${light};color-scheme:light}html.dark{background:${dark};color-scheme:dark}${BACKGROUND_CSS}</style>
<script>${errorsScript()}</script>
<script>${themeScript()}</script>
${options.head ? `${options.head}\n` : ''}</head>
<body>
<div id="${ROOT_ELEMENT}"></div>
${ticket}${build}${origins}<script type="module" src="${escapeHtml(options.entry ?? '/src/main.tsx')}"></script>
</body>
</html>
`;
}
