/* 2.96.0. Test harnesses a module runs in its own suite. Node-only. */
export {
  agentViewConformance,
  agentStopConformance,
  expectAgentViewConformance,
  expectAgentStopConformance,
  fakeHost,
  type AgentStopConformanceOptions,
  type AgentViewConformanceOptions,
  type ShownAgentView,
  type AgentConformance,
  type ConformanceCheck,
  type AgentConformanceOptions,
  type AgentDoor,
  type AgentFolderConformance,
  type AgentPrepareConformance,
  type AgentProgramRun,
  type AgentTasksConformance,
  type FakeHost,
  type StandInProgram,
} from './agent.js'
/* 2.200.0. The agent-module conformance as a Gherkin feature: the shipped `testing/agent-conformance.feature` and its steps. */
export {
  AGENT_CONFORMANCE_FEATURE,
  agentConformance,
  expectAgentConformance,
  namingProblems,
  agentConformanceFeature,
  agentConformanceSteps,
  agentConformanceWorld,
  type AgentConformanceGiven,
  type AgentConformanceWorld,
  type ConformanceEnv,
} from './agent-conformance-steps.js'
/* 2.201.0. Every check of the conformance by name, how each judges, and one scenario's bench. */
export { AGENT_CHECKS, BAD_FOLDERS, CHECK, GONE, LAYOUTS, NOT_PREPARE, STEP_STARTS, type Verdict } from './agent-checks.js'
export { AgentBench, type ToolDef } from './agent-bench.js'
/* 2.116.0. A service called through the host: a stand-in host, a stand-in provider, and what a provider's route is held to. */
export {
  expectServiceConformance,
  fakeServiceHost,
  fakeServiceProvider,
  serviceConformance,
  type FakeDialog,
  type FakeServiceHost,
  type FakeServiceHostOptions,
  type FakeServiceProvider,
  type ProviderBehaviour,
  type ServiceConformanceOptions,
} from './services.js'
/* 2.117.0. A page in a window of its own: a stand-in host, and what a host is held to. */
export {
  expectPageWindowConformance,
  fakePageWindowHost,
  pageWindowConformance,
  type FakePageWindowHost,
  type FakePageWindowHostOptions,
  type FakeWindowQuestion,
  type PageWindowConformanceOptions,
} from './page-window.js'
/* 2.119.0. Whose turn a step is: a stand-in host that answers `steps.status` from facts a test moves, and what a host is held to. */
export {
  expectStepsStatusConformance,
  fakeStepsStatusHost,
  fixtureFacts,
  stepsStatusConformance,
  type FakeStepsStatusHost,
  type FakeStepsStatusHostOptions,
  type StepsStatusConformanceOptions,
  type StepsStatusFixture,
} from './step-status.js'
/* 2.124.0. Door tools that act on the caller's own step, held to their refusals by a stand-in host; and a host's step record. */
export {
  CONFORMANCE_OTHER_STEP,
  CONFORMANCE_STEP,
  callerStepConformance,
  expectCallerStepConformance,
  expectStepRecordConformance,
  fakeCallerStepHost,
  stepRecordConformance,
  type CallerStepConformance,
  type CallerStepConformanceOptions,
  type CallerStepDoor,
  type FakeCallerStepHost,
  type StepRecordConformanceOptions,
} from './caller-step.js'
/* 2.104.0. A test run starts without the running app's environment. */
export { APP_ENV_PREFIXES, clearAppEnvironment } from './env.js'
/* 2.105.0. Following the place, and waiting for what a test does not control. */
export { expectFollowsPlace, followsPlace, type FollowsPlace, type FollowsPlaceResult } from './follows.js'
export { settled, trackBackground, until, waitForWrites, type Background, type WaitOptions } from './settle.js'
/* 2.202.0. A stand-in Kehikot for a module's end-to-end scenarios: the spaces, the tracker, notices to a session, a held restart, and the routes a server reads. */
export { FakeKehikot, fakeHold, fakeKehikot, type FakeAsked, type FakeKehikotOptions, type FakeModule, type FakeNotice } from './kehikot.js'
export {
  FAKE_LINKS_PER_PROJECT_DAY,
  FAKE_LINKS_PER_SESSION_HOUR,
  FAKE_RUN_LIMITS,
  FakeSpaces,
  fakeSpaceId,
  type FakeAsker,
  type FakeCreate,
  type FakeLink,
  type FakeSpaceState,
} from './kehikot-spaces.js'
/* 2.203.0. More of what the stand-in holds (checkouts, providers, the picker, records, news, more projects and moves), the page's frame, and other modules' servers. */
export { FakeHeld, type FakePlaceOptions, type FakeProject, type FakeProvider, type FakeTell } from './kehikot-held.js'
export { FAKE_FRAME_ORIGIN, FakeFrame, type FrameAnswer, type FrameHost } from './kehikot-frame.js'
export { FakeNeighbours, type FakeNeighbour } from './kehikot-neighbours.js'
