import { type MessagePlace } from '../agent-messages.js';
import { type MadeCheckout } from '../checkouts.js';
import { type DoorPlace } from '../door.js';
import { type ProjectPickResult } from '../methods.js';
import { type IsProjectResult, type ProjectNamedResult } from '../serve/host.js';
import { type ServiceProvider } from '../services.js';
import type { SpaceLinkBy } from '../space-links.js';
import { FakeSpaces } from './kehikot-spaces.js';
/**
 * 2.203.0. What the stand-in Kehikot (`fakeKehikot`, `kehikot.ts`) holds besides the spaces: the conversations placed
 * in them (with the step one was started for), more than one project folder and the moves between them
 * (`/host/is-project` saying `movedTo`), the worktrees it made (`checkouts.list`), the providers of a service
 * (`services.find`), the person's answer to the project picker (`projects.pick`), each space's record (`record.add`,
 * `record.read`) and a module's news to a place (`messages.tell`). Each answer is held to the method's schema in this
 * package, and refused where the host refuses. `writeTree` puts a test project on the tree of spaces on disk.
 */
/** A project folder the stand-in holds: the main one (whose spaces it keeps) or another. */
export interface FakeProject {
    folder: string;
    id: string;
    name: string;
}
/** A conversation placed with `place`: what it was started for, beyond its space. */
export interface FakePlaceOptions {
    /** Its own id, when the record names one. */
    conversation?: string;
    /** The step it was started for (`agent.tasks.start { step }`): what a door tool on its caller's own step acts on. */
    step?: {
        module: string;
        epic: string;
        id: string;
    };
    /** The space the host started it in (`startedIn`); none when absent. A record row with its token goes only in that space or under it. */
    startedIn?: readonly string[];
}
/** One module's news to a place (`messages.tell`), and the placed sessions it reached. */
export interface FakeTell {
    id: number;
    module: string;
    place: MessagePlace;
    body: string;
    kind: 'note' | 'report' | null;
    reached: string[];
}
/** A provider of a service as a scenario sets it (`serviceProviderSchema`): `placed` on the kehikko asked about. */
export type FakeProvider = Pick<ServiceProvider, 'module' | 'name'> & {
    descriptor?: unknown;
    placed?: boolean | null;
};
type Said = {
    ok: true;
    data: unknown;
} | {
    ok: false;
    error: string;
};
export declare class FakeHeld extends FakeSpaces {
    /** The projects held besides the main one (`hold`). */
    readonly others: FakeProject[];
    /** The folders a project HAD, each to where it went (`move`). */
    readonly formerly: Map<string, string>;
    /** The worktrees the host made for the main project's spaces (`checkouts.list`), as `madeCheckoutSchema` reads them. */
    checkouts: Partial<MadeCheckout>[];
    /** The providers of a service, by its name, when a scenario sets them; otherwise those whose manifests say so (`services.find`). */
    readonly providers: Map<string, FakeProvider[]>;
    /** What the person does in the project picker (`projects.pick`): `pickProject` sets it. */
    pick: ProjectPickResult;
    /** Each record, by `recordKeyOf`: what `record.add` added. */
    readonly records: Map<string, {
        at: string;
        id: string;
        by: {
            module: string;
            person?: true | undefined;
            session?: string | undefined;
        };
        kind: "link" | "note" | "state" | "said" | "changed" | "did";
        text: string;
        ref?: string | undefined;
        more?: string | undefined;
        takeBack?: {
            op: string;
        } | undefined;
    }[]>;
    /** Every module's news to a place (`messages.tell`), in order. */
    readonly tells: FakeTell[];
    protected readonly placed: Map<string, {
        by: SpaceLinkBy;
        place: DoorPlace;
    }>;
    /** Whether a scenario put the tree on disk (`writeTree`): an edit the host makes then writes it again. */
    private written;
    /**
     * A conversation of an agent module, placed in `space`: the token its door calls carry. The fourth argument is its
     * own id (as before) or what it was started for: `{ conversation, step, startedIn }`.
     */
    place(token: string, by: SpaceLinkBy, space: readonly string[], started?: string | FakePlaceOptions): void;
    /** Another project folder this host holds: answered by `/host/is-project` and `/host/project-named`. */
    hold(project: {
        folder: string;
        id?: string;
        name?: string;
    }): FakeProject;
    /** A held project's folder moved from `from` to `to`: `from` is now a path it HAD (`movedTo`). The main project moves too. */
    move(from: string, to: string): void;
    /** The project held at `folder` now, or null. */
    heldAt(folder: string): FakeProject | null;
    /** What the person does in the picker: picks the project held at `folder`, or `null` to close it. */
    pickProject(folder: string | null): void;
    /**
     * Put the main project on the tree of spaces on disk, as the host does: `.kehikot/project.json` (when there is none),
     * Root's `modules/host/space.json` (the switch `projectOnTree` reads) and, for every space, its folder with its own
     * `space.json` (its name and the order of its sub-spaces). Answers the `.kehikot` folder. Once written, a space the
     * host makes (`spaces.create`) is written too.
     */
    writeTree(): string;
    protected treeChanged(): void;
    /** `/host/is-project?path=`: held (with its id), a path a held project had (`movedTo`, with its id), or not a project. */
    isProject(path: string): IsProjectResult;
    /** `/host/project-named?named=`: a held project by its folder, id or name (any case). */
    projectNamed(named: string): ProjectNamedResult;
    /** `checkouts.list`: the worktrees the host made, held to `checkoutsListResult`. */
    checkoutsRead(): unknown;
    /** `services.find`: the providers a scenario set, or those whose manifests describe the service; placed ones first. */
    servicesFound(raw: Record<string, unknown>, modules: Iterable<{
        id: string;
        name?: string;
        services?: Record<string, unknown> | null;
    }>): Said;
    /** `record.add`, as the host does: the space (or, older, a step a conversation was started for), and a token only for its own. */
    recordAdd(module: string, raw: Record<string, unknown>): Said;
    /** `record.read`: one space's record (or, older, a step's space's), after `since`. */
    recordRead(raw: Record<string, unknown>): Said;
    /** `messages.tell`: a module's news to every placed session at the place (its epic, parts, space, kehikko). */
    tell(module: string, raw: Record<string, unknown>): Said;
}
export {};
