import { z } from './zod.js';
import { MODULE_ID } from './ids.js';
import { LIMITS } from './limits.js';
import { declinedFields, responseFailureReasons } from './messages.js';
/**
 * A module's SERVER asking the host a question (2.19.0): the same answers its page gets through the
 * frame, for the process with no frame — its MCP door, a job it runs. Shapes only; the asking is
 * `askHost` in `/serve`. Design notes: docs/server-ask.md.
 *
 * The host answers a module, never a program that says it is one. A question carries a PASS the
 * module's server minted for it, and the host asks the module at its REGISTERED origin
 * (`SERVER_PASS_PATH`) whether it minted that pass before it looks at anything else: only the
 * process serving there can say yes. Then the call is held to the module's manifest exactly as a
 * page's is (`METHODS`, `declares.uses`), and answered from the same material.
 */
/** The host's route: `POST /host/server-ask` with `serverAskSchema`, answered `serverAskResult`. Programs on this machine. */
export const SERVER_ASK_PATH = '/host/server-ask';
/**
 * The module's route the host asks: `GET /api/kehikot/server-pass?pass=<pass>`, answered
 * `serverPassResult`. A pass is good once, for `LIMITS.SERVER_PASS_MS`. The protocol's doors answer
 * it for every module (`doorsFetch`, `doorsHandler`); a module mounts nothing.
 */
export const SERVER_PASS_PATH = '/api/kehikot/server-pass';
/**
 * The methods a module's server may ask: reads of the host's material that need no frame. A method
 * that writes into a canvas, or waits on a person, is its page's to ask. Grows by an entry here.
 * 2.21.0 adds the epic's own material — `epics.list`, `epic.get`, `steps.list`, `parts.get` and
 * `dispositions.get` — so that no module's server reads the host's files or another module's.
 */
export const SERVER_METHODS = [
    'tracker.get',
    'tracker.columns',
    'traffic.read',
    'traffic.note',
    'epics.list',
    'epic.get',
    'steps.list',
    'parts.get',
    'dispositions.get',
    /* 2.41.0: messages between agent sessions. The project is the one the session's token names, so they name none. */
    'messages.send',
    'messages.read',
    /* 2.163.0: several sessions' reads in one question, each token naming its own project. */
    'messages.peek',
    /* 2.54.0: a module's own notice to the session whose token asked it for something. The project is the token's. */
    'messages.notify',
    /* 2.75.0: a module's own news to every session at a place. No token, so it names its project. */
    'messages.tell',
    /* 2.76.0: the projects this module keeps its folder in, asked at start. About the person's projects, so it names none. */
    'projects.mine',
    /* 2.81.0: a notice to one session found by its own id (the host finds its project), and who provides a service here. Name no project. */
    'messages.notifySession',
    'services.find',
    /* 2.85.0: the place a session is filed under in a project, by its own id. Names its project. */
    'sessions.placeOf',
    /* 2.99.0: what became of a task an agent module's `agent.tasks` start accepted. Names no project: the host knows the task. */
    'tasks.report',
    /* 2.192.0: when an agent module's sessions last made a tool call. Names no project: each token has its own. */
    'sessions.tools',
    'messages.withdraw',
    /* 2.110.0: a restart the host asked a work queue to hold may go, or was cancelled. Names no project. */
    'restart.release',
    /* 2.114.0: a module's own notice on a project's board, and ended: about one project, so each names it. */
    'notices.post',
    'notices.end',
    /* 2.114.0: the board for the session a token names. The project is the token's. */
    'notices.read',
    /* 2.116.0: another module's service, through the host, for the conversation a token names. The project is the token's. */
    'services.call',
    /* 2.119.0: whose turn each step of an epic is. About one project, so it names it. */
    'steps.status',
    /* 2.124.0: a step's record, added to and read. About one project, so they name it. */
    'record.add',
    'record.read',
    /* 2.127.0: the worktrees the host made for a project's spaces. About one project, so it names it. */
    'checkouts.list',
    /* 2.132.0: the spaces' map, read: about one project, so each names it. */
    'spaces.tree',
    'spaces.links',
    'spaces.states',
    /* 2.132.0: an agent's edit of the links, for the conversation a token names. The project is the token's. */
    'spaces.link',
    /* 2.158.0: an edit of a space's sections, which have no owner: about one project, so it names it. */
    'spaces.sections',
    /* 2.159.0: a space's summary, which has no owner: about one project, so it names it. */
    'spaces.describe',
    /* 2.161.0: the runs spaces started, at work and waiting: a read of one project, so it names it. Its cancel (`spaces.unqueue`) is a page's only. */
    'spaces.runs',
    /* 2.179.0: what a module's server says moved. With topic facts the session token names the project; otherwise it names its project. */
    'content.changed',
];
/**
 * The server methods that are about one project, and so name it. The traffic methods (2.20.0) are
 * about this computer, and a question about them names no project. Every 2.21.0 method is a project's.
 * The message methods (2.41.0) are a project's too, but the project is the one the session's token
 * names: the host takes it from there, and a question names none.
 */
