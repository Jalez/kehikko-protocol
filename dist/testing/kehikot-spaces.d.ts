import { type SpaceLinkBy } from '../space-links.js';
import { type SpaceMapNode, type SpacesCreateResult, type SpacesLinkResult } from '../space-map.js';
import { type SpaceRun, type SpaceRunLimits, type SpaceWaiting } from '../space-runs.js';
import { type SpaceSection } from '../space-sections.js';
/**
 * 2.202.0. The spaces of the stand-in Kehikot (`fakeKehikot`, `kehikot.ts`): the tree, the links, each space's state,
 * the runs spaces started and the starts that wait, as a scenario sets them, and the host's answers about them. Where
 * the host has a rule in this package it is that rule — `linkRefusal`, `spaceLinkCallRefusal`, `spaceLinkOwnerRefusal`,
 * `spacePressRefusal`, `editSections`, `summaryRefusal` — and every answer is held to the method's result schema, so a
 * module meets here what it meets in Kehikot. Node-only, like the rest of `/testing`.
 *
 * 2.204.0. `spaces.create` (`create`), as the host makes a space: its id is the host's, not the scenario's — a top-level
 * space's is its name's slug (`slugFrom`, declined when a top-level space has it), a space directly under one is told
 * apart from its siblings (`partIdFor`), and any deeper one from every id in the tree (`spaceIdFor`); both of those add
 * `-2`, `-3`, … to a spelling that is taken.
 */
