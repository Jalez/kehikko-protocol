import { type StartedRecord, type ServicesCallResult } from '../service-calls.js';
import type { Plan } from '../plan.js';
import { type ServiceAsker } from '../services.js';
/**
 * How the stand-in provider answers: `accepts`, `declines` (its own answer, a no), `refuses` (an HTTP refusal
 * in words), `wordless` (one with none), `late` (after `lateMs`), `oversized`, `garbled` (not JSON), `twice`
 * (two answers in one), `other` (JSON of another shape), `elsewhere` (a redirect), `silent` (never).
 */
export type ProviderBehaviour = 'accepts' | 'declines' | 'refuses' | 'wordless' | 'late' | 'oversized' | 'garbled' | 'twice' | 'other' | 'elsewhere' | 'silent';
export interface FakeServiceProvider {
    origin: string;
    /** Its descriptor for `agent.tasks`, and a closed route of `conversations.finder`. */
    tasks: {
        name: string;
        program: string;
        start: string;
        view: string;
        takes?: string[];
        stop?: string;
        reads?: string;
    };
    bring: string;
    behaviour: ProviderBehaviour;
    /** What its `start` was sent by a host that vouched for it, and who it says asked. */
    started: {
        request: Record<string, unknown>;
        asker: ServiceAsker | null;
    }[];
    /** 2.125.0. What its `stop` was sent by a host that vouched for it. */
    stopped: {
        request: Record<string, unknown>;
        asker: ServiceAsker | null;
    }[];
    /** Every request it refused, and why. */
    refused: {
        path: string;
        why: string;
    }[];
    close(): Promise<void>;
}
/** A module that provides `agent.tasks`: `hosts()` are the origins it asks about a pass (`vouchHost`); `takes` (2.117.0), what its descriptor says it takes. */
export declare function fakeServiceProvider(options: {
    hosts(): string;
    behaviour?: ProviderBehaviour;
    lateMs?: number;
    takes?: string[];
    stops?: boolean;
}): Promise<FakeServiceProvider>;
/** A dialog the stand-in host shows for a call from a page: what would be started, and the person's answer. */
export interface FakeDialog {
    module: string;
    service: string;
    op: string;
    /** The body as the person reads it, which is what is sent. */
    body: Record<string, unknown>;
    /** The person's answer; what the relay came to, or null for a no. A dialog is answered once. */
    answer(go: boolean): Promise<ServicesCallResult | null>;
}
export interface FakeServiceHost {
    origin: string;
    /** A call from a module's page. `pressed`: the person pressed there just before. */
    page(module: string, params: unknown, from?: {
        pressed?: boolean;
    }): Promise<ServicesCallResult>;
    dialogs: FakeDialog[];
    /** Every call that reached the provider. */
    relayed: {
        module: string;
        service: string;
        op: string;
        request: Record<string, unknown>;
    }[];
    /** 2.125.0. The host's own record of the conversations it started for a module (`agent_starts`): a relayed start adds its row; add rows for other modules' and for a person's to hold a stop to them. */
    starts: StartedRecord[];
    /** A pass this host vouches for once, as it mints one for each relayed call. */
    mintPass(): string;
    close(): Promise<void>;
}
export interface FakeServiceHostOptions {
    /** False: a host before 2.116.0, which answers no such question. */
    relays?: boolean;
    /** The provider in use; null when nothing provides it. */
    provider?: () => {
        origin: string;
        start: string;
        stop?: string;
        takes?: readonly string[];
    } | null;
    /** What the host says of a page's frame, and the conversations it knows by their tokens. */
    project?: string;
    conversations?: Map<string, {
        project: string;
        place: {
            epic: string;
            parts: string[];
            kehikko: string | null;
        } | null;
        session: string;
    }>;
    /** Which modules declared `services:call`. Default: every one. */
    grants?: (module: string) => boolean;
    /** 2.117.0. What a module publishes as its plan in the project (`readPlans`' `epics`). Default: none. */
    plans?: (module: string) => Readonly<Record<string, Pick<Plan, 'steps'>>> | null;
    /** 2.117.0. The checkout the host made for a task, and its branch. Default: none, so a task runs in the project. */
    checkout?: () => {
        folder: string;
        branch?: string;
    } | null;
    /** How many tasks conversations may start without the person being asked. Default 4. */
    most?: number;
    providerMs?: number;
    /** Fault: answer every ask this way instead (a host that answers late, twice, or with something else). */
    instead?: (answer: ServicesCallResult) => unknown;
}
/** A host that relays `services.call` the way one does, with the pure parts (`readServiceCall`, `serviceRequest`) a real one uses. */
export declare function fakeServiceHost(options?: FakeServiceHostOptions): Promise<FakeServiceHost>;
export interface ServiceConformanceOptions {
    /** The operation the route answers. */
    service: string;
    op: string;
    /** The host's origin the module asks about passes is pointed at before `call` (`KEHIKOT_ORIGINS` of the module). */
    host: Pick<FakeServiceHost, 'mintPass'>;
    /** The module's route as a request from the host reaches it. Nothing real is started: the test puts a stand-in in place. */
    call(body: unknown, headers: Record<string, string>): Promise<{
        status: number;
        body: unknown;
    }>;
    /** A request the route takes, without `asker`. */
    request: Record<string, unknown>;
    /** The module's host-only routes that no module may have called. */
    closed?: {
        service: string;
        op: string;
        request: Record<string, unknown>;
        call: ServiceConformanceOptions['call'];
    }[];
}
/**
 * A provider's route held to what a relayed call owes: it answers only the host, whatever the body says of
 * who asked; a vouched call is answered in the operation's shape, with an `asker`, without one, and with one
 * that cannot be read; and a route whose operation is closed refuses a request that says a module asked.
 */
export declare function serviceConformance(options: ServiceConformanceOptions): Promise<{
    failures: string[];
    passed: string[];
}>;
/** `serviceConformance`, throwing one error that lists every failure. For a test. */
export declare function expectServiceConformance(options: ServiceConformanceOptions): Promise<{
    passed: string[];
}>;
