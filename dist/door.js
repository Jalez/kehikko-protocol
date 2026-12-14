import { z } from './zod.js';
import { LIMITS } from './limits.js';
import { absentModuleSchema, hostChangesSchema, sessionModuleSchema } from './notes.js';
import { NOTES_MESSAGES_MOST, agentMessageSchema, agentSessionRefSchema } from './agent-messages.js';
import { EPIC_SLUG, KEHIKKO_KEY, MODULE_ID, PROJECT_ID, own } from './ids.js';
import { skillNameSchema } from './skills.js';
import { kehikkoSkillsSchema } from './kehikko-skills.js';
import { placedGuardsSchema } from './guards.js';
import { noticeBoardSchema, sessionFactsSchema } from './notices.js';
import { doorSpace, placeSpace, spacePathSchema, spaceWords } from './spaces.js';
import { epicPartsOf, spaceFromEpicParts } from './compat.js';
import { spaceRefSchema } from './subtree.js';
import { PLAN_ID } from './plan.js';
/**
 * What a module's MCP door agrees with every other module's: how its tools spell the two context
 * arguments, how a tool says whether it only reads, and the shape of the two answers a caller acts
 * on without reading prose — "was it shown?" and "is it done?". Shapes and pure functions; the
 * door itself, and whoever calls it, are elsewhere. Which tool is which is the manifest's
 * `mcp.subjects`. Design notes: docs/asking.md.
 */
/**
 * The context arguments, in their one spelling. `project` is the ABSOLUTE DIRECTORY of the
 * project (what `context.projectPath` carries, not the name in `context.project`); `space` (2.137.0)
 * the space a call is about, at any depth (`spaceArgument`, read by `doorSpaceOf`); `epic` the older
 * spelling of a top-level space, still read, never advertised. A caller fills them from the context it stands in.
 */
export const DOOR_ARGUMENTS = { project: 'project', epic: 'epic', space: 'space' };
/**
 * The spelling some doors used for the project before there was one. Read by `doorContext`, never
 * advertised in an `inputSchema`. Goes when the next breaking release does.
 */
export const DOOR_ARGUMENTS_BEFORE = { project: ['projectPath'], epic: [], space: [] };
const said = (value) => (typeof value === 'string' && value.trim() ? value : null);
/**
 * The context a tool call names: `project` and `epic` in the one spelling, or under a name the
 * door took before (`before`, by default `DOOR_ARGUMENTS_BEFORE`). The current spelling wins.
 * `deprecated` lists the old names this call used, so a door can say so in its answer. Pure.
 */
export function doorContext(args, before = DOOR_ARGUMENTS_BEFORE) {
    const deprecated = [];
    const read = (name) => {
        const now = said(own(args, name));
        if (now !== null)
            return now;
        for (const old of before[name] ?? []) {
            const was = said(own(args, old));
            if (was === null)
                continue;
            deprecated.push(old);
            return was;
        }
        return null;
    };
    return { project: read('project'), epic: read('epic'), deprecated };
}
/* ------------------------------------------------------------------------ *
 * Which project is this? (2.3.0)
 * ------------------------------------------------------------------------ */
/**
 * The sentences a door says about the `project` it was handed, in one wording for every module
 * (2.3.0). `resolveDoorProject` in `/serve` says them; they are here, pure, so a door that asks its
 * own way says the same. A door works on the path it was GIVEN BACK, never on the argument.
 *
 * - `moved(to)`: the folder was a project and the project is now elsewhere, and the door would not
 *   follow it (the new path did not answer as the same project).
 * - `notProject(path)`: the host said it does not hold the folder.
 * - `noHost(path)` (2.167.0): no Kehikot host answered whether it does — it may be busy or restarting — so
 *   nothing was done, and the call can be made again. Before 2.167.0 this said `notProject`, which read as
 *   "not a project" for a project the host does hold (Jalez/kehikko#769).
 * - `unnamed`: the call named no project.
 * - `followed(from, to)`: the line a door ADDS to an answer after it followed a move, so the agent
 *   uses the new path from then on.
 */