/** One link between two spaces, as the host keeps it: `by` is the agent's module when an agent made it, else null (the person's). */
export interface FakeLink {
    from: string[];
    to: string[];
    kind: 'blocks' | 'shares';
    by: SpaceLinkBy | null;
    why: string | null;
    stacked: boolean;
}
/** One space's state, as `spaces.states` says it. */
export interface FakeSpaceState {
    state: string;
    why: string;
    left: 'paused' | 'stalled' | null;
}
/** Who asked an edit, as the host knows it: the person on a page (pressed or not), or an agent's conversation through a server. */
export type FakeAsker = {
    kind: 'page';
    pressed: boolean;
} | {
    kind: 'server';
    agent: {
        by: SpaceLinkBy;
        session: string;
        project: string;
    } | null;
    named: string | null;
};
/** How many links one conversation may change in an hour, and one project in a day: the host's pace on agents' links. */
export declare const FAKE_LINKS_PER_SESSION_HOUR = 20;
export declare const FAKE_LINKS_PER_PROJECT_DAY = 200;
/** The limits in force when a scenario sets none. */
export declare const FAKE_RUN_LIMITS: SpaceRunLimits;
/** Arguments of `spaces.create` once its params schema has read them. */
export interface FakeCreate {
    space: string[];
    name: string;
    after?: string | null;
    summary?: string;
}
/** A name as an id: lower case, runs of anything else one dash. */
export declare const fakeSpaceId: (name: string) => string;
export declare class FakeSpaces {
    /** The main project's folder: `move` changes it, as a project moved on disk. */
    project: string;
    readonly projectId: string;
    readonly projectName: string;
    /** The project's tree of spaces, root first. */
    readonly tree: SpaceMapNode[];
    /** Root's own sections. */
    rootSections: SpaceSection[];
    readonly links: FakeLink[];
    /** Each space's state, by its path joined with `/`. */
    readonly states: Map<string, FakeSpaceState>;
    /** The spaces the person finished. */
    readonly finished: string[][];
    /** The runs spaces started that are at work, and the starts that wait. */
    readonly runs: SpaceRun[];
    readonly waiting: SpaceWaiting[];
    /** The person's limits; `queued` is counted from `waiting`. */
    limits: SpaceRunLimits;
    /** The host's news of the spaces (`CONTENT_SPACES`): moves on every change. */
    stamp: number;
    /** The agents' link changes counted for the pace, by `session:<id>` and `project`. */
    private readonly paces;
    now: () => number;
    constructor(
    /** The main project's folder: `move` changes it, as a project moved on disk. */
    project: string, projectId: string, projectName: string);
    node(path: readonly string[]): SpaceMapNode | null;
    /** The path of the space called `name`, at any depth. Throws when there is none. */
    pathOf(name: string): string[];
    /** A new space called `name` in `parent` (`[]`: Root), its id made from the name. Answers its path. */
    add(parent: readonly string[], name: string): string[];
    /**
     * `spaces.create`, the host's way (its `spacesCreate` and `createSpace`): a summary first, then the depth, then where
     * it goes and its id. Root's level is the epics': a name whose slug a top-level space has is declined, in the host's
     * words. Under a top-level space it is a part, told apart from its siblings; deeper, from every id in the tree.
     */
    create(asked: FakeCreate): SpacesCreateResult;
    /** The tree changed by an edit the host makes: `FakeHeld` writes it again when a scenario put it on disk. */
    protected treeChanged(): void;
    setState(path: readonly string[], row: Partial<FakeSpaceState>): void;
    treeRead(): {
        holds: {
            path: string[];
            epic: string;
            part?: string | undefined;
        }[];
        tree: SpaceMapNode[];
        root: {
            kehikko: {
                name: string;
                key: string;
                own: boolean;
                id?: number | undefined;
            } | null;
            sections: {
                name: string;
                id: string;
            }[];
        };
        finished: string[][];
    };
    linksRead(): {
        off: string | null;
        edges: {
            at: string | null;
            why: string | null;
            key: string;
            by: {
                name: string;
                module: string;
            } | null;
            kind: "blocks" | "shares";
            plan: string | null;
            to: string[];
            session: string | null;
            from: string[];
            source: "plan" | "link";
            stacked: boolean;
        }[];
    };
    statesRead(): {
        steps: {
            id: string;
            space: string[] | null;
            why: string;
            title: string;
            after: string[];
            module: string;
            plan: string | null;
            state: string;
            top: string;
            parent?: string[] | undefined;
        }[];
        root: {
            parent: "off" | "stopped" | "on" | null;
        };
        states: {
            space: string[];
            why: string;
            turn: "done" | "aside" | "you" | "idle" | "agent" | "blocked" | null;
            state: string;
            left: "paused" | "stalled" | null;
            parent: "off" | "stopped" | "on" | null;
            finished: boolean;
            watched: number;
            turnWhy: string;
        }[];
    };
    /** `spaces.runs`: one space's subtree (`[]` or none: the project), or, `everywhere`, this project marked as such. */
    runsRead(raw: Record<string, unknown>): {
        waiting: {
            id: string;
            space: string[];
            by: {
                name: string;
                space: string[] | null;
                module: string | null;
                session: string | null;
            };
            title: string;
            place: number;
            since: string;
            waits: {
                limit: "depth" | "at-work" | "starts-an-hour";
                count: number;
                of: number;
            };
            queue: string[];
            project?: string | undefined;
        }[];
        runs: {
            id: string;
            space: string[];
            by: {
                name: string;
                space: string[] | null;
                module: string | null;
                session: string | null;
            };
            title: string;
            module: string;
            session: string | null;
            since: string;
            project?: string | undefined;
        }[];
        limits: {
            depth: number;
            atWork: number;
            startsAnHour: number;
            queued: number;
        };
        projects?: {
            name: string;
            id: string;
            limits: {
                depth: number;
                atWork: number;
                startsAnHour: number;
                queued: number;
            };
        }[] | undefined;
    };
    /** `spaces.unqueue`: the person's cancel of one waiting start, from a page on their press; never a server's. */
    unqueue(raw: Record<string, unknown>, from: FakeAsker): {
        why: string;
        outcome: "declined" | "changed" | "unchanged";
    };
    /** `spaces.link`, the host's way: who may ask (`spaceLinkCallRefusal`), whose link it is, the pace, then `linkRefusal`. */
    link(raw: Record<string, unknown>, from: FakeAsker): SpacesLinkResult;
    private paced;
    private counted;
    /** `spaces.sections`: an edit of one space's sections (`[]`: Root's), by `editSections`. */
    sections(raw: Record<string, unknown>): {
        why: string;
        outcome: "declined" | "changed" | "unchanged";
        sections: {
            name: string;
            id: string;
        }[];
        section: string | null;
    };
    /** `spaces.describe`: a space's summary, held to `summaryRefusal`. */
    describe(raw: Record<string, unknown>): {
        why: string;
        outcome: "declined" | "changed" | "unchanged";
        summary: string | null;
    };
}
/** The words a server is told for a pressed-only method (`SPACE_PRESSED_METHODS`), as the host declines it before anything else. */
export declare const serverPressRefusal: (method: "spaces.parent" | "spaces.unqueue") => string;
