/**
 * 2.170.0. The release-note format, said once for Kehikot and every module: what a person reads in What's new and
 * the Updates menu is, for each change, a HEADLINE of a few words they take in at a glance, grouped by its kind —
 * the longer explanation optional, shown only when they open that change. Design notes: docs/release-notes.md.
 *
 *     Kind: feature
 *
 *     #### New
 *
 *     - **Space runs chart.** Each space's runs, drawn over time, in its own tab.
 *
 *     #### Fixed
 *
 *     - **Held port on restart.**
 *
 * - Each change is a bullet that opens with its headline in bold: `**Space runs chart.**` — 2 to 4 words is the aim
 *   (`HEADLINE_WORDS`), more than 6 is refused. After it, optionally, the detail: one or two plain sentences.
 * - Its kind is the group heading it sits under — `#### Breaking`, `#### New`, `#### Fixed` (`NOTE_GROUPS`) — or,
 *   with no group headings, the file's `Kind:` line, which every bullet then shares.
 * - A module's `notes/<version>.md` holds 1 to 5 changes (`NOTE_CHANGES_MOST`); the app's notes gather many pull
 *   requests' and are not counted.
 * - The "For agents" section (`agent-changes.ts`) is not a change for people and is left out.
 *
 * Pure: `parseReleaseNote` reads a notes text into changes, `checkReleaseNote` says what is wrong with it, line by
 * line, and `kehikot-check-release-notes` (the bin) prints that for a notes file or a pull request's one line.
 *
 * This file imports nothing, so a release gate can fetch it and its bin and run them with no install: the gate runs
 * before a module's dependencies are installed (Jalez/kehikko-desktop's `notes-gate`).
 */
/** A change's kind, as the version follows it: breaking, a new feature, a fix. */
export type NoteKind = 'breaking' | 'feature' | 'fix';
/** The group headings, in the order a release lists them, and the kind each holds. */
export declare const NOTE_GROUPS: readonly {
    kind: NoteKind;
    heading: string;
}[];
/**
 * A headline's words: up to `aim` reads at a glance; up to `most` is allowed with a warning; more is refused. Four,
 * because a line of the Updates menu (about 40 characters at its narrowest) holds four short words whole, and the
 * person asked for "2-4 words optimal".
 */
export declare const HEADLINE_WORDS: {
    readonly aim: 4;
    readonly most: 6;
};
/** How much a change's detail may say, in characters: two plain sentences. */
export declare const NOTE_DETAIL_MOST = 240;
/** How many changes one module release may list. */
export declare const NOTE_CHANGES_MOST = 5;
/** One change of a release, as a person is shown it. */
export interface NoteChange {
    kind: NoteKind | null;
    /** The bold lead, without its closing full stop; null for a bullet written before this format. */
    headline: string | null;
    /** What follows the headline, or the whole bullet for one with no headline; '' when there is none. */
    detail: string;
    /** The bullet's line in the text, 1-based. */
    line: number;
}
/** A headline's words, as a person counts them. */
export declare const headlineWords: (headline: string) => number;
/** One bullet's text as headline and detail: `**Space runs chart.** Each space's…` → `Space runs chart`, `Each space's…`. */
export declare function splitChange(text: string): {
    headline: string | null;
    detail: string;
};
/** The changes a notes text lists, in its order; a bullet indented under another continues it. */
export declare function parseReleaseNote(markdown: string): NoteChange[];
/** What is wrong with a notes text, line by line, and what is only worth a second look. */
export interface NoteCheck {
    failures: {
        line: number;
        message: string;
    }[];
    warnings: {
        line: number;
        message: string;
    }[];
    changes: NoteChange[];
}
/**
 * The rules, over a notes text: at least one change, at most `most` (a module release's notes; `Infinity` for the
 * app's), each with a bold headline of at most `HEADLINE_WORDS.most` words (more than `.aim` warns), a kind, and
 * a detail of at most `NOTE_DETAIL_MOST` characters.
 */
export declare function checkReleaseNote(markdown: string, options?: {
    most?: number;
}): NoteCheck;
/**
 * A fix whose words say something new: likely a feature filed as a fix, which the version (a patch instead of a
 * minor) and the release page (under Fixed instead of New) then get wrong. A warning: only the author knows.
 */
export declare function kindHint(change: Pick<NoteChange, 'kind' | 'headline' | 'detail'>): string | null;
/** A version: `[major, minor, patch]`. */
export type Version = readonly [number, number, number];
/** `1.2.3` or `v1.2.3`, else null. */
export declare function parseVersion(text: string): Version | null;
export declare const versionText: (v: Version) => string;
/**
 * The version a change asks for after `v`: semver, the one rule every Kehikot release follows (the app, the
 * protocol, every module), and every gate that picks or checks a version uses this function.
 *
 *   while 0.x: breaking or feature → minor (0.7.100 → 0.8.0); fix → patch
 *   from 1.0:  breaking → major; feature → minor; fix → patch
 *
 * `none` is not a release and asks for no version.
 */
export declare function bumpFor(v: Version, kind: NoteKind): Version;
/** The rule above, in words, for messages. */
export declare const SEMVER_RULE = "while 0.x: breaking or feature \u2192 minor, fix \u2192 patch; from 1.0: breaking \u2192 major, feature \u2192 minor, fix \u2192 patch";
/** The largest of several kinds (`breaking` > `feature` > `fix`): the one a release of them all bumps for. Null for none. */
export declare function largestKind(kinds: readonly NoteKind[]): NoteKind | null;
/** Whether `to` is exactly the version `kind` asks for after `from`: null when it is, else what to say. */
export declare function checkVersion(from: string, to: string, kind: NoteKind): string | null;
/** What is wrong with one change. */
export declare function changeFailures(change: Pick<NoteChange, 'kind' | 'headline' | 'detail'>): string[];
/** A pull request's one release-note line, checked as a change of the kind its `Kind:` line gives. */
export declare function checkNoteLine(line: string, kind: NoteKind): string[];
