import { type AgentConformanceOptions } from './agent.js';
import { type GherkinWorld, type StepDefinition } from './gherkin.js';
/**
 * 2.200.0. The agent-module conformance as a Gherkin feature (Root, 2026-12-18: behaviour is tested only by
 * hand-written Gherkin scenarios, end to end, and "the agent conformance becomes agent-conformance.feature").
 *
 * `testing/agent-conformance.feature` in this package is the source of what an agent module promises: one scenario
 * per promise. `agentConformanceSteps(options)` binds its sentences to the checks in `agent.ts`, which stay the
 * implementation, with the options a module passed `expectAgentConformance`. An agent module runs the file as it is,
 * from its `behaviour/features.test.ts`:
 *
 *     runFeatures({
 *       features: [agentConformanceFeature()],
 *       steps: agentConformanceSteps(async () => ({ manifest: MANIFEST, door, project, adopt, launched, idle, tasks })),
 *       world: agentConformanceWorld,
 *       runner: { describe, test },
 *       timeout: 180_000,
 *     })
 *
 * The steps are the protocol's because the conformance is: the one exception to "no steps in the protocol".
 *
 * The checks run once per `agentConformanceSteps` (the first scenario that needs them waits for the whole run), and
 * each `Then` says that one named check held. A check that was never made fails its `Then` unless the scenario's
 * `Given` does not describe the module (no agent.tasks, no launched conversation in the test): then the scenario owes
 * nothing. The last scenario fails on a check the run made that no sentence here names, so a check added to
 * `agent.ts` comes with its scenario.
 */
/** The feature, where the package keeps it. */
export declare const AGENT_CONFORMANCE_FEATURE: string;
/** The feature as `runFeatures` takes it. */
export declare function agentConformanceFeature(): {
    file: string;
    text: string;
};
/** One scenario's world: whether its Given describes the module, and what its outline row said. */
export interface AgentConformanceWorld extends GherkinWorld {
    applies: boolean;
    where: string | null;
    start: string | null;
    said: string | null;
}
/** A world for one scenario of the feature. */
export declare function agentConformanceWorld(): Promise<AgentConformanceWorld>;
/** The options, or what makes them when the first scenario needs them (a project, the module's runs). */
export type AgentConformanceGiven = AgentConformanceOptions | (() => AgentConformanceOptions | Promise<AgentConformanceOptions>);
/**
 * The step definitions of `agent-conformance.feature`, bound to the shared checks with the options a module passes
 * `expectAgentConformance` (or what makes them). The checks run once, when the first scenario needs them.
 */
export declare function agentConformanceSteps(given: AgentConformanceGiven): StepDefinition<AgentConformanceWorld>[];