export const DOOR_PROJECT_SAYS = {
    moved: (to) => `That folder was moved to ${to}; use that path.`,
    notProject: (path) => `${path} is not a project open in Kehikot.`,
    noHost: (path) => `Kehikot did not answer whether ${path} is a project (it may be busy or restarting), so nothing was done. Try again in a moment; if it keeps happening, Kehikot may need a restart.`,
    unnamed: 'Name the project: `project` is its absolute folder.',
    followed: (from, to) => `The project at ${from} has moved to ${to}; this answer is about ${to}. Use that path from now on.`,
};
/* ------------------------------------------------------------------------ *
 * Whose place is this conversation? (2.4.0)
 * ------------------------------------------------------------------------ */
/**
 * The query parameter a session's place token travels in, on the URL of every Kehikot MCP door
 * the session is configured with: `http://127.0.0.1:4590/mcp?kehikot-place=<token>` (2.4.0).
 *
 * A token is a POINTER, not a credential: it names one conversation's record (project, epic, parts, kehikko)
 * the issuing module keeps, and grants nothing a call without it could not already do by naming the
 * same place in its arguments. It is unguessable so that two sessions never share one by accident.
 * A query parameter rather than a header because a door's `answer` is handed the query
 * (`DoorsOptions.answer`) and every MCP client's config takes a URL.
 */
export const PLACE_PARAM = 'kehikot-place';
/** A place token's spelling: 22 to 64 URL-safe characters (the issuing module mints 32 random bytes, base64url). */
export const PLACE_TOKEN = /^[A-Za-z0-9_-]{22,64}$/;
/** 2.124.0. A step, as `steps.list` keys it and `taskStepSchema` (services.ts) spells it: the same shape, here so the door imports no services. */
const placeStepSchema = /*#__PURE__*/ z.object({ module: /*#__PURE__*/ z.string().regex(MODULE_ID), epic: /*#__PURE__*/ z.string().regex(EPIC_SLUG), id: /*#__PURE__*/ z.string().regex(PLAN_ID) });
const placeKehikko = /*#__PURE__*/ z.object({ key: /*#__PURE__*/ z.string().regex(KEHIKKO_KEY), name: /*#__PURE__*/ z.string().max(LIMITS.SUMMARY).optional().catch(undefined) });
/** Where a person is looking now, as the host sends it beside a place: the same three fields, or null when no page is open. */
export const lookingSchema = /*#__PURE__*/ z.object({
    projectId: /*#__PURE__*/ z.string().regex(PROJECT_ID).nullable().catch(null),
    project: /*#__PURE__*/ z.string().min(1).max(4096).nullable().catch(null),
    epic: /*#__PURE__*/ z.string().regex(EPIC_SLUG).nullable(),
    parts: /*#__PURE__*/ z.array(/*#__PURE__*/ z.string().regex(EPIC_SLUG)).max(LIMITS.PARTS).catch([]),
    kehikko: /*#__PURE__*/ placeKehikko.nullable().catch(null),
    /** 2.89.0. The space on screen, root first with names; absent from an older host (read `epic`/`parts`). */
    space: /*#__PURE__*/ spacePathSchema.nullable().optional().catch(undefined),
});
/**
 * One session's place, as the host answers `GET /host/place?kehikot-place=<token>` (2.4.0).
 * `project` is the folder the project is at NOW (a renamed folder is followed: the token keeps the
 * project's id). `epic` is null for a place with no epic; `parts` empty is the whole epic.
 * `looking` is what the person has on screen now, when a page of the host is open.
 */
