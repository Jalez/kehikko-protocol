import type { Build } from '../build.js';
import { type PageTheme } from '../page.js';
/**
 * The document a module serves at `/app`, built per process so the write ticket and the build can
 * be printed into it. `doors()` runs it through Vite's `transformIndexHtml`.
 *
 * It paints a themed background before any script of the module's has run: two colours inline and
 * one blocking script that decides the theme — `?theme=` on the address, else what the host said
 * last time (`THEME_KEY`), else the system's when nothing frames the page and `FRAMED_DEFAULT_THEME`
 * when something does. With the container's background off (2.82.0) the same blocking script puts
 * `data-kehikot-background="none"` on `<html>` and the inline style leaves the page transparent.
 * See docs/module-plumbing.md.
 */
export interface PageOptions {
    /** The document title. */
    title: string;
    /** This process's write ticket. Omit for a page that never writes. */
    ticket?: string | null;
    /** This process's build, printed beside the ticket so the page can tell when its server has changed. */
    build?: Build | null;
    /**
     * The origins that may frame this page (`frameOrigins()`), printed so the page answers a greeting
     * from one of them only. `doors()` fills it in; a module that serves its own page passes it.
     */
    origins?: readonly string[] | null;
    /** The module script. Default `/src/main.tsx`. */
    entry?: string;
    /** Default `en`. */
    lang?: string;
    /** The page background at each end of the palette, when it is not the scaffold's. */
    background?: Partial<Record<PageTheme, string>>;
    /** Extra markup for the end of `<head>` (fonts, a meta). Trusted: it is written as given. */
    head?: string;
}
/**
 * What a framed page paints when nothing has told it a theme: the host's own default, which is
 * dark whatever the system prefers. Leaving the frame unpainted is not an option — measured in
 * WebKit, a framed document that has started loading its modules is an opaque white rectangle.
 */
export declare const FRAMED_DEFAULT_THEME: PageTheme;
/** The blocking script. It cannot import, so the names it needs are written into it; nothing in it throws. */
export declare function themeScript(): string;
/**
 * The page's first word about failing (2.59.0), as one blocking script ahead of everything else: it
 * keeps every uncaught error and unhandled rejection (at most `PAGE_ERRORS_MAX` different ones, as
 * `kehikot.page.error`), and when the frame's parent greets the page it says them — so a page whose
 * own scripts never ran (an import that does not link, a bundle that threw before the client was
 * imported) still tells its host why it is not answering. The client takes over when it loads
 * (`errors.ts`): it reads `list` and sets `off`. It cannot import, so the names it needs are written
 * into it; nothing in it throws.
 */
export declare function errorsScript(): string;
/**
 * Put this process's ticket and build, and the origins that may frame it, into a page that was
 * built ahead of it (`vite build` over a `pageDocument` written without them): each island is
 * replaced where the built page has one and added before `</body>` where it has none. No
 * placeholder to agree on, and the escaping is here.
 */
export declare function fillPage(html: string, filled: {
    ticket?: string | null;
    build?: Build | null;
    origins?: readonly string[] | null;
}): string;
/**
 * The ticket printed into a page, or null for none (2.148.0). What the doors accept on a write from
 * the page itself, read once from whatever document a module builds.
 */
export declare function ticketIn(html: string): string | null;
/**
 * A page with its ticket taken out (2.148.0): what `/app` sends a request that carried neither the
 * launch secret nor the session cookie. The island stays, holding `null`, so the page reads no
 * ticket and its `ask()` says so instead of reloading for a newer one.
 */
export declare function withholdTicket(html: string): string;
export declare function pageDocument(options: PageOptions): string;
