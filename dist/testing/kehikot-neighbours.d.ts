/**
 * 2.203.0. Other modules' servers, as the stand-in Kehikot's neighbours (`fakeKehikot().neighbours`): for a module
 * under test that is called by another module and proves who called (`vouchCaller` in `/serve`), or reads another
 * module (`readNeighbour`). Each one `serve`s on 127.0.0.1 what a module's doors answer for this — its manifest at
 * `WELL_KNOWN` and, at `SERVER_PASS_PATH`, whether it minted a pass (spent by the asking) — and is registered in a
 * registry of the scenario's own (`KEHIKOT_MODULES_DIR`, in the stand-in's `env()`). `callerHeaders(id)` is what that
 * module's server sends with a call: its id and a pass it minted. So the lookup runs as in real use, over HTTP, with
 * no stand-in `fetch`.
 */
/** A neighbour a scenario serves: its id, its name, and its manifest's other fields (`manifestSchema`). */
export interface FakeNeighbour {
    id: string;
    name?: string;
    manifest?: Record<string, unknown>;
}
export declare class FakeNeighbours {
    /** The registry the scenario's modules are registered in; made on first use. */
    private dir;
    private readonly served;
    /** The registry folder (`KEHIKOT_MODULES_DIR`), made on first use. */
    registry(): string;
    /** Whether a registry was made: the stand-in's `env()` then names it. */
    get registered(): boolean;
    /** Register a module at `origin`, as `<id>.json` (`url`, `dir`) in the scenario's registry. */
    register(id: string, origin: string): void;
    /** Serve a neighbour on 127.0.0.1 and register it. Its manifest is held to `manifestSchema`. Answers its origin. */
    serve(neighbour: FakeNeighbour): Promise<string>;
    /** What the served neighbour `id`'s server sends with a call: its id and a fresh pass it minted (`vouchCaller` reads them). */
    callerHeaders(id: string): Record<string, string>;
    close(): Promise<void>;
}