export const doorPlaceSchema = /*#__PURE__*/ z.object({
    token: /*#__PURE__*/ z.string().regex(PLACE_TOKEN),
    /** The conversation the record is about (Claude Code's session id), when the record names one. */
    conversation: /*#__PURE__*/ z.string().min(1).max(128).optional().catch(undefined),
    /**
     * 2.139.0. The session's address as `send_message` takes it: the module that runs it and its WHOLE id
     * there, worked out by the host (the conversation, or a digest of the token when the record names none).
     * What a module shows for "which session asked" so it can be passed on as it is (`sessionAddressText`).
     * Absent from an older host, and for a connection that is no module's session.
     */
    address: /*#__PURE__*/ agentSessionRefSchema.optional().catch(undefined),
    projectId: /*#__PURE__*/ z.string().regex(PROJECT_ID),
    project: /*#__PURE__*/ z.string().min(1).max(4096),
    projectName: /*#__PURE__*/ z.string().max(LIMITS.SUMMARY).optional().catch(undefined),
    epic: /*#__PURE__*/ z.string().regex(EPIC_SLUG).nullable(),
    parts: /*#__PURE__*/ z.array(/*#__PURE__*/ z.string().regex(EPIC_SLUG)).max(LIMITS.PARTS),
    kehikko: /*#__PURE__*/ placeKehikko.nullable(),
    looking: /*#__PURE__*/ lookingSchema.nullable().optional().catch(null),
    /**
     * 2.89.0. The conversation's space, root first with names (`spaces.ts`), which may be deeper than
     * `epic` and `parts` can say: those stay filled by `epicPartsOf`. Absent from an older host, and for
     * a record that says only an epic and parts — then read `spaceFromEpicParts(epic, parts)`.
     */
    space: /*#__PURE__*/ spacePathSchema.nullable().optional().catch(undefined),
    /**
     * 2.124.0. The step this conversation was started for (`agent.tasks.start { step }`), as the HOST's own record
     * of the start says — never what an agent or a call names. What a door tool that acts on its caller's own
     * step acts on (`caller-step.ts`), and the only thing that makes such a tool listed. Absent or null: the
     * conversation was started for no step, or the host is older.
     */
    step: /*#__PURE__*/ placeStepSchema.nullable().optional().catch(undefined),
    /**
     * 2.126.0. This conversation only reads (`agent.tasks.start { prepare: true }`), as the HOST's record of the start
     * says. A door lists such a caller only its read-only tools and refuses the rest (`preparingRefuses`). Absent or false:
     * an ordinary conversation, or an older host.
     */
    prepare: /*#__PURE__*/ z.boolean().optional().catch(undefined),
    /**
     * 2.126.0. The draft this conversation was started to prepare (`agent.tasks.start { draft }`), as the HOST's record
     * says: whose draft (`module`), its id, and the epic when it is of an existing one. What a door tool that acts on its
     * caller's own draft acts on (`caller-draft`), and the only thing that makes such a tool listed. Absent or null: none.
     */
    draft: /*#__PURE__*/ z
        .object({ module: /*#__PURE__*/ z.string().regex(MODULE_ID), id: /*#__PURE__*/ z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/), epic: /*#__PURE__*/ z.string().regex(EPIC_SLUG).nullable().default(null) })
        .nullable()
        .optional()
        .catch(undefined),
    /**
     * 2.138.0. The space the HOST started this conversation in (`agent.tasks.start { space }`, or the space a step's start
     * made), at any depth, `[]` being Root — never what an agent or a call names. What a door tool that acts on its
     * caller's own space acts on (`caller-space`), and the only thing that lists such a tool. Absent or null: the
     * conversation was not started by the host in a space, or the host is older.
     */
    startedIn: /*#__PURE__*/ spaceRefSchema.nullable().optional().catch(undefined),
    /**
     * 2.138.0. How this conversation's changes land, the person's setting for the project (`AGENT_CHANGES`): `land` (at
     * once, each with a Take back) or `ask` (a door proposes instead). Absent: `land`, or an older host.
     */
    changes: /*#__PURE__*/ z.enum(['land', 'ask']).optional().catch(undefined),
});
/** The host's answer at `/host/place`: the place, or `null` for a token it does not hold. */
export const placeResult = /*#__PURE__*/ z.object({
    ok: /*#__PURE__*/ z.literal(true),
    place: /*#__PURE__*/ doorPlaceSchema.nullable(),
    /** With no place for a token the host knows: why (its module has no record, or did not answer). */
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).optional().catch(undefined),
});
/**
 * A conversation's place is what a RECORD says (2.4.0), kept by the one that owns it: the module that
 * started the conversation keeps its own records (Claude's: which conversation belongs to which
 * place) and issues the token; the host keeps only which module issued a token, in which project.
 *
 * `POST /host/place` with this body: a module says it issued `token` for a conversation in `project`
 * (`projectId` preferred), started on `kehikko` (its key, or null). Programs on this machine only.
 */
