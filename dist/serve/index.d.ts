/**
 * The part of a module that has to touch the machine: which port it binds (`claim`), where it says
 * so (`registerAt`), the Vite plugin that does both (`serves`), `readJourneys`/`readJourney`, and the
 * holdings of an epic's parts (`readHoldings`, `writeHoldings`).
 * Node-only — it binds sockets and reads and writes disk — so it stands beside the front door.
 * Design notes: docs/serving.md.
 */
export { claim, free, identify, inModulePorts, modulePort, originFor, readManifest, sayClaim, search, verdict, DRIFT_SPAN, IDENTIFY_TIMEOUT_MS, LOOPBACK, ADDRESSES_A_PORT_IS_FREE_ON, MODULE_PORTS, type ModulePortOptions, type Claimed, type ClaimOptions, type Occupant, type Verdict, } from './ports.js';
export { DEFAULT_FRAME_ORIGINS, frameAncestors, frameOrigins } from './origins.js';
export { askedHosts, doorConfigProblems, doorTarget, doorUrl, isStableDoor, keptFolderName, legacyKeptFolderName, loopbackOrigin, stableDoor, stableDoors, startingHost, tokenOnDoor, HOST_DOOR_MODULE, HOST_ENV, MODULE_PATH_PREFIX, type HandedDoor, } from './host-door.js';
export { hostHasProject, hostIsProjectUrls, hostProject, forgetHostProjects, resolveDoorProject, hostProjectNamed, hostProjectNamedUrls, PROJECT_NAMED_PATH, projectNamedResult, type HostProjectNamed, type ProjectNamedResult, hostPlace, hostPlaceUrls, placeTokenOf, resolveDoorPlace, PLACE_PATH, IS_PROJECT_PATH, isProjectResult, NO_HOST_ANSWERED, type DoorProject, type HostHasProjectOptions, type HostProject, type IsProjectResult, } from './host.js';
export { DOOR_PROJECT_SAYS, DOOR_PLACE_SAYS, PLACE_PARAM, placeDefaults, type DoorPlace } from '../door.js';
export { neighbourPorts, portOf, readRegistration, registerAt, registerNotice, takesOver, registryDir, type Registered, type Registration, } from './registry.js';
export { anyPort, anyPortOrLeave, claimOrLeave, preferred, registerBound, serves, type DevServerLike, type HttpServerLike, type ServesOptions, type ServesPlugin, } from './plugin.js';
export { WORKER_LEAVING, WORKER_LISTENING, WORKER_STOP, WORKER_STOPPED, inWorker, isStop, type FromWorker, type LeavingStatus, type WorkerLeaving, type WorkerListening, type WorkerStop, type WorkerStopped, } from './worker.js';
export { doorOf, listTools, readNeighbour, readNeighbours, NEIGHBOUR_TIMEOUT_MS, type Neighbour, type NeighbourOptions, } from './neighbours.js';
export { findService, callServiceTool, fetchService, callerHeaders, vouchCaller, vouchHost, acceptTask, type AcceptTaskOptions, type TaskStarting, type VouchHostOptions, type FoundService, type FindServiceOptions, type CallServiceOptions, type VouchOptions, } from './services.js';
export { readJourney, readJourneys } from './journeys.js';
export { readPlans, readPlansFor, writePlan, type PublishedPlans, type PlanWritten } from './plans.js';
export { PLAN_FILE, PLAN_VERSION, type Plan, type PlanInput } from '../plan.js';
export { holdingsSpoken, readHoldings, writeHoldings, type HoldingsWritten } from './holdings.js';
export { HOLDINGS_FILE, HOLDING_KINDS, type HoldingKind, type EpicHoldings, type PartHoldings, type ProjectHoldings } from '../holdings.js';
export { readRuns, writeRuns, type RunsWritten } from './runs.js';
export { adoptRootFolder, copyIntoTree, ensureModuleDir, movedIntoTree, moveLeftIntoTree, projectOnTree, readMoved, readMoves, readSpaceHoldings, readSpacePlans, spaceFoldersUnder, walkSpaceFolders, type BadSpaceFolder, readSubtree, rootModuleSpace, type FoundSpace, writeSpaceHoldings, writeSpacePlan, writeSpaceOwn, SpaceFolderMissing, type SpaceHoldings, type SpacePlan, type TreeAdopted, type TreeCopy, } from './tree.js';
export { RUNS_FILE, RUNS_VERSION, RUN_RESULT_STATES, RUN_RESULT_KINDS, runEnded, runResultSchema, runsIn, latestRuns, type RunResult, type RunResultState, type RunResultKind, type PublishedRun } from '../runs.js';
export { errorsScript, fillPage, pageDocument, themeScript, ticketIn, withholdTicket, FRAMED_DEFAULT_THEME, type PageOptions } from './page.js';
export { mintTicket, refuseTicket, sameTicket, ticketOf, TICKET_REFUSAL } from './ticket.js';
export { readJsonBody, readJsonRequest, saysJson, BODY_METHODS, BODY_NOT_JSON, BODY_TOO_LARGE, MAX_BODY_BYTES, type BodyOptions, type BodyRead, type BodySource } from './body.js';
export { admits, asker, ELSEWHERE_REFUSAL, type Asker, type HeaderSource } from './gate.js';
export { bearerOf, carriesSecret, frameCode, frameCodes, hasSession, launchCode, launched, launchHeaders, launchSecret, mintLaunchSecret, requireSecret, sameLaunchCode, sessionCookie, sessionCookieName, withFrameCode, FRAME_CODE_MS, FRAME_PARAM, type FrameCodes, LAUNCH_PARAM, LAUNCH_SECRET_BYTES, LAUNCH_SECRET_ENV, SECRET_REFUSAL, SECRET_REFUSED, SESSION_REFUSAL, type SecretRefusal, } from './secret.js';
export { launchDir, launchKeyOf, launchSecretFile } from './launch-file.js';
export { doors, doorsFetch, doorsHandler, PAGE_PATHS, type Answer, type DoorFetch, type DoorHandler, type DoorRequest, type DoorResponse, type DoorsOptions, type DoorsPlugin, type DoorsServerLike, type Reply, type Stream, } from './doors.js';
export { ORIGINS_ELEMENT, TICKET_HEADER, originAmong } from '../page.js';
export { beforeDoors, beforeHandler, beforeInfo, requestOf, type Before, type BeforeInfo, type BeforePlugin, type BeforeServerLike, } from './before.js';
export { commitOf, establishBuild } from './build.js';
export { hostVouches, hostVouchUrls, settingsDoor, type HostVouchesOptions, type SettingsDoorOptions, type SettingsRead, } from './settings.js';
export { SETTINGS_PATH, SETTINGS_PASS_PATH } from '../settings.js';
export { askHost, hostAskUrls, mintServerPass, serverPassReply, spendServerPass, NO_HOST_TO_ASK, type AskedHost, type AskHostOptions, type ServerAnswers, } from './ask.js';
export { SERVER_ASK_PATH, SERVER_PASS_PATH, SERVER_METHODS, type ServerMethod } from '../server-ask.js';
export { answerMessageTool, forwarderRefuses, forgetMessageHosts, hostKeepsMessages, hostOnMessages, messageToolsFor, messageWaker, messageDelivery, knockNames, tokenName, DELIVERY_KEEP_MS, ASLEEP_EVERY_MS, DELIVERY_SAFETY_MS, DELIVERY_RETRY_MS, WAKE_EVERY_MS, WAKE_SETTLE_MS, type MessageToolAnswer, type MessageToolOptions, type MessageWaker, type MessageWakerOptions, type WakeSession, type DeliverySession, type MessageDelivery, type MessageDeliveryOptions, type DispatchOutcome, type DurableDeliveryOptions, placeTeller, tellDigest, TELL_EVERY_MS, type PlaceTeller, type PlaceTellerOptions, callToken, } from './messages.js';
export { callerTools, recordChange, recordOnStep, resolveCallerStep, recordOnSpace, recordSpaceChange, resolveCallerSpace } from './caller-step.js';
export { CALLER_STEP, CALLER_STEP_SAYS, callerStepOf, changeEntry, toolsForCaller, type CallerStep, type StepChange, CALLER_SPACE, CALLER_SPACE_SAYS, callerSpaceOf, type CallerSpace } from '../caller-step.js';
export { freshPlaceToken, issuePlaceToken, deliveryReply } from './adopt.js';
export { toolReporter, type ToolReporter, type ToolReporterOptions } from './tool-reports.js';
export { messageTools, isMessageTool, MESSAGE_TOOL_NAMES, ACT_ON_MESSAGES_SETTING, WAKE_ON_MESSAGES_SETTING, actsOnMessages, wakesOnMessages, typedMessages, markersNote, shortPath, type TypedOptions, pasted, deliveryFor, DELIVERY_STATES, RESUME_EVERY_MS, RESUME_MOST, type DeliveryState, type MessageToolDefinition, } from '../agent-messages.js';
export { callService, relayServiceCall, type CallThroughHostOptions, type Relayed, type RelayOptions } from './service-call.js';
export { watchKnownProjects, KNOWN_PROJECTS_EVERY_MS, KNOWN_PROJECTS_RETRY_MS, type KnownProjects, type KnownProjectsOptions, type KnownProjectsTick, } from './known-projects.js';
export { followNews, newsUrl, sseMessages, type FollowNewsOptions, type NewsFollowState, type NewsFollower } from './news.js';
export { hostTooOld, FIT_SAYS, type HostTooOld } from '../fit.js';
export { trafficNotes, TRAFFIC_FLUSH_MS, TRAFFIC_PENDING, type TrafficNotes, type TrafficNotesOptions, type TrafficCallSaid, } from './traffic.js';
export { trafficTarget, trafficPath, trafficCommand } from '../traffic.js';
export { attach, eventFrame, events, publish, streams, watching, EVENTS_BAD_TOPIC, EVENTS_FULL, MAX_EVENT_STREAMS, MAX_TOPIC_LENGTH, type EventRoute, type Initial, } from './events.js';
export { personEnv, utf8Locale, HOST_PATH_ENV, type PersonEnvOptions } from './person.js';
export { MAX_TOOL_STREAMS, MAX_TOOLS_WATCHES, TOOLS_LIST_CHANGED, TOOLS_RETRY_MS, TOOLS_WATCH_EVENT, TOOLS_WATCH_HEADER, markOfEventId, mcpPathOf, sayingListChanged, toolsChanged, toolsMark, toolStream, toolsWatch, wantsToolStream, wantsToolsWatch, } from './tools-changed.js';
export { checkoutOf, checkoutRootOf } from './checkout.js';
export { taskFolder, TASK_FOLDER_SAYS, type TaskFolder, type TaskFolderRefusal } from './task-folder.js';
export { workFactsOf } from './work.js';
export { checkToolCall, checkNotices } from './tools.js';
export { runUninstall, removeOwned, type UninstallOutcome, type UninstallStep } from './uninstall.js';
export { vouchPressPass } from './press-pass.js';