export const SERVER_PROJECT_METHODS = [
    'tracker.get',
    'tracker.columns',
    'epics.list',
    'epic.get',
    'steps.list',
    'parts.get',
    'dispositions.get',
    'messages.tell',
    'sessions.placeOf',
    'notices.post',
    'notices.end',
    'steps.status',
    'record.add',
    'record.read',
    'checkouts.list',
    'spaces.tree',
    'spaces.links',
    'spaces.states',
    'spaces.sections',
    'spaces.describe',
    'spaces.runs',
];
/** Whether a question with this method has to name its project. */
export const needsProject = (method) => SERVER_PROJECT_METHODS.includes(method);
/** A pass a module's server mints for one question: 32 to 64 URL-safe characters. */
export const SERVER_PASS = /^[A-Za-z0-9_-]{32,64}$/;
/** The project a question is about: its absolute folder, as a door is handed it. */
const projectFolder = /*#__PURE__*/ z
    .string()
    .min(1)
    .max(LIMITS.PATH)
    .refine((path) => path.startsWith('/') || /^[A-Za-z]:[\\/]/.test(path), { message: 'the project is its absolute folder' });
/**
 * One question. `module` is who asks, `pass` what proves it, `project` the folder it is about (a
 * project the host holds, or it is refused), and `method` and `params` the call as a page would make
 * it — held to `methodParams[method]`.
 */
export const serverAskSchema = /*#__PURE__*/ z
    .object({
    module: /*#__PURE__*/ z.string().regex(MODULE_ID),
    pass: /*#__PURE__*/ z.string().regex(SERVER_PASS),
    /** Required for `SERVER_PROJECT_METHODS`; absent for a question about this computer (2.20.0). */
    project: /*#__PURE__*/ projectFolder.optional(),
    method: /*#__PURE__*/ z.enum(SERVER_METHODS),
    params: /*#__PURE__*/ z.record(/*#__PURE__*/ z.string(), /*#__PURE__*/ z.unknown()).default({}),
})
    .refine((ask) => ask.project !== undefined || !needsProject(ask.method), {
    message: 'this question is about a project, so it names the project',
    path: ['project'],
});
/** What the module answers about a pass: whether it minted it (and has now spent it). */
export const serverPassResult = /*#__PURE__*/ z.object({ ok: /*#__PURE__*/ z.literal(true), minted: /*#__PURE__*/ z.boolean() });
/**
 * Why a host would not take a question, beside `reason: 'failed'`. `module`: no module is registered
 * under that id. `pass`: the module at its registered origin did not vouch for the pass (it is not
 * running there, it is older than 2.19.0, or the question is not its). `grant`: its manifest does not
 * ask for the method's capability. `project`: the host holds no project at that folder.
 */
export const SERVER_ASK_REFUSALS = ['module', 'pass', 'grant', 'project'];
/**
 * The host's answer: the method's answer as a page would get it (`data`, held to `methodResults`),
 * or a refusal — a `reason` from `responseFailureReasons`, a sentence, and `refused` when it was who
 * asked or about what, rather than the call.
 */
export const serverAskResult = /*#__PURE__*/ z.discriminatedUnion('ok', [
    /*#__PURE__*/ z.object({ ok: /*#__PURE__*/ z.literal(true), data: /*#__PURE__*/ z.unknown() }),
    /*#__PURE__*/ z.object({
        ok: /*#__PURE__*/ z.literal(false),
        reason: /*#__PURE__*/ z.enum(responseFailureReasons),
        error: /*#__PURE__*/ z.string().max(LIMITS.REASON),
        refused: /*#__PURE__*/ z.enum(SERVER_ASK_REFUSALS).optional().catch(undefined),
        /** 2.22.0. `host-too-old` for a method this host's server does not answer yet. See `declinedFields`. */
        ...declinedFields,
    }),
]);