export const placeIssueSchema = /*#__PURE__*/ z.object({
    module: /*#__PURE__*/ z.string().regex(MODULE_ID),
    token: /*#__PURE__*/ z.string().regex(PLACE_TOKEN),
    project: /*#__PURE__*/ z.string().min(1).max(4096),
    projectId: /*#__PURE__*/ z.string().regex(PROJECT_ID).nullable().optional(),
    kehikko: /*#__PURE__*/ z.string().regex(KEHIKKO_KEY).nullable(),
    /**
     * 2.41.0. `true`: this module says its session's unread messages in the notes (`sessionNotes`), so
     * hand them in the answer (`messages`) and count them delivered — the host moves the session's cursor
     * past what it hands. Absent: none are handed and the cursor stays, so a module that cannot say them
     * never makes them read.
     */
    messages: /*#__PURE__*/ z.boolean().optional(),
    /**
     * 2.114.0. `true`: this module says the notice board in its session's notes (`NotesInput.board`), so
     * hand it in the answer (`notices`). The host keeps nothing of what was told: the module does
     * (`NotesTold.board`). Absent: none is handed.
     */
    notices: /*#__PURE__*/ z.boolean().optional(),
});
/**
 * The host's answer to an issue: every Kehikot MCP door the session should be given, each with the
 * token already on its URL — the host's own and those of the modules on that kehikko. `name` is the
 * server name the person's agent config already uses for that door when it has one (a per-session
 * config then replaces theirs by name), else the name the host would register it under.
 */
/**
 * One skill a host keeps installed for every conversation (2.23.0): which module offers it (the host's
 * own id for the host's own skills), its name and version as that module declares it, and the origin
 * its text is served at (`skillPath(name)` there). Never a kehikko-bound skill (one with `needs`),
 * and never the skills of another module that runs agent sessions: those are written for that
 * module's own agent.
 */
