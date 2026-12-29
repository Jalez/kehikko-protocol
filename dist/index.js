/**
 * The contract between a host and a module it frames.
 *
 * Shapes, and nothing else. Everything exported here is a type, a schema, a
 * constant, or a pure function over one of those. Nothing in this package reads
 * a file, opens a socket, holds state, or decides anything — see the README for
 * why that rule is load-bearing rather than tidy.
 */
export { PROTOCOL, WELL_KNOWN, MANIFEST_KIND, MESSAGE, MESSAGE_PREFIX, HOST_MESSAGES, MODULE_MESSAGES, MIN_HEIGHT, MAX_HEIGHT, REFRESH_EVERY_MIN, REFRESH_EVERY_MAX, HOLD_COVER_MS, LOADING_COVER_AFTER_MS, clampHeight, } from './constants.js';
export { LIMITS } from './limits.js';
export { MODULE_ID, MODE_ID, EPIC_SLUG, KEHIKKO_KEY, PROJECT_ID, PROTOCOL_VERSION, own, slugFrom } from './ids.js';
export { KEHIKOT_DIR, DATA_FILE, MODULE_FOLDER, KEHIKOT_IGNORE, moduleFolder, flatFolders, kehikotDir, moduleDir, moduleFile, within, ignoresKehikot, withKehikotIgnored, withoutKehikotIgnored, PROJECT_FILE, PROJECT_FILE_IGNORE, HOST_FOLDER, LEGACY_HOST_FOLDER, hostDir, hostFile, legacyHostFile, projectFile, projectFileSchema, readProjectFile, projectKey, ignoresProjectFile, withProjectFileIgnored, 
/* 2.136.0: `.kehikot/` mirrors the tree of spaces. */
TREE_MODULES, TREE_SPACES, STORAGE_TREE, MOVED_FILE, MOVES_FILE, SPACE_RECORD_FILE, spaceDir, spaceDirUnder, spaceFolder, } from './project.js';
export { STORAGE, storageOf, spaceHoldSchema, spaceHoldsSchema, spaceOfHeld, kehikotMoveSchema, kehikotMovesSchema, readKehikotMoves, movedEntrySchema, movedFileSchema, readMovedFile, relocateKehikotPath, treeModuleFolder, } from './tree.js';
export { DOOR_NAME, manifestSchema, speaks, partsDeclaration, scopesOf, showsProject, MODULE_CONDITIONS, REACTS_TO, REACTION_NAMES, TAGS, TAG_NAMES, } from './manifest.js';
/* A module's scope: what its content belongs to, the modes it can work at and the default (2.29.0). */
export { MODULE_SCOPES, SCOPE_NAMES, SCOPE_MEANS, DEFAULT_SCOPE, readScope, scopeNeedsEpic, supportedScopes, defaultScope, supportsScope, activeScope, scopeSaysOf, toldScope, } from './scope.js';
/* What a module's MCP door agrees with every other's. See `door.ts`. */
export { DOOR_ARGUMENTS, DOOR_ARGUMENTS_BEFORE, DOOR_PROJECT_SAYS, DOOR_PLACE_SAYS, PLACE_PARAM, PLACE_TOKEN, doorPlaceSchema, lookingSchema, placeResult, placeIssueSchema, placeDoorsSchema, everywhereSkillSchema, recordedPlaceResult, RECORDED_PLACE_PATH, PLACE_FACTS_PARAM, placeDefaults, doorContext, SHOW_OUTCOMES, showAnswerSchema, SHOW_OUTPUT_SCHEMA, DONE_STATES, doneItemSchema, doneAnswerSchema, doneAnswer, DONE_OUTPUT_SCHEMA, doorToolSchema, toolEffect, TOOL_EFFECTS, } from './door.js';
export { CAPABILITIES, CAPABILITY_NAMES, METHODS, METHOD_NAMES, methodParams, trackerScopeOf, methodResults, resultSchemaFor, navigationResult, NAVIGATION_OUTCOMES, foldResult, FOLD_OUTCOMES, expandResult, EXPAND_OUTCOMES, settingsOpenResult, SETTINGS_OPEN_OUTCOMES, partsSetResult, PARTS_SET_OUTCOMES, activitySetResult, ACTIVITY_SET_OUTCOMES, locationSetResult, LOCATION_SET_OUTCOMES, addressOpenResult, ADDRESS_OPEN_OUTCOMES, projectPickResult, projectsMineResult, pickedProject, PICK_OUTCOMES, epicSpine, epicsListResult, partsGetResult, dispositionsGetResult, REPORTED_STAGES, } from './methods.js';
export { ACTIVITY_STATES, ACTIVITY_PRIORITIES, activityItemSchema, activityQuestionSchema, INBOX_VIA, 
/* 2.120.0: the reporter's own conversation an item is about. */
reportedSession, activityItemsSchema, worstActivity, EVENT_ID, inboxEventSchema, inboxEventsSchema, declaredEvent, EVENT_SOUNDS, SOUND_KEY, eventSoundOf, } from './activity.js';
export { contextSchema, CONTEXT_SCOPES, scopeOf, passageSchema, sectionSchema, codeLocationSchema, sharedLocationSchema, repoPath, CODE_SIDES, LOCATION_INTENTS, COMMIT_SHA, locationStands, samePlace, locationLabel, sharedAddressSchema, webAddress, addressRefusal, isWebAddress, addressIsNews, addressLabel, ADDRESS_INTENTS, ADDRESS_SLOT, addressSlot, ADDRESS_SLOTS_MOST, slotKeyOf, withSlotted, LOOPBACK_HOSTS, showingSchema, containerSchema, helloSchema, contextMessageSchema, responseSchema, responseFailureReasons, DECLINED_REASONS, declinedFields, gotoSchema, eventSchema, readySchema, requestSchema, resizeSchema, wentSchema, filtersSchema, filterGroupSchema, filterOptionSchema, filterChoiceSchema, dispositionSchema, DISPOSITIONS, clearableSchema, clearSchema, refreshableSchema, refreshSchema, headerSchema, HEADER_ICONS, pinnedRuns, signalRun, optionSections, headerItemSchema, headerItemsSchema, headerOptionSchema, optionBindingSchema, pressSchema, optionPressSchema, pressedSchema, openedSchema, 
/* 2.120.0: where a page put the person after Go to it. */
landedSchema, LANDINGS, LANDED_WAIT_MS, LAND_WITHIN_MS, LANDED_SINCE, landedWaitFor, coveredSchema, visibleSchema, inboxMessageSchema, pointerSchema, POINTER_PHASES, pageErrorSchema, refusedSchema, dragSchema, dropSchema, pagePointSchema, DRAG_PHASES, findSchema, findResultSchema, findOpenSchema, drawnSchema, loadingSchema, unsavedSchema, unsavedResultSchema, FIND_STEPS, PAGE_ERROR_WHERE, footerSchema, footerItemSchema, footerItemsSchema, footerPressRefusal, pressableFooterItem, inputFooterItem, footerDraws, meterSaid, footerLayout, footerModeFor, FOOTER_ALIGNS, FOOTER_LEVELS, FOOTER_KINDS, FOOTER_KINDS_2_38, FOOTER_PRESSABLE, FOOTER_ICONS_BELOW, FOOTER_MERGE_BELOW, PRESS_PLACES, RUN_CARRIES, runCopySchema, runOpenSchema, runOpenRefusal, HEADER_ITEM_SHAPES, checkPressable, headerIdSchema, headerLabelSchema, pressValueSchema, pressRefusal, HEADER_KINDS, HEADER_MENUS, HEADER_MENU_NAMES, RUN_STATES, RUN_SURFACES, hostMessageSchema, moduleMessageSchema, looksLikeWireMessage, } from './wire.js';
export { TRACKERS, TRACKER_KINDS, TRACKER_STATES, TRACKER_DETAILS, PIPELINE_STATES, REVIEW_STATES, LINK_RELATIONS, MISSING_REASONS, REFRESH_OUTCOMES, TRACKER_REFRESH_WITHIN_MS, trackerRowSchema, trackerLinkSchema, trackerFileSchema, trackerDetailSchema, trackerSourceSchema, trackerMissingSchema, trackerReadingResult, trackerMergesParams, trackerMergesResult, trackerRefreshResult, trackerSignalSchema, trackerChangedAt, trackerColumnSchema, trackerBoardSchema, trackerColumnsResult, TRACKER_IMAGE_TYPES, TRACKER_IMAGE_REFUSALS, trackerImageResult, TRACKER_SHOT_TYPES, TRACKER_SHOTS_REFUSALS, TRACKER_SHOTS_WITHIN_MS, trackerArchiveId, trackerShotArchiveSchema, trackerShotsResult, trackerShotSchema, trackerShotsOpenResult, REVIEWER_STATES, MY_ROLES, trackerReviewerSchema, trackerDiscussionsSchema, LAST_ACTIVITY_KINDS, trackerActivitySchema, trackerStackSchema, trackerPersonSchema, trackerBranchSchema, COMMENT_KINDS, trackerCommentSchema, trackerCheckSchema, trackerCommitSchema, trackerMilestoneSchema, trackerForkSchema, WORK_ITEM_TYPES, avatarUrlSchema, isHttpsUrl, readTrackerRef, spellTrackerRef, } from './tracker.js';
export { PART_ID, partSchema, partsSchema, listedPartSchema, partListSchema, partIdFor, partsFor, PARTS_BEFORE_1_2, pickedParts, isFocused, refInFocus, partInFocus, focusCount, PAPER_MODULE, partFile, isPartFile, paperFileOf, partsOfFile, pickedFiles, fileInFocus, partDocument, isPartDocument, documentOf, pickedDocuments, anchorInFocus, narrowToFocus, emptySaid, focusSentence, FOCUS_WHERE, sameParts, } from './parts.js';
/* What a module can open when pointed at, and what a restart of it ends (2.33.0). */
export { OPENS, HOLDS, opensSchema, holdsSchema, opensOf, canOpen, holdsOf, holdsLiveSessions, } from './abilities.js';
/* What goes in the header and what in the footer, and the advice that points out a misplacement (2.47.0). */
export { rowsAdvice } from './rows.js';
/* Find: the host's bar and the page's search, and the one matching rule (2.69.0). */
export { FIND_DIRECTIONS, findOptionsFields, findCountFields, findQuerySchema, findMatches, stepMatch, findSaid, } from './find.js';
/* How the host's revealed header and footer meet a module's page: push, or over and `kehikot.covered` (2.42.0). */
export { REVEAL_MODES, revealModeSchema, revealModeOf, coveredFields, NOT_COVERED, keepInView, } from './reveal.js';
/* How to use a module, in its own words, for a person: plain text a host draws as headings and bullets (2.52.0). */
export { HELP_LIMITS, helpSchema, helpSectionSchema, helpOf, hasHelp, } from './help.js';
/* A module's own introduction, as slides a host shows in its introduction dialog (2.57.0). */
export { INTRO_VIEW, INTRO_LIMITS, INTRO_TONES, INTRO_MOTIONS, introSchema, introSlideSchema, introArtSchema, introShapeSchema, introPaneSchema, introBoxSchema, introRowsSchema, introDotSchema, introLineSchema, introTextSchema, introPointerSchema, introOf, hasIntro, introSeconds, introFromFile, INTRO_FILE, INTRO_FILE_BYTES, } from './intro.js';
/* What an agent session is told about the modules around it, one wording for every agent module (2.36.0). */
export { AGENT_SAYS_MAX, NOTES_MOST, agentSaysSchema, agentSaysOf, absentSaysOf, oneLine, sessionModuleSchema, absentModuleSchema, placeWords, moduleLine, absentLine, researchLine, finishLine, mapLine, MAP_TOOL_NAMES, parentLine, spacesWorkLine, treeLine, startNotes, changeNotes, sessionNotes, NOTES_VERSION, NOT_LOADED, UPDATED_HEAD, KEHIKKO_SKILLS_TOOL, KEHIKKO_SKILLS_HEAD, kehikkoSkillMark, subagentNotes, guardLine, GUARDS_HEAD, AGENT_CHANGES_MOST, agentChangeSchema, agentChangesSchema, hostChangesSchema, changesBetween, changedSince, CHANGED_SINCE_HEAD, CHANGED_TOOLS_LINE, } from './notes.js';
/* What a release changed for agents, read from its notes' "For agents" section (2.62.0). See `agent-changes.ts`. */
export { FOR_AGENTS, forAgentsOf, withoutForAgents, notesVersion, agentChangesFrom } from './agent-changes.js';
/* The release-note format: each change a headline of a few words under its kind, the detail optional (2.170.0). See `release-notes.ts`. */
export { NOTE_GROUPS, HEADLINE_WORDS, NOTE_DETAIL_MOST, NOTE_CHANGES_MOST, headlineWords, splitChange, parseReleaseNote, checkReleaseNote, changeFailures, checkNoteLine, kindHint, 
/* The version rule every release follows (2.175.0). */
bumpFor, checkVersion, largestKind, parseVersion, versionText, SEMVER_RULE, } from './release-notes.js';
/* How an agent session's turn ended, one rule for every agent module (2.55.0), and the reminder after a stall (2.56.0). See `turns.ts`. */
export { TURN_KINDS, TURN_EVENTS, RESEARCH_COMPLETE_EVENT, DECISION_EVENT, REFUSED_EVENT, STALLED_EVENT, TELL_FINISHED_TOOL, REFUSAL_CHOICES, turnQuestion, refusalEnd, tellFinishedTool, readTellFinished, toldReply, refusalOf, refusalWords, turnEnd, stopBlockReason, TURN_REMINDER, TURN_REMINDER_DELAY_MS, TURN_REMINDER_OWN_MS, REMIND_TURN_SETTING, remindsTurnEnd, shouldRemind, turnReminder, } from './turns.js';
/* 2.58.0: an agent module drawn as a tile when its box is small. See `tile.ts`. */
export { TILE_ACTIONS, TILE_BADGES, TILE_BELOW, TILE_LEAVE_PX, TILE_LOOKS, TILE_NEEDS_YOU, TILE_NOTE_MS, expandDeclined, isTile, tileItemOf, tileRoom, tileStateOf, unreadWords, } from './tile.js';
/* A kehikko's own skills, written by the person for every agent session on it (2.53.0). See `kehikko-skills.ts`. */
export { KEHIKKO_SKILL_LIMITS, kehikkoSkillDescription, kehikkoSkillText, kehikkoSkillIssue, kehikkoSkillSchema, kehikkoSkillsSchema, } from './kehikko-skills.js';
/* Messages between agent sessions, kept by the host (2.41.0). See `agent-messages.ts`. */
export { sessionAddressText, MESSAGE_THREAD, MESSAGE_SEND_OUTCOMES, MESSAGE_TOOL_NAMES, MESSAGES_HEAD, MESSAGES_HEAD_ACT, ACT_ON_MESSAGES, ACT_ON_MESSAGES_SETTING, WAKE_ON_MESSAGES_SETTING, actsOnMessages, wakesOnMessages, messagesHead, shouldWake, wakeMessages, wakeLine, wakeName, DELIVER_MOST, DELIVERY_STATES, DELIVERY_ACTS, RESUME_EVERY_MS, RESUME_MOST, MESSAGES_TYPED_READ_ONLY, typedBody, typedFrame, typedMessages, markersNote, shortPath, clipText, MARK_OPEN, MARK_CLOSE, messageTellParams, pasted, deliveryFor, NOTES_MESSAGES_MOST, MESSAGE_KINDS, messageChoicesSchema, messageSayParams, messagePostParams, messageNotifyParams, messageNotifySessionParams, messageMineParams, messageEndedSchema, messageMineResult, isPersonMessage, isModuleMessage, MODULE_MESSAGES_TYPED, PERSON_MESSAGE_AUTHORITY, PERSON_MESSAGES_HEAD, PERSON_MESSAGES_SETTING, sendsAsPerson, agentSessionRefSchema, messagePlaceSchema, messageToSchema, messageFromPlaceSchema, agentMessageSchema, messageSendParams, messageReadParams, messageSendResult, messageReadResult, messagePeekParams, messagePeekEntry, messagePeekResult, messageWithdrawParams, messageWithdrawResult, WITHDRAW_MOST, quotedBody, messageToWords, messageLine, messagesNotes, messagingLine, messagingUnlistedLine, doorCarriesPlace, isMessageTool, messageTools, readMessagesText, sentText, PLACE_TOKEN_ARG, PLACE_TOKEN_LINE, OLDER_MESSAGE_DOOR, NOT_PLACED_HEAD, placeTokenLine, placeTokenIn, notPlacedText, } from './agent-messages.js';
/* Going to another project, and asking for one thing to be shown there (2.28.0). */
export { NAVIGATES, NAVIGATES_NAMES, SHOW_SUBJECTS, navigatesSchema, showSubject, showsSchema, showAskSchema, sharedShowSchema, showIsNews, showsOf, canShow, navigatesOf, gotoProject, gotoProjectIsId, } from './show.js';
/* Run results any module publishes for the work they are for (2.27.0). The file is opened behind `/serve`. */
export { RUNS_FILE, RUNS_VERSION, RUN_RESULT_STATES, RUN_RESULT_KINDS, runEnded, runResultSchema, runsIn, latestRuns, } from './runs.js';
/* What a module holds for an epic's parts, as it publishes it. The file is opened behind `/serve`. */
export { HOLDINGS_FILE, HOLDINGS_VERSION, HOLDING_KINDS, spokenIn, holdingsOfFolders, spokenOfFolders, } from './holdings.js';
export { JOURNEYS_MODULE, JOURNEYS_FILE, journeyStepSchema, journeyGroupSchema, stepsFromSchema, journeyRecordSchema, journeysDocumentSchema, journeyIn, journeySlugs, stepsOf, stepPart, partIdsOf, partsOf, planOfJourney, } from './journey.js';
/* An epic's plan — steps, phases, order and gates — as any module publishes it in `steps.json`, and the union a host answers `steps.list` with (2.21.0). See `plan.ts`; the file is opened behind `/serve`. */
export { PLAN_FILE, PLAN_VERSION, PLAN_ID, PLAN_GATE_KINDS, PLAN_GATE_KIND_NAMES, planPhaseSchema, planGateSchema, planDoneSchema, planStepSchema, planSchema, planIn, plansIn, phaseOf, providedStepSchema, providedPhaseSchema, stepsProviderSchema, stepsListResult, plansUnion, plansOfFolders, planMarkSchema, planAsideSchema, } from './plan.js';
/* Whose turn a step is, read and never stored: `steps.status`, its rule and the plan-wide reading a host answers with (2.119.0). See `step-status.ts`. */
export { STEP_TURNS, STEP_TURN_NAMES, STEP_RUN_STATES, STEP_RUN_STATE_NAMES, STEP_REF_STATES, stepRunSchema, stepRefSchema, stepDecisionSchema, stepStatusSchema, stepsStatusResult, turnOf, decisionAgent, stepsStatusOf, stepIsDone, gateOpen, refSettled, runStateOf, } from './step-status.js';
/* A step's record, one timeline any module adds to and the host keeps (2.124.0). See `step-record.ts`. */
export { RECORD_KINDS, RECORD_KIND_NAMES, RECORD_ID, RECORD_ADD_OUTCOMES, recordBySchema, takeBackSchema, recordRowSchema, recordEntrySchema, recordAddParams, recordAddResult, recordReadParams, recordReadResult, recordKey, recordKeyOf, sameStep, nextRecordAt, recordRowOf, recordAfter, recordKept, } from './step-record.js';
/* Sections contributed beside a step's record, laid out by order and named by nobody (2.124.0). See `sections.ts`. */
export { SECTION_PLACES, SECTION_STEP, SECTION_EPIC, SECTION_PROVIDER, SECTION_ID, stepSectionSchema, sectionsSchema, sectionsFor, sectionView, } from './sections.js';
/* Door tools that act on the calling conversation's own step, by its token alone (2.124.0). See `caller-step.ts`. */
export { TOOL_ACTS, TOOL_ACT_NAMES, CALLER_STEP, CALLER_STEP_NAMING, CALLER_STEP_REFUSALS, CALLER_STEP_SAYS, CALLER_SPACE, CALLER_SPACE_NAMING, CALLER_SPACE_SAYS, callerSpaceOf, actsOnCallerStep, toolsForCaller, onlyReads, callerStepOf, stepChangeSchema, callerStepAnswerSchema, changeEntry, } from './caller-step.js';
/* Preparing: a conversation that only reads fills a draft a module keeps (2.126.0). See `caller-draft.ts`. */
export { CALLER_DRAFT, CALLER_DRAFT_NAMING, CALLER_DRAFT_REFUSALS, CALLER_DRAFT_SAYS, actsOnCallerDraft, callerDraftOf, preparingRefuses, } from './caller-draft.js';
/* Links between spaces, a space's state on the Spaces Map, and what shares means (2.121.0). See `space-links.ts`. */
export { SPACE_LINK_KINDS, SHARES_MEANS, BLOCKS_MEANS, SPACE_LINK_MEANS, SIBLINGS_SHARE, SPACE_LINKS_VERSION, spaceLinkBySchema, spaceLinkSchema, spaceLinksFileSchema, emptySpaceLinks, normalLink, linkKey, pathsNest, loopOf, linkRefusal, sharesOf, blockersOf, SPACE_STATES, SPACE_STATE_NAMES, SPACE_STATE_WORDS, STATE_ICONS, spaceStateOf, summaryStateOf, SPACE_LEFT, SPACE_LEFT_NAMES, spaceLeftOf, } from './space-links.js';
/* A space's sub-spaces as an ordered chain to done: order, unconnected, next up (2.145.0). See `space-chain.ts`. */
export { chainEdges, chainOf, nextUpLine, unconnectedLine } from './space-chain.js';
/* Threads between conversations, derived from their messages (2.121.0). See `threads.ts`. */
export { threadsOf } from './threads.js';
/* The project orchestrator: what wakes it (only what concerns it), its digest, its watches and its limits (2.122.0). 2.128.0: a space's parent runs it over its own sub-spaces. See `orchestrator.ts`. */
export { SESSION_ROLES, ORCHESTRATOR_ROLE, ORCHESTRATION, ORCHESTRATOR_SETTINGS, PARENT_TOOL_NAMES, SUB_SPACES_HEAD, subSpacesMarker, CHILD_KINDS, ORCHESTRATION_EVENTS, ORCHESTRATION_EVENT_KINDS, orchestrationStepSchema, RUN_WAITS, ORCHESTRATOR_ACTS, WATCH_FIRES, WATCH_WHEN_NAMES, WATCH_ID, watchOpen, watchMatches, concernsOf, watchAboutSchema, watchSchema, watchRemoveSchema, watchUntil, watchRefusal, wakePace, heartbeatAfterMs, digestName, PARENT_DIGEST_LAST, parentDigest, } from './orchestrator.js';
/* What a module publishes for others to read, and whether it runs agent sessions that load skills (2.21.0). See `provides.ts`. */
export { PROVIDES, PROVIDED_NAMES, providesSchema, agentSessionsSchema, providesOf, loadsSkills, installsSkills, skillPrefixOf, } from './provides.js';
/* No blank module (2.149.0): how the kehikko's agent spells a skill (`context.agent`), and the words of a module's empty state. See `get-started.ts`. */
export { SKILL_PREFIXES, skillPrefixSchema, contextAgentSchema, skillCommand, GET_STARTED_WORDS, } from './get-started.js';
/* Services: one module provides, others consume, neither names the other (2.81.0). See `services.ts`, docs/services.md. */
export { SERVICES, SERVICE_NAMES, SERVICE_NAME, serviceName, servicesSchema, serviceDescriptor, servicesOf, servicesFindParams, servicesFindResult, serviceProviderSchema, providerOf, WORK_QUEUE, WORK_KINDS, WORK_COMMAND, WORK_LABEL, WORK_PORTS, WORK_PERSON, LEASE_PORTS_MOST, leaseLineFor, workQueueSchema, workRunLine, workQueueSaid, DOCUMENT_PROPOSALS, REVIEW_DRAFTS, CHECKLIST_HOLDER, WORK_STATUS, DIAGRAM_WRITER, DIAGRAM_KINDS, SERVICE_EPIC, SERVICE_SPACE, SERVICE_CALLER_HEADER, SERVICE_PASS_HEADER, serviceTool, servicePath, documentProposalsSchema, reviewDraftsSchema, checklistHolderSchema, workStatusSchema, workJobSchema, workJobsIn, diagramWriterSchema, documentRoot, documentsFolder, 
/* 2.91.0 */
AGENT_SETUP, AGENT_CLI, agentSetupSchema, 
/* 2.88.0 */
HOST_CALLER, HOST_PASS_PATH, CONVERSATIONS_FINDER, AGENT_TASKS, conversationsFinderSchema, conversationsFindParams, conversationCandidateSchema, conversationsFindResult, candidatesIn, conversationsBringParams, conversationsBringResult, sameConversationPlace, SERVICE_SESSION, agentTasksSchema, AGENT_TASK_BRIEF_MAX, agentTaskStartParams, agentTaskStartResult, agentTaskView, AGENT_TASK_ANSWER_MS, agentTaskStopParams, agentTaskStopResult, AGENT_TASK_STOP_OUTCOMES, tasksStop, tasksReportParams, tasksReportResult, restartToken, workHoldParams, workHoldResult, restartReleaseParams, restartReleaseResult, 
/* 2.85.0 */
PAGE_VIEWER, CUE_TARGETS, MODULE_FOLDERS, KEHIKOT_FOLDER, pageViewerSchema, cueTargetSchema, cueTargetsSchema, ownedFolderSchema, moduleFoldersSchema, foldersOwned, CHECKLIST_JSON, checklistItemJson, checklistJson, checklistListsJson, holderTakesJson, checklistJsonIn, CHECKLIST_STATES, CHECKLIST_REF_TYPES, checklistForRef, checklistAnswerParams, sessionsPlaceOfParams, sessionsPlaceOfResult, 
/* 2.144.0: the space a session is filed under, at any depth. */
placeOfSpace, 
/* 2.86.0 */
workWantSchema, WORK_WANT_DEFAULTS, workWant, wholeSuite, wantsQueued, AGENT_DELIVERY, agentDeliverySchema, agentDeliverParams, agentDeliverResult, adoptWays, 
/* 2.116.0 */
serviceAskerSchema, 
/* 2.117.0 */
TASK_TAKES, taskBranchSchema, taskFolderSchema, taskStepSchema, taskTaken, tasksTake, 
/* 2.126.0 */
DRAFT_ID, PREPARE_SAYS, prepareRefused, taskDraftSchema, tasksPrepare, 
/* 2.123.0 */
STEPS_BRIEF, STEPS_BRIEF_MAX, stepsBriefSchema, stepsBriefParams, stepsBriefResult, 
/* 2.127.0 */
CHECKOUTS_KEEPER, checkoutsKeeperSchema, CHANGES_TAKE_BACK, takeBackServiceSchema, } from './services.js';
/* The worktrees Kehikot made, and the one module that removes them (2.127.0). See `checkouts.ts`. */
export { FULL_COMMIT_SHA, CHECKOUTS_MAX, CHECKOUT_DEFAULTS, CHECKOUT_REMOVE_WHYS, CHECKOUT_REMOVE_OUTCOMES, checkoutsListParams, checkoutsListResult, madeCheckoutSchema, checkoutRemoveParams, checkoutRemoveResult, checkoutSizesParams, checkoutSizesResult, checkoutSizeSchema, mergedCheckout, } from './checkouts.js';
/* The spaces' map, read and edited by a module (2.132.0). See `space-map.ts`. */
export { CONTENT_SPACES, PARENT_MARKS, SPACE_LINK_ACTS, AGENT_LINK_ACTS, SPACE_EDIT_OUTCOMES, SPACE_EDIT_SAYS, SPACE_PRESSED_METHODS, spacesTreeParams, spacesTreeResult, spacesLinksParams, spacesLinksResult, spaceEdgeSchema, spacesStatesParams, spacesStatesResult, spaceStateRowSchema, spacesLinkParams, spacesLinkResult, spacesParentParams, spacesParentResult, 
/* 2.144.0: a new space at any depth. */
spacesCreateParams, spacesCreateResult, spaceLinkCallRefusal, spaceLinkOwnerRefusal, 
/* 2.161.0: the one rule for the methods only a page asks on the person's press. */
spacePressRefusal, 
/* 2.134.0: each space's kehikko, and the plans' steps started or not. */
spaceKehikkoSchema, spaceMapNodeSchema, spaceStepRowSchema, } from './space-map.js';
/* A space's sections, which group its sub-spaces, at every depth (2.158.0). See `space-sections.ts`. */
export { SPACE_SECTION_ID, SPACE_SECTION_ACTS, spaceSectionSchema, spaceSectionsSchema, childSectionSchema, sectionsRead, sectionIdFor, sectionOf, bySection, editSections, spacesSectionsParams, spacesSectionsResult, } from './space-sections.js';
/* A space's summary: what it provides, in at most LIMITS.SPACE_SUMMARY_WORDS words, at every depth (2.159.0). See `space-summary.ts`. */
export { summaryWords, summaryText, summaryRefusal, summaryRead, spaceSummarySchema, spaceSummaryInput, missingSummaryLine, spacesDescribeParams, spacesDescribeResult, } from './space-summary.js';
/* Space runs: the runs spaces started, at work and waiting, the limits, and the person's cancel of a waiting one (2.161.0). See `space-runs.ts`. */
export { CONTENT_SPACES_EVERYWHERE, SPACE_RUNS_PROJECTS_MOST, spaceRunsProjectSchema, SPACE_RUN_ID, SPACE_RUN_LIMITS, spaceRunBySchema, spaceRunSchema, spaceRunWaitsSchema, spaceWaitingSchema, spaceRunLimitsSchema, spacesRunsParams, spacesRunsResult, spacesUnqueueParams, spacesUnqueueResult, } from './space-runs.js';
/* What a host says it answers, in the greeting's two fields (2.118.0): more than 64 methods, without breaking a released module. */
export { ANSWERS_METHODS, ANSWERS_MORE_METHODS, answersMoreSchema, readAnswers, splitAnswers } from './answers.js';
/* A page shown in a window of its own, on the person's press and their yes, every time (2.117.0). */
export { PAGE_WINDOW_OUTCOMES, PAGE_WINDOW_SAYS, pageBytes, pageWindowDeclined, pageWindowFits, pageWindowOffered, pageWindowParams, pageWindowResult, pageWindowSaid, pageWindowUnavailable, readPageWindow, } from './page-window.js';
/* A native view: a web page drawn by the app itself in part of a module's frame, driven over DevTools (2.205.0). */
export { NATIVE_CLOSE_OUTCOMES, NATIVE_OPEN_OUTCOMES, NATIVE_PLACE_OUTCOMES, NATIVE_SIDE_MOST, NATIVE_SURFACE_ID, nativeCloseParams, nativeCloseResult, nativeOpenParams, nativeOpenResult, nativePlaceParams, nativePlaceResult, nativeRect, nativeUrl, } from './native-view.js';
/* A module calls another module's service through the host (2.116.0): what is open, and the pure reading of a call. */
export { AGENT_TASK_CALL_BRIEF_MAX, SERVICE_CALL_OUTCOMES, SERVICE_CALL_SAYS, SERVICE_OP, SERVICE_OPS, agentTaskCallAnswer, agentTaskCallBody, AGENT_TASK_STOP_CALL_OUTCOMES, STOP_SAYS, agentTaskStopCallAnswer, agentTaskStopCallBody, agentTaskStopRequest, askerIn, callDeclined, callUnavailable, closedSaid, jsonBytes, openOp, plainWords, readServiceCall, refuseRelayed, serviceAnswer, serviceCalled, serviceGiven, serviceRequest, servicesCallParams, servicesCallResult, stepOfCall, stopCannotNoRoute, stopNotYours, stopTarget, asksPerson, stopTold, whySaid, } from './service-calls.js';
export { CONTENT_HOST, CONTENT_STEPS, CONTENT_STEP_STATUS, CONTENT_STEP_RECORD, CONTENT_MESSAGES, contentChangeSchema, contentSignalSchema, contentStamp, } from './content.js';
/* 2.146.0: news — re-read on a push, never on a timer. See `news.ts`. */
export { NEWS_COALESCE_MS, NEWS_FOR_METHOD, NEWS_TRACKER, NewsReader, newsStamp } from './news.js';
/* 2.179.0: the host's own topics, the module→host facts topic, and `/host/news`, the feed for a module's server. */
export { NEWS_INBOX, NEWS_NOTICES, NEWS_PROJECTS, NEWS_REGISTRY, NEWS_ORCHESTRATION, NEWS_FACTS, NEWS_GLOBAL_TOPICS, NEWS_ALSO_HELD_BY, NEWS_TOPICS, NEWS_PATH, NEWS_SINCE, NEWS_BEAT_MS, NEWS_MOST_TOPICS, NEWS_KEPT, NEWS_SAFETY_MS, newsTopicMethods, newsRevision, newsSeq, newsHelloSchema, newsMovedSchema, newsEvent, newsTopicsOf, } from './news.js';
export { notificationPayload, callPayload, EXTENSIONS, EXTENSION_NAMES, known, schemaFor, } from './extensions.js';
export { CITE_STATUSES, CITE_MARKER, parseSource, serialiseSource, uncitable, markersIn, replaceMarkers, normaliseQuote, findQuote, resolveSource, linesOf, } from './citations.js';
/* The names a module's server and its own page agree on. See `page.ts`. */
export { PAGE_BACKGROUND, ROOT_ELEMENT, THEME_KEY, THEME_PARAM, ORIGINS_ELEMENT, TICKET_ELEMENT, TICKET_HEADER, FRAME_PARAM, originAmong, TICKET_REFUSED, PAGE_ERRORS_MAX, STACK_LINES, PAGE_BACKGROUNDS, BACKGROUND_ATTR, BACKGROUND_CSS, BACKGROUND_KEY, BACKGROUND_PARAM, BACKGROUND_STYLE_ID, PAGE_MARK, backgroundOf, } from './page.js';
/* What a module's server is built from, and how two builds compare. See `build.ts`. */
export { BUILD_ELEMENT, BUILD_HEADER, PACKAGE_VERSION, REFUSAL_HEADER, START_HEADER, START_TOKEN, START_TOKEN_ENV, buildIsStale, buildSchema, buildStamp, compareBuilds, describeBuild, readBuild, sameCode, sameProcess, startTokenOf, startVerdict, } from './build.js';
/* Agent skills a module offers, and where it serves them (2.5.0); what each needs on the kehikko: modules by id (2.12.0) or what a module provides (2.21.0). See `skills.ts`. */
export { SKILL_NAME, SKILLS_PATH, skillPath, isSkillName, skillNameSchema, moduleSkillSchema, moduleSkillsSchema, skillNeedsSchema, skillNeedSchema, NEED_KINDS, needParts, needKey, meetsNeed, needSaid, neededIds, isKehikkoBound, missingNeeds, skillsThatLoad, startingSkills, skillTextBytes, skillTextIssue, } from './skills.js';
/* The icon a module is known by, as a key a host draws: `lucide:<name>` or `brand:<slug>` (2.14.0). See `icon.ts`. */
export { MODULE_ICONS, MODULE_ICON_SETS, LUCIDE_MODULE_ICONS, BRAND_MODULE_ICONS, isModuleIcon, moduleIconParts, } from './icon.js';
/* A module's server asking the host what its page would be told (2.19.0). See `server-ask.ts`; the asking is `askHost` in `/serve`. */
export { SERVER_ASK_PATH, SERVER_PASS_PATH, SERVER_METHODS, SERVER_PROJECT_METHODS, needsProject, SERVER_PASS, SERVER_ASK_REFUSALS, serverAskSchema, serverAskResult, serverPassResult, } from './server-ask.js';
/* A module's settings, shown and changed in the host, read and written by the module at its door (2.15.0). See `settings.ts`. */
export { SETTING_TYPES, SETTING_SCOPES, SETTING_KEY, SETTINGS_ASKERS, SETTINGS_PASS, SETTINGS_PATH, SETTINGS_PASS_PATH, SETTINGS_SET_OUTCOMES, SETTINGS_SAYS, DOOR_CAPABILITIES, DOOR_METHODS, DOOR_METHOD_NAMES, doorMethodParams, doorMethodResults, offersDoorCapability, settingKeySchema, settingChoiceSchema, settingFieldSchema, settingsDeclarationSchema, settingsGetResult, settingsSetResult, settingsPassResult, settingsPassAboutSchema, settingValueIssue, settingsSetRefusal, settingsValues, } from './settings.js';
/* Traffic: the calls Kehikot and its modules make and receive on this computer, with their reasons (2.20.0). See `traffic.ts`; a module's server notes its own with `trafficNotes` in `/serve`. */
export { TRAFFIC_SIDES, TRAFFIC_VIA, TRAFFIC_REPORTERS, TRAFFIC_CACHE, TRAFFIC_HOST_BY, TRAFFIC_REDACTED, TRAFFIC_NOTE_OUTCOMES, trafficNoteSchema, trafficCallSchema, trafficCallerSchema, TRAFFIC_CALLER_KINDS, TRAFFIC_CALLER_HOW, trafficBudgetSchema, trafficShareSchema, trafficAllowanceSchema, trafficAccountSchema, trafficLimitsSchema, trafficWorkerSchema, TRAFFIC_WORKER_BUSY, TRAFFIC_WORKERS_MAX, trafficConnectionSchema, trafficProcessesSchema, trafficReadResult, trafficNoteResult, trafficTarget, trafficPath, trafficCommand, looksSecret, } from './traffic.js';
/* Which version each piece of the protocol arrived in, and whether a module and a host fit (2.22.0). See `since.ts`, `fit.ts`, docs/fit.md. */
export { SINCE, SINCE_FLOOR, METHOD_SINCE, CAPABILITY_SINCE, SERVER_METHOD_SINCE, DECLARATION_SINCE, DECLARATION_NAMES, TRACKER_FIELD_SINCE, TRACKER_DETAIL_FIELD_SINCE, TRACKER_COMMENT_FIELD_SINCE, TRACKER_ACTIVITY_FIELD_SINCE, PROPOSAL_FIELD_SINCE, INBOX_ITEM_FIELD_SINCE, INBOX_LOG_ROW_FIELD_SINCE, INBOX_NEXT_FIELD_SINCE, ACTIVITY_FIELD_SINCE, SESSION_FIELD_SINCE, WIRE_SINCE, PIECE_SAID, REMOVED, sinceOf, removedIn, pieceSaid, versionParts, compareVersions, newerVersion, versionSaid, } from './since.js';
export { needsOf, fitOf, fitSaid, tooOldOf, hostTooOld, FIT_SAYS, } from './fit.js';
/* Guards: the shell commands (2.61.0) and file edits (2.78.0) a placed module holds agent sessions to, the rules that decide, and the one entry for any tool call (2.80.0). See `guards.ts`. */
export { GUARD_TOOLS, GUARD_ACTIONS, GUARD_ESCAPE_ENV, GUARD_PLACEHOLDER, GUARD_LIMITS, GUARD_ID, GUARD_PATTERN, GUARD_SCRIPT, guardSchema, guardsSchema, placedGuardSchema, placedGuardsSchema, templateOk, shellCommands, shellQuote, unwrapped, commandsRun, patternMatches, scriptRun, guardMatches, escaped, fillTemplate, guardDecision, guardSays, GUARD_PATH, GUARD_CHECKOUTS, EDIT_TOOL_PATHS, pathPatternOk, plainPath, pathMatches, editGuardMatches, editDecision, editedPaths, AGENT_CLIS, CLI_TOOLS, toolReading, patchPaths, toolCallDecision, editedFiles, } from './guards.js';
/* 2.79.0: the person's Inbox, shown by a module's page. See `inbox.ts`. */
export { PERSON_METHODS, PRESSED_METHODS, actNeedsPress, inboxKeySchema, 
/* 2.112.0: an item's place in pieces, and the project a Next is in. */
inboxNextKeySchema, inboxPlaceSchema, inboxQuestionSchema, inboxItemSchema, 
/* 2.87.0: an item whose primary action is to go to its place (an agent's offer). */
inboxGoSchema, INBOX_GO_LABEL, 
/* 2.120.0: a module's question as text, answered in its conversation. */
inboxAsksSchema, INBOX_GO_TO_LABEL, INBOX_ANSWERED_THERE, INBOX_ITEMS_MAX, inboxReadParams, inboxReadResult, INBOX_SCOPES, inboxLogParams, inboxLogRowSchema, inboxLogResult, INBOX_ACTS, inboxActParams, INBOX_OUTCOMES, inboxActResult, inboxAnswerParams, inboxAnswerResult, inboxSayParams, inboxSayResult, inboxOpenParams, inboxOpenResult, inboxUseParams, inboxUseResult, inboxItemKeyParams, inboxAdoptionParams, conversationPlaceSchema, CONVERSATION_MATCHES, CONFIDENT_MATCHES, confidentMatch, adoptionConversationSchema, inboxAdoptionResult, inboxAdoptParams, ADOPT_BROUGHT, inboxAdoptResult, inboxAdoptWithParams, inboxAdoptWithResult, inboxUntrackParams, inboxUntrackResult, inboxAdoptManyParams, inboxAdoptManyResult, inboxUntrackManyParams, inboxUntrackManyResult, inboxBatchResult, inboxUndoParams, inboxUndoResult, inboxNoticesParams, inboxNoticeSchema, inboxOverlapSchema, INBOX_NOTICES_MAX, inboxNoticesResult, INBOX_NOTICE_ACTS, inboxNoticeActParams, inboxNoticeActResult, inboxNoticeWriteParams, inboxNoticeWriteResult, inboxNoticeReplyParams, inboxNoticeReplyResult, inboxNoticeUseParams, inboxNoticeUseResult, INBOX_SIGNALS, INBOX_NEXT_MS, } from './inbox.js';
/* 2.89.0: spaces, one nested concept in place of epic → parts. See docs/spaces.md. */
export { SPACE_ID, spaceStepSchema, spacePathSchema, spaceIdsSchema, spaceSchema, eachSpace, mapSpaces, spaceNodeSchema, spaceTreeSchema, spaceIdsOf, 
/* 2.144.0: the children picked in a space. */
pickedOf, spaceSaid, spaceWords, spaceIdFor, DOOR_SPACE_ARGUMENT, doorSpace, findSpace, spaceAt, spaceOf, nodeAt, placeSpace, spaceRefPathSchema, 
/* 2.160.0: a space also listed under other parents. See docs/space-parents.md. */
ALSO_UNDER_FIELD, withoutEmptyAlsoUnder, alsoUnderOf, alsoListed, spaceIdsById, } from './spaces.js';
/* 2.160.0: a space with more than one parent: one home, other parents that list it. See docs/space-parents.md. */
export { parentsOf, placesOf, inAnySubtree, strictlyBelowAny, reaches, alsoParentsOf } from './space-parents.js';
/* 2.142.0: a place may name Root (`space: []`). */
export { placeIsRoot } from './fragments.js';
export { placeSpaceDefaults } from './door.js';
/* 2.137.0: a space's subtree, the one rule at every depth; Root is a node like any other. See docs/subtree.md. */
export { ROOT_SPACE_NAME, spaceRefSchema, rooted, nodeOf, relDepth, walk, flatten, rollUp, unionOf, nest, inSubtree, sameSpace, strictlyBelow, familyOf, rootFamily, spaceWithin, spaceUnder, spaceArgument, SPACE_ALIASES, doorSpaceOf, spaceOfKehikotPath, } from './subtree.js';
/* 2.138.0: one loop at every depth — a step is a child space. See docs/space-loop.md. */
export { SPACE_KIND, spaceOwnSchema, spaceOwnIn, stepsSpaceParams, spaceOfAsk, spaceKeyOf, spaceOfKey, spaceTurnOf, startSpaceOf, AGENT_CHANGES, AGENT_CHANGES_NAMES, AGENT_CHANGES_SETTING, changeLands, takeBackParams, TAKE_BACK_OUTCOMES, takeBackResult, TAKE_BACK_SAYS, } from './space-loop.js';
/* 2.137.0: the older place words (epic and parts), read and said only at the edges. */
export { epicPartsOf, spaceFromEpicParts, spaceAgrees } from './compat.js';
/* 2.133.0: module instances belong to the space, not the kehikko. */
export { INSTANCE_KEY, instanceSchema, instanceKey, readInstanceKey, instanceKeyOf, placeSpaceIds, placeInstanceKey, sameSpacePlace, } from './instance.js';
/* 2.91.0: the choice an `agent.setup` provider holds. */
export { AGENT_SETUP_KEYS, AGENT_SETUP_CARRIED_PATH, agentSetupSettings, agentSetupChoice, agentSetupValues, } from './agent-setup.js';
export { FILE_DRAG_TYPE, FILE_DRAG_PROJECT_KEY, FILE_DRAG_KINDS, fileDrag, fileDragSchema, fileDragUrl, fileDragFromUrl, fileDragAbsolute, projectPathSchema, } from './file-drag.js';
/* 2.108.0: a module's own clean-up when a person uninstalls it. See `uninstall.ts`. */
export { UNINSTALL_SCRIPT, UNINSTALL_MARK, uninstallItemSchema, uninstallLeftSchema, uninstallReportSchema, uninstallLine, readUninstallReport, } from './uninstall.js';
/* 2.195.0: what a restart of a module would end now. See `held.ts`. */
export { HELD_PATH, heldSchema, heldIn, heldOf } from './held.js';
/* 2.110.0: conversations a restart cut off, and the one sentence they are woken with. See `restart.ts`. */
export { RESTART_REASON_ENV, RESTART_VERSION_ENV, RESTART_REASONS, RESUME_WINDOW_MS, cutOffByRestart, isResumeLine, keepsCutOffMark, restartOf, resumeLine, } from './restart.js';
/* 2.114.0: a project's notice board. See docs/notices.md. */
export { NOTICE_LIMITS, noticePathOk, noticeAboutSchema, noticeToSchema, holdsSecret, NOTICE_SECRET_SAYS, noticeTextSchema, NOTICE_ENDS, NOTICE_END_SAYS, noticeSchema, endedNoticeSchema, OVERLAP_KINDS, overlapSchema, overlapKey, sessionFactsSchema, SESSION_WAITS, workFactsSchema, MET_KINDS, noticeMetSchema, noticesMet, metMessage, overlapsOf, noticeBoardSchema, noticeIsFor, noticeOrder, noticeUntil, noticeEndsNow, noticePostParams, noticePostResult, noticeEndParams, noticeEndResult, noticeReadParams, noticeLine, NOTICES_HEAD, PERSON_NOTICES_HEAD, OVERLAPS_HEAD, overlapLine, noticesLine, boardNotes, NOTICE_WARNS, projectPathOf, noticesAbout, editNoticeHead, noticesAtTool, NOTICE_TOOL_NAMES, isNoticeTool, noticeTools, noticePostArguments, postedNoticeText, endedNoticeText, readNoticesText, } from './notices.js';
export { SCRATCH_KINDS, SCRATCH_LOCATIONS, SCRATCH_SWITCHES, SCRATCH_DROPPED_PREFIXES, SCRATCH_DROPPED, scratchDrops, scratchEnv, scratchFolders, TRY_RECIPE_FILE, TRY_RECIPE_FILES, tryFileSchema, TRY_RECIPE_VERSION, TRY_LIMITS, ENV_NAME, TRY_PROCESS_NAME, TRY_WITHIN_PREFIX, TRY_PLACEHOLDER, placeholdersIn, tryProcessSchema, tryViewSchema, tryWithinSchema, tryRecipeSchema, viewsOf, tryPathMatches, fillPlaceholders, } from './try.js';
export { PRESS_PASS, PRESS_PASS_PATH, PRESS_PASS_MS, SHOWN_ITEM, pressPassSchema, pressPassResult } from './press-pass.js';
/* 2.192.0. When an agent module's sessions last made a tool call. See `tool-reports.ts`. */
export { TOOL_PHASES, TOOL_REPORT_EVERY_MS, toolReportSchema, sessionsToolsParams, sessionsToolsResult, laterToolReport, } from './tool-reports.js';
export { objectiveControlParams, objectiveStatus, checklistEvaluateParams, checklistEvaluation, } from './objective.js';
