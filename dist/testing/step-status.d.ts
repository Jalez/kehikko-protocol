import { type ContentChange } from '../content.js';
import { type StatusStep, type StepRefState, type StepRun, type StepsStatusFacts } from '../step-status.js';
/**
 * 2.119.0. What a module that reads whose turn a step is (`steps.status`) tests against, and what a host is held
 * to: a stand-in host that answers as one does, from facts the test moves (`fakeStepsStatusHost`), and the check
 * of a host's own answer against the rule (`expectStepsStatusConformance`). In memory: nothing is stored, which
 * is the point.
 */
/** The facts a stand-in host reads, as a test gives them. Keys of `runs` are `module id`, e.g. `'kehikot.journeys wire-it'`. */
export interface StepsStatusFixture {
    /** The steps `steps.list` answers for the epic, in its order. */
    steps: StatusStep[];
    /** What the tracker reading says of a ref. Absent: `unknown`. */
    refs?: Record<string, StepRefState>;
    /** The conversations started for a step, by `module id`. */
    runs?: Record<string, StepRun[]>;
}
/** The facts of a fixture, as `stepsStatusOf` asks for them. */
export declare function fixtureFacts(fixture: StepsStatusFixture): StepsStatusFacts;
export interface FakeStepsStatusHost {
    /** What its greeting says it answers (`answers` and `answersMore` read as one). */
    answers: readonly string[] | null;
    /** A connection of one module's page or server to this host. A call older hosts refuse is refused as they do. */
    connection(module: string): {
        answers: readonly string[] | null;
        request(method: string, params: unknown): Promise<unknown>;
    };
    /**
     * Move what the host reads: the next ask answers from it, and `content` carries a new `CONTENT_STEP_STATUS` change.
     * 2.138.0: `space` is a space's ids (`[]` is Root) or, older, an epic's slug (`[epic]`).
     */
    set(space: string | readonly string[], fixture: Partial<StepsStatusFixture>): void;
    /** What the context would carry: the last change per epic. */
    content: ContentChange[];
    /** How many times it worked a status out. */
    asked: number;
}
export interface FakeStepsStatusHostOptions {
    /** `older`: a host before 2.119.0, which says and answers no such method. Default `app`. */
    kind?: 'app' | 'older';
    /** Each epic's facts: the older spelling of `spaces` with `[epic]`. */
    epics?: Record<string, StepsStatusFixture>;
    /** 2.138.0. Each space's facts, by its key (`spaceKeyOf`: ids joined by `/`, `''` for Root). */
    spaces?: Record<string, StepsStatusFixture>;
    /** Which modules were granted `steps:read`. Default: every one. */
    grants?: (module: string) => boolean;
    /** The clock, for `content`. */
    now?: () => Date;
}
/** A host that answers `steps.status` with the pure parts a real one uses (`stepsStatusOf`), and stores none of it. */
export declare function fakeStepsStatusHost(options?: FakeStepsStatusHostOptions): FakeStepsStatusHost;
export interface StepsStatusConformanceOptions {
    /** Asks the host under test for one space's (older: one epic's) status; resolves with what it answered. */
    ask(epic: string): Promise<unknown>;
    /** The space asked about, by its key (`spaceKeyOf`), or an epic's slug. */
    epic: string;
    /** The facts the host was given (its plans, its record of starts, its tracker reading, what agent modules said). */
    fixture: StepsStatusFixture;
}
/**
 * What a host's `steps.status` is held to, as problems in words; `[]` when it holds. It parses; it lists every
 * step once, in order; each turn is the rule's (`stepsStatusOf`) for the same facts; asked twice with nothing
 * moved, it says the same; and no step is `done` but by the person's mark or its refs merged or closed.
 */
export declare function stepsStatusConformance(options: StepsStatusConformanceOptions): Promise<string[]>;
/** `stepsStatusConformance`, throwing the problems as one error. */
export declare function expectStepsStatusConformance(options: StepsStatusConformanceOptions): Promise<void>;