export const everywhereSkillSchema = /*#__PURE__*/ z.object({
    module: /*#__PURE__*/ z.string().min(1).max(128),
    name: skillNameSchema,
    version: /*#__PURE__*/ z.string().min(1).max(LIMITS.SKILL_VERSION),
    origin: /*#__PURE__*/ z.string().url().max(2048),
});
export const placeDoorsSchema = /*#__PURE__*/ z.object({
    ok: /*#__PURE__*/ z.literal(true),
    token: /*#__PURE__*/ z.string().regex(PLACE_TOKEN),
    doors: /*#__PURE__*/ z
        .array(/*#__PURE__*/ z.object({ module: /*#__PURE__*/ z.string().min(1).max(128), name: /*#__PURE__*/ z.string().min(1).max(128), url: /*#__PURE__*/ z.string().url().max(2048), transport: /*#__PURE__*/ z.enum(['http', 'sse']).catch('http') }))
        .max(128),
    /**
     * The skills this host keeps installed in the person's agent for every conversation, as its
     * settings say (2.23.0), for a module that installs skills itself (`installsSkills`) to keep the
     * same ones where its own agent reads them. Absent from a host before 2.23.0, and for a module
     * that does not install skills: then nothing is said about them, and a module changes nothing it
     * keeps for every conversation. Present and empty: the host keeps none. One that does not parse
     * is dropped, not fatal.
     */
    everywhere: /*#__PURE__*/ z.array(everywhereSkillSchema).max(LIMITS.EVERYWHERE_SKILLS).optional().catch(undefined),
    /**
     * The containers on the session's kehikko (2.36.0 gave it a shape; hosts sent it before), in the
     * order the canvas is read, each with its door's name in the session's config, its one line, what
     * it says to agents (`says`, its `agentSays`) and the skills it offers there. What the session is
     * told (`sessionNotes`). Absent: the host did not say; empty: nothing else is on the kehikko.
     */
    modules: /*#__PURE__*/ z.array(sessionModuleSchema).max(LIMITS.SESSION_MODULES).optional().catch(undefined),
    /**
     * The modules installed on this computer that are NOT on the session's kehikko and say something
     * to sessions there (`absentSays`, 2.36.0), each with that line. Only modules on the host's
     * official list. Absent: the host did not say (before 2.36.0, or the place has no kehikko).
     */
    absent: /*#__PURE__*/ z.array(absentModuleSchema).max(LIMITS.ABSENT_MODULES).optional().catch(undefined),
    /**
     * 2.41.0. The session's unread messages, oldest first, at most `NOTES_MESSAGES_MOST`, when the module
     * asked with `messages: true`: now counted delivered, for the notes (`NotesInput.messages`). Present
     * (maybe empty) from a host that keeps messages; absent from an older one — then the module offers
     * no message tools.
     */
    messages: /*#__PURE__*/ z.array(agentMessageSchema).max(NOTES_MESSAGES_MOST).optional().catch(undefined),
    /** 2.41.0. How many more unread wait beyond `messages`: handed at the next ask. */
    messagesMore: /*#__PURE__*/ z.number().int().min(0).optional().catch(undefined),
    /**
     * 2.53.0. The skills the person wrote for the session's kehikko (`kehikko-skills.ts`), each with its
     * whole SKILL.md: the module loads every one into the session where its agent reads skills, as it
     * loads a module's skill that can work there, and says them in the notes (`NotesInput.kehikkoSkills`).
     * Absent: the host did not say (before 2.53.0, or the place has no kehikko) — the module loads none
     * and says nothing about them. Present and empty: the kehikko has none. One that does not parse is
     * left out and the rest kept (`kehikkoSkillsSchema`).
     */
    kehikkoSkills: /*#__PURE__*/ kehikkoSkillsSchema.optional().catch(undefined),
    /**
     * 2.61.0. The guards of the modules PLACED on the session's kehikko (`placedGuardSchema`), in the
     * order the canvas is read, each with its module's id and name: what the module that runs the session
     * holds every shell command to (`guardDecision`), in its CLI's pre-tool hook, for the session and its
     * subagents. Only placed modules: an installed module that is not on the kehikko guards nothing.
     * Absent: the host did not say (before 2.61.0) — guard nothing. Present and empty: none. One that does
     * not parse is left out and the rest kept.
     */
    guards: /*#__PURE__*/ placedGuardsSchema.optional().catch(undefined),
    /**
     * 2.62.0. Kehikot's own changes for agents (`hostChangesSchema`): where it is in its sequence of
     * them, and its recent ones, for the notes to say once to a session started before an update
     * (`NotesInput.host`). Each module in `modules` carries its own (`version`, `changes`). Absent:
     * the host did not say (before 2.62.0), and nothing is said about Kehikot.
     */
    host: /*#__PURE__*/ hostChangesSchema.optional().catch(undefined),
    /**
     * 2.114.0. The project's notice board for this session (`noticeBoardSchema`), when the module asked with
     * `notices: true`. Absent: the host keeps none (before 2.114.0), the place has no project, or the person
     * turned the module's notices off — nothing is said of notices, and nothing said before is said to have ended.
     */
    notices: /*#__PURE__*/ noticeBoardSchema.optional().catch(undefined),
});
/**
 * Where a module that issues tokens answers for one, asked by the host:
 * `GET <module origin>/api/kehikot/place?kehikot-place=<token>&project=<folder>` → `recordedPlaceResult`.
 * The place as the module's record says it NOW — a conversation moved to another place, or carried on
 * under a new id, is answered right — or `null` for a token it did not issue.
 */
