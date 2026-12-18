import { expectAgentStopConformance, expectAgentViewConformance, type AgentConformance, type AgentConformanceOptions } from './agent.js';
import { AgentBench } from './agent-bench.js';
import { type GherkinWorld, type StepDefinition } from './gherkin.js';
/**
 * 2.200.0, 2.201.0. The agent-module conformance as a Gherkin feature (Root, 2026-12-18: behaviour is tested only by
 * hand-written Gherkin scenarios, end to end, and "the agent conformance becomes agent-conformance.feature").
 *
 * `testing/agent-conformance.feature` in this package is what an agent module promises, one scenario per promise.
 * These steps drive it (2.201.0): every scenario stands up a stand-in host of its own (`AgentBench`), its Given and
 * When steps set up and act on the real module through the options it gives, and each Then judges one check of
 * `agent-checks.ts`, named there and nowhere else. The last scenario compares the checks there are (`AGENT_CHECKS`)
 * with the names the feature's Then steps give, both ways: a check with no scenario fails, and so does a row whose
 * check is gone. An agent module runs the file as it is, from its `behaviour/features.test.ts`:
 *
 *     runFeatures({
 *       features: [agentConformanceFeature()],
 *       steps: agentConformanceSteps(async () => ({ manifest: MANIFEST, door, project, adopt, launched, idle, tasks })),
 *       world: agentConformanceWorld,
 *       runner: { describe, test },
 *       timeout: 120_000,
 *     })
 *
 * The steps are the protocol's because the conformance is: the one exception to "no steps in the protocol".
 */
/** The feature, where the package keeps it. */
export declare const AGENT_CONFORMANCE_FEATURE: string;
/** The feature as `runFeatures` takes it. */
export declare function agentConformanceFeature(): {
    file: string;
    text: string;
};
/** What a scenario's outline row said, as its steps carry it to the Then that names a check. */
export interface ConformanceEnv {
    where?: string;
    folder?: string;
    start?: string;
    gone?: string;
    prepare?: string;
}
/** One scenario's world: its bench, whether its Given describes the module, and what its row said. */
export interface AgentConformanceWorld extends GherkinWorld {
    applies: boolean;
    env: ConformanceEnv;
    bench: AgentBench | null;
}
/** A world for one scenario of the feature: the Background stands up its bench. */
export declare function agentConformanceWorld(): Promise<AgentConformanceWorld>;
/** The options, or what makes them when the first scenario needs them (a project, the module's runs). */
export type AgentConformanceGiven = AgentConformanceOptions | (() => AgentConformanceOptions | Promise<AgentConformanceOptions>);
type W = AgentConformanceWorld;
type Args = (string | number)[];
/** A step: what it does, what it says of the row (`sets`), and for a Then, the check it names. */
type ConformanceStep = StepDefinition<W> & {
    sets?: (args: Args) => ConformanceEnv;
    names?: (env: ConformanceEnv) => string;
};
/**
 * The checks the feature names, by walking each scenario's steps as they run (outline rows filled in), against the
 * checks there are: each named exactly once, and no name that is not a check.
 */
export declare function namingProblems(feature: {
    file: string;
    text: string;
}, steps: readonly ConformanceStep[]): string[];
/**
 * The step definitions of `agent-conformance.feature`, driving the module through the options a module passes (or
 * what makes them, once).
 */
export declare function agentConformanceSteps(given: AgentConformanceGiven): StepDefinition<AgentConformanceWorld>[];
/**
 * The feature played outside a test runner, scenario after scenario: what failed and what passed, by scenario, and
 * every check made. For a module that has not moved its conformance into its behaviour yet.
 */
export declare function agentConformance(options: AgentConformanceOptions): Promise<AgentConformance>;
/** `agentConformance`, throwing one error that lists every failure. */
export declare function expectAgentConformance(options: AgentConformanceOptions): Promise<AgentConformance>;
export declare namespace expectAgentConformance {
    var view: typeof expectAgentViewConformance;
    var stop: typeof expectAgentStopConformance;
}
export {};
