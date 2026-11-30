import { type PageWindowResult } from '../page-window.js';
/**
 * 2.117.0. What a module that asks for a window (`page.window`) tests against, and what a host is held to: a
 * stand-in host that asks and is answered as one is (`fakePageWindowHost`), and the check of a host's own
 * answering (`expectPageWindowConformance`). In memory: nothing is opened.
 */
/** A question the host shows the person. Answered once. */
export interface FakeWindowQuestion {
    /** The module that asks, as the HOST knows it. */
    module: string;
    title: string;
    /** The size of the page as the person reads it, in bytes. */
    bytes: number;
    /** The person's answer: Open, or Cancel. */
    answer(open: boolean): void;
}
export interface FakePageWindowHost {
    /** What its greeting says it answers: a connection's `answers`. */
    answers: readonly string[] | null;
    /** A module's page asking. `pressed`: the person pressed there just before. Resolves when the person answered, or at once when they are not asked. */
    page(module: string, params: unknown, from?: {
        pressed?: boolean;
    }): Promise<PageWindowResult>;
    /** A connection of one module's page to this host, as `openPageWindow` takes one; a call older hosts refuse is refused as they do. */
    connection(module: string, from?: {
        pressed?: boolean;
    }): {
        answers: readonly string[] | null;
        request(method: string, params: unknown, options?: {
            within?: number;
        }): Promise<unknown>;
    };
    /** Every question it has asked, the oldest first. */
    questions: FakeWindowQuestion[];
    /** Every window it has opened: whose, and exactly what was sent. */
    opened: {
        module: string;
        title: string;
        html: string;
    }[];
}
export interface FakePageWindowHostOptions {
    /** `older`: a host before 2.117.0, which says and answers no such method. `plain`: one with nothing that can open a window. Default `app`. */
    kind?: 'app' | 'plain' | 'older';
    /** Answers every question at once: `open` or `decline`. Default: the test answers each. */
    person?: 'open' | 'decline';
    /** Which modules were granted it. Default: every one. */
    grants?: (module: string) => boolean;
    /** The window's program fails after the person said Open. */
    fails?: boolean;
}
/** A host that answers `page.window` the way one does, with the pure part (`readPageWindow`) a real one uses. */
export declare function fakePageWindowHost(options?: FakePageWindowHostOptions): FakePageWindowHost;
/** A host as the check reaches it, with stand-ins for its dialog and for the program that opens windows. */
export interface PageWindowConformanceOptions {
    /** A module's page asking this host, with a fresh press or without one. */
    ask(module: string, params: unknown, from: {
        pressed: boolean;
    }): Promise<unknown>;
    /** The questions on the person's screen now: what each shows, and answering it as the person does. */
    questions(): readonly {
        module: string;
        title: string;
        answer(open: boolean): void;
    }[];
    /** Every window opened so far, the oldest first: what the program that opens them was given. */
    opened(): readonly {
        title: string;
        html: string;
    }[];
    /** Make this host one that can open no window (no such program here), and back. */
    can?(able: boolean): void;
}
/**
 * A host held to what `page.window` owes, word for word what a person is shown: no press, nothing asked; asked
 * every time; one question at a time, and whichever module's it is; nothing open before the yes, nothing after
 * a no; what is opened is what was shown and what was sent; too large is `too-big`, and what cannot be read is
 * declined, unasked; every no has words; and with no program for it, `unavailable`.
 */
export declare function pageWindowConformance(options: PageWindowConformanceOptions): Promise<{
    failures: string[];
    passed: string[];
}>;
/** `pageWindowConformance`, throwing one error that lists every failure. For a test. */
export declare function expectPageWindowConformance(options: PageWindowConformanceOptions): Promise<{
    passed: string[];
}>;