export const RECORDED_PLACE_PATH = '/api/kehikot/place';
/** 2.114.0. `&facts=1` on that route: the host asks for `facts` too (they cost a look at git). Not asked: a module need not say them. An older one ignores it. */
export const PLACE_FACTS_PARAM = 'facts';
export const recordedPlaceResult = /*#__PURE__*/ z.object({
    ok: /*#__PURE__*/ z.literal(true),
    place: /*#__PURE__*/ z
        .object({
        conversation: /*#__PURE__*/ z.string().min(1).max(128),
        epic: /*#__PURE__*/ z.string().regex(EPIC_SLUG).nullable(),
        parts: /*#__PURE__*/ z.array(/*#__PURE__*/ z.string().regex(EPIC_SLUG)).max(LIMITS.PARTS),
        kehikko: /*#__PURE__*/ z.string().regex(KEHIKKO_KEY).nullable(),
        /** 2.89.0. The space the record keeps, by ids, when it keeps one deeper than epic and parts say. 2.150.1: `[]` is Root (`placeSpace`). */
        space: /*#__PURE__*/ placeSpace.nullable().optional().catch(undefined),
        /** 2.114.0. What the module knows of the conversation beside its place: what overlaps are read from (`overlapsOf`). Absent: not said. */
        facts: /*#__PURE__*/ sessionFactsSchema.optional().catch(undefined),
        /**
         * 2.124.0. The step the module's record says the conversation was started for (the start's `step`). A hint
         * the host checks against its own record of the starts it made; a host fills `doorPlaceSchema.step` from
         * its own record, never from this alone.
         */
        step: /*#__PURE__*/ placeStepSchema.nullable().optional().catch(undefined),
    })
        .nullable(),
    /**
     * 2.114.0. With `place: null`: the module HELD this conversation and it is closed for good (disconnected,
     * deleted), so its notices end. A null place without it — a token the module does not know, a record not
     * read yet — ends nothing. Never for one that is idle, put away, stopped or restarting.
     */
    closed: /*#__PURE__*/ z.literal(true).optional().catch(undefined),
});
/**
 * THE RULE (2.4.0): what a call is about. An argument the agent passed wins; otherwise the
 * session's place (when the call carried a token the host knows); otherwise nothing — and a door
 * that refused a call without `project` before still refuses it. Pure. `from` is what the door
 * SAYS in its answer (`DOOR_PLACE_SAYS.used`), every time it took anything from the session.
 * An `epic` argument naming another epic than the session's is honoured (the agent asked for it);
 * the parts then are the agent's, or none.
 */
export function placeDefaults(args, place) {
    const named = doorContext(args);
    const said = named.project !== null || named.epic !== null;
    /* No place, or the agent named another project: the arguments are the whole answer. */
    if (!place || (named.project !== null && named.project !== place.project)) {
        return { project: named.project, epic: named.epic, parts: [], from: said ? 'arguments' : 'none' };
    }
    const epic = named.epic ?? place.epic;
    const took = named.project === null || named.epic === null;
    return { project: place.project, epic, parts: epic === place.epic ? [...place.parts] : [], from: took ? 'session' : 'arguments' };
}
/**
 * 2.89.0. `placeDefaults` with spaces: the same rule, with a `space` argument (`doorSpace`) beside
 * `epic`. A path names its epic (its first id) and its parts (`epicPartsOf`); a bare id is returned
 * in `spaceId` for the door to resolve against its tree (`findSpace`). `space` is the call's space as
 * a path of ids: the argument's, else the session's (its `space`, or read from its epic and parts),
 * else the named epic alone; null for none. Pure.
 */
export function placeSpaceDefaults(args, place) {
    const asked = doorSpace(args);
    const askedIds = asked && 'ids' in asked ? asked.ids : null;
    const spaceId = asked && 'id' in asked ? asked.id : null;
    const base = placeDefaults(askedIds ? { ...args, epic: askedIds[0] } : args, place);
    if (askedIds)
        return { ...base, parts: epicPartsOf(askedIds).parts, space: [...askedIds], spaceId };
    const sameSession = !!place && base.project === place.project && base.epic === place.epic;
    const fromSession = sameSession
        ? place.space
            ? place.space.map((step) => step.id)
            : (spaceFromEpicParts(place.epic, place.parts)?.ids ?? null)
        : null;
    return { ...base, space: fromSession ?? (base.epic ? [base.epic] : null), spaceId };
}
const namedPlace = (p) => `${spaceWords(p, { ids: true })}${p.kehikko ? ` on kehikko ${p.kehikko.name ? `"${p.kehikko.name}"` : p.kehikko.key}` : ''}`;
/**
 * The sentences a door says about a session's place, in one wording for every module (2.4.0).
 *
 * - `belongs(place)`: "This conversation belongs to <project>, space Auth › Login (auth/login) on kehikko K."
 *   2.92.0: the place is said as a space (`spaceWords`), from `space` or the older `epic` and `parts`.
 * - `looking(place)`: whether the person is looking at the same thing, and what they are on if not;
 *   `''` when the host sent no `looking`.
 * - `used(from, place)`: the line a door adds when it took the project or epic from the session.
 * - `unplaced`: what a door says when it was asked for the session's place and has none.
 * - `fellBack`: what a door adds when it answered from the person's current view because there is no record.
 */
export const DOOR_PLACE_SAYS = {
    belongs: (place) => `This conversation belongs to ${place.projectName ?? place.project} (${place.project}), ${namedPlace(place)}.`,
    looking: (place) => {
        const now = place.looking;
        if (now === undefined)
            return '';
        if (now === null)
            return 'No page of Kehikot is open, so the person is not looking at anything there now.';
        const same = now.projectId === place.projectId && now.epic === place.epic && now.kehikko?.key === place.kehikko?.key;
        const ids = (space) => (space ?? []).map((step) => step.id).join('/');
        const sameParts = same &&
            [...now.parts].sort().join('+') === [...place.parts].sort().join('+') &&
            (now.space === undefined || place.space === undefined || ids(now.space) === ids(place.space));
        if (sameParts)
            return 'The person is looking at this place now.';
        const where = `${now.projectId !== place.projectId && now.project ? `${now.project}, ` : ''}${namedPlace(now)}`;
        return `The person is looking at something else now (${where}); this conversation's place has not changed.`;
    },
    used: (from, place) => from === 'session' && place ? `Taken from this conversation's place: ${place.project}, ${namedPlace(place)}.` : '',
    unplaced: 'This conversation isn’t recorded under any place. Name the project (and space) in the call, or ask the person which space it is for.',
    /** The line a door adds whenever it answered from the person's current view for want of a record: never silently. */
    fellBack: 'This conversation is not recorded under any place, so this answer is about what the person has open NOW — not this conversation’s place.',
};
/* ------------------------------------------------------------------------ *
 * Was it shown?
 * ------------------------------------------------------------------------ */
/**
 * What became of being asked to show something. `shown`: at least one open page is showing it.
 * `unseen`: no page is open to see it, or none is known to be showing it (a hidden window, a page
 * that did not say). `declined`: the open pages would not move — a talk is being given, a page holds
 * unsaved text without it. A subject that does not exist
 * is not an outcome: the tool refuses (`isError`) and names what does.
 */
export const SHOW_OUTCOMES = ['shown', 'unseen', 'declined'];
/**
 * A `show` tool's `structuredContent`. `pages` is how many open pages are showing it as far as the
 * module can tell — the pages that said so, for a module whose pages report back; the pages it was
 * sent to, for one whose pages do not. Never how many people saw it. Other fields pass through. Showing saves nothing: the person can turn
 * the page away, and the answer is the same whether or not they do.
 */
export const showAnswerSchema = /*#__PURE__*/ z
    .object({
    outcome: /*#__PURE__*/ z.enum(SHOW_OUTCOMES),
    pages: /*#__PURE__*/ z.number().int().min(0).default(0),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
})
    .passthrough();
/** `showAnswerSchema` as the JSON Schema a tool lists under `outputSchema`. */
export const SHOW_OUTPUT_SCHEMA = {
    type: 'object',
    properties: {
        outcome: { type: 'string', enum: [...SHOW_OUTCOMES], description: 'shown: at least one open page is showing it. unseen: no page is open, or none is known to be showing it. declined: the open pages would not move.' },
        pages: { type: 'integer', minimum: 0, description: 'How many open pages are showing it, as far as the module can tell. Not how many people saw it.' },
        why: { type: 'string', maxLength: LIMITS.REASON },
    },
    required: ['outcome', 'pages'],
};
/* ------------------------------------------------------------------------ *
 * Is it done?
 * ------------------------------------------------------------------------ */
/**
 * Where one thing stands. `done`: a person did it. `waiting`: it can be done and has not been.
 * `unavailable`: it exists and cannot be done as things are, so waiting will not help. `unknown`:
 * nothing has that id — which is not `waiting`.
 */
export const DONE_STATES = ['done', 'waiting', 'unavailable', 'unknown'];
export const doneItemSchema = /*#__PURE__*/ z.object({ id: /*#__PURE__*/ z.string().min(1).max(LIMITS.SUBJECT_ID), state: /*#__PURE__*/ z.enum(DONE_STATES) }).passthrough();
/**
 * A `done` tool's `structuredContent`: one record per thing asked about, and `done`, which is true
 * only when there is at least one and every one is `done`. A caller waits on `done` and gives up
 * on `unavailable` or `unknown`. A module's own facts (a verdict, a time) pass through on each item.
 */
export const doneAnswerSchema = /*#__PURE__*/ z
    .object({
    done: /*#__PURE__*/ z.boolean(),
    items: /*#__PURE__*/ z.array(doneItemSchema).max(LIMITS.DONE_ITEMS),
})
    .passthrough();
/** The answer for these items, with `done` worked out by the one rule. Pure. */
export function doneAnswer(items) {
    return { done: items.length > 0 && items.every((item) => item.state === 'done'), items: [...items] };
}
/** `doneAnswerSchema` as the JSON Schema a tool lists under `outputSchema`. */
export const DONE_OUTPUT_SCHEMA = {
    type: 'object',
    properties: {
        done: { type: 'boolean', description: 'True only when at least one thing was asked about and every one is done.' },
        items: {
            type: 'array',
            maxItems: LIMITS.DONE_ITEMS,
            items: {
                type: 'object',
                properties: {
                    id: { type: 'string', maxLength: LIMITS.SUBJECT_ID },
                    state: { type: 'string', enum: [...DONE_STATES], description: 'unavailable: it cannot be done as things are. unknown: nothing has that id.' },
                },
                required: ['id', 'state'],
            },
        },
    },
    required: ['done', 'items'],
};
/* ------------------------------------------------------------------------ *
 * Does this tool only read?
 * ------------------------------------------------------------------------ */
/**
 * One tool as a door lists it (`tools/list`): the fields this protocol reads, with everything else
 * passed through. `annotations` is MCP's own: `readOnlyHint` and `destructiveHint`.
 */
export const doorToolSchema = /*#__PURE__*/ z
    .object({
    name: /*#__PURE__*/ z.string().min(1).max(LIMITS.TOOL),
    inputSchema: /*#__PURE__*/ z.object({ properties: /*#__PURE__*/ z.record(/*#__PURE__*/ z.string(), /*#__PURE__*/ z.unknown()).optional() }).passthrough().optional(),
    outputSchema: /*#__PURE__*/ z.object({ properties: /*#__PURE__*/ z.record(/*#__PURE__*/ z.string(), /*#__PURE__*/ z.unknown()).optional() }).passthrough().optional(),
    annotations: /*#__PURE__*/ z
        .object({ readOnlyHint: /*#__PURE__*/ z.boolean().optional(), destructiveHint: /*#__PURE__*/ z.boolean().optional() })
        .passthrough()
        .optional(),
    /**
     * 2.124.0. What the tool acts on, when that is not what its arguments name (`TOOL_ACTS`, `caller-step.ts`):
     * `caller-step`, the step the calling conversation was started for, by its place token alone. A word a
     * later version adds reads as absent.
     */
    acts: /*#__PURE__*/ z.enum(['caller-step']).optional().catch(undefined),
})
    .passthrough();
/**
 * What a tool says it does, read off its annotations. `reads`: `readOnlyHint: true` — it shows or
 * reads and changes nothing a person kept. `writes`: it changes something and says it destroys
 * nothing (`destructiveHint: false`). `destroys`: it may delete or overwrite, which is also MCP's
 * reading of a tool that says it writes and no more. `unstated`: it says nothing, and a careful
 * caller treats that as `destroys`. The tool's own claim; nothing checks it.
 */
export const TOOL_EFFECTS = ['reads', 'writes', 'destroys', 'unstated'];
export function toolEffect(tool) {
    const stated = tool.annotations;
    if (!stated || typeof stated.readOnlyHint !== 'boolean')
        return 'unstated';
    if (stated.readOnlyHint)
        return 'reads';
    return stated.destructiveHint === false ? 'writes' : 'destroys';
}
