import { z } from './zod.js';
import { MANIFEST_KIND, PROTOCOL } from './constants.js';
import { inboxEventsSchema } from './activity.js';
import { LIMITS } from './limits.js';
import { MODE_ID, MODULE_ID } from './ids.js';
import { buildSchema } from './build.js';
import { moduleSkillsSchema } from './skills.js';
import { CONTEXT_SCOPES } from './context.js';
import { settingsDeclarationSchema } from './settings.js';
import { agentSessionsSchema, providesSchema } from './provides.js';
import { servicesSchema } from './services.js';
import { holdsSchema, opensSchema } from './abilities.js';
import { revealModeSchema } from './reveal.js';
import { agentSaysSchema } from './notes.js';
import { helpSchema } from './help.js';
import { guardsSchema } from './guards.js';
import { introSchema } from './intro.js';
import { sectionsSchema } from './sections.js';
import { navigatesSchema, showsSchema } from './show.js';
import { modeScopeSchema, scopeSaysSchema, supportedScopes } from './scope.js';
/**
 * What a module says about itself when a host asks: the manifest schema, the words it suggests (`REACTS_TO`,
 * `TAGS`), and the pure readers `speaks` and `partsDeclaration`. Every string in the schema has a `max` from
 * `LIMITS`, including the next one added. No field asks for or models a permission.
 * Design notes: docs/manifest.md.
 */
const modeSchema = /*#__PURE__*/ z.object({
    id: /*#__PURE__*/ z.string().regex(MODE_ID, 'lowercase, digits and dashes only'),
    label: /*#__PURE__*/ z.string().min(1).max(LIMITS.LABEL),
    /**
     * 2.29.0. What the module's content belongs to while it works in this mode: one of
     * `MODULE_SCOPES` (`machine`, `project`, `epic`, `part`, `kehikko`). A module lists one mode per
     * scope it can work at, its default FIRST; the person picks among them per container and the host
     * tells the one in use as `context.scope`. Absent, the pre-2.29.0 `global` and a word a later
     * version adds all read as `epic` (`readScope`), so no manifest is refused for it. See `scope.ts`.
     */
    scope: modeScopeSchema,
    /**
     * 2.29.0. What the module shows at this scope, in one line a host puts beside the scope's name
     * ("every project's test runs, whatever is open here"). Optional; a host ignores it before 2.29.0.
     */
    scopeSays: scopeSaysSchema,
});
/**
 * A URL as a manifest may write one: a bounded string, not checked for being a URL and not
 * resolved. Whether a module may point at the address is the host's question, asked where the fetch
 * origin is known.
 */
const url = /*#__PURE__*/ z.string().min(1).max(LIMITS.URL);
/**
 * The context kinds a module can say it REACTS to, each with what it means. Documentation only: a host must not
 * gate, filter, withhold or route anything on it; every framed module gets the whole context. One exception,
 * `address` (2.16.0): a host reads it to say whether anybody on the kehikko shows pages. Free strings on
 * the wire: a host shows or drops an unknown word and still frames the module.
 */
export const REACTS_TO = {
    passage: 'Does something when the reader points at a passage — a file, a place in it, and the words that were there.',
    selection: 'Does something when the references somebody picked out change.',
    /**
     * 2.13.0. Somebody pointed at a place in a change's code (`context.location`). Paired with
     * `location:set`. A module ticking this opens the file there, scrolls its diff there, or — for
     * `intent: 'comment'` — starts a comment there.
     */
    location: "Does something when somebody points at a place in a change's code — opens the file there, or starts a comment there.",
    /**
     * 2.16.0. A web address was handed to the canvas (`context.address`). Paired with `address:open`. A
     * module ticking this SHOWS PAGES: it opens the address when its `at` is new. The one word a host
     * reads for more than documentation: to answer `address.open` with `shown` (somebody on the kehikko
     * ticks it) or `offered` (nobody does). It still sends the address to every container.
     */
    address: 'Shows pages: opens a web address somebody handed to the canvas.',
    /**
     * What is arranged on the kehikko changed: which module each container holds, whether it is
     * picked out, and what it says it is showing. Paired with `showing:set`; also changed by a person
     * ticking a container's box, the host's own act.
     */
    containers: 'Does something when which containers are picked out changes, or when what one of them is showing changes.',
    /**
     * The fourth word: somebody marked why a reference closed. Paired with
     * `disposition:set` the way `selection` is with `selection:set`, and changed
     * by an agent through the host's MCP door as often as by a module.
     */
    dispositions: "Does something when somebody marks why a reference closed — done, won't do, duplicate, superseded.",
    /**
     * The shared tracker reading changed. Paired with `trackers:refresh`; also moved by the host's
     * own acts (a person pressing "Refresh all", the project's schedule). A module ticking this
     * re-asks `tracker.get` when `context.tracker.at` moves.
     */
    tracker: 'Does something when the trackers have been read again — re-reads the issues, merge requests and pull requests it shows.',
    /**
     * The material a container shows for an epic changed: a step, a journey, an epic's own text. Paired with
     * `content:report`; also moved by the host's writes to an epic and by edits to the project's files. A module
     * ticking this re-reads what it shows when `contentStamp(context.content, …)` moves.
     */
    content: 'Does something when the material it shows for an epic has been changed — re-reads the epic, its steps or its own data.',
    /**
     * Which parts of the open epic a person picked out. Picked in the host's bar; no module sets it,
     * so a registry finds no setter. A module ticking this narrows to the picked parts and says how
     * much it left out.
     */
    parts: 'Does something when the parts of the epic somebody picked out change — narrows to them, and says what it left out.',
};
export const REACTION_NAMES = /*#__PURE__*/ Object.keys(REACTS_TO);
/**
 * The category words this version suggests for `tags`, each with what it is for. A suggestion, not
 * a registry: `tags` is not checked against it, and a host shows an unknown word as it is.
 */
export const TAGS = {
    planning: 'Deciding what the work is: journeys, references, checklists.',
    reading: 'Reading a document somebody else wrote.',
    writing: 'Writing one: a paper, a deck, notes.',
    code: 'Looking at and working in source.',
    review: 'Judging a change before it lands.',
    agents: 'Running agents and hearing back from them.',
    tests: 'Running checks and reading what they said.',
};
export const TAG_NAMES = /*#__PURE__*/ Object.keys(TAGS);
/* Lowercase and hyphenated, starting with a letter, so a tag is a word a host
   can put in a heading or a search box and never a sentence or a path. The
   length is `LIMITS.TAG`, said here because a regex cannot read a constant. */
const tag = /*#__PURE__*/ z.string().regex(/*#__PURE__*/ new RegExp(`^[a-z][a-z0-9-]{0,${LIMITS.TAG - 1}}$`));
/** The name of a tool at an MCP door, in MCP's own alphabet. */
const toolName = /*#__PURE__*/ z.string().regex(/*#__PURE__*/ new RegExp(`^[A-Za-z0-9_.-]{1,${LIMITS.TOOL}}$`), 'a tool name: letters, digits, _ . and -');
/**
 * One kind of thing a module can be asked to show, or to answer for, and the tools at its MCP door
 * that do it. `show` points the open page at one (and saves nothing); `release` lets go of what
 * `show` held, and is absent when a pointing holds nothing; `done` answers "is this done?". Each
 * tool spells its context arguments `project` and `epic`. See docs/asking.md and `door.ts`.
 */
const subjectSchema = /*#__PURE__*/ z
    .object({
    /** The word for the kind, as a caller would say it: `slide`, `question`, `flow`. Unique in a module. */
    kind: tag,
    /** What one of these is, in a line, for somebody choosing what to ask for. */
    about: /*#__PURE__*/ z.string().max(LIMITS.SUMMARY).default(''),
    /** The tool that shows one. It answers with `showAnswerSchema`, and must be read-only. */
    show: /*#__PURE__*/ toolName.optional(),
    /** The tool that stops showing. Called with the context arguments and nothing else. */
    release: /*#__PURE__*/ toolName.optional(),
    /** The tool that says whether one is done. It answers with `doneAnswerSchema`, and must be read-only. */
    done: /*#__PURE__*/ toolName.optional(),
})
    .refine((subject) => subject.show !== undefined || subject.done !== undefined, {
    message: 'a subject names the tool that shows it, the tool that says whether it is done, or both',
})
    .refine((subject) => subject.release === undefined || subject.show !== undefined, {
    message: 'a subject that can be let go of has to be one that can be shown',
});
/**
 * The shape of a door's declared name, `mcp.as`: a lowercase letter, then lowercase letters, digits,
 * `-` and `_`. It cannot start with `-` (it is passed to a command and must never read as a flag),
 * holds no whitespace, quote or dot, and neither holds `__` nor ends in `_`: `__` is what separates
 * the server from the tool in `mcp__<server>__<tool>`. At most `LIMITS.DOOR_NAME` characters.
 */
export const DOOR_NAME = /^[a-z](?:[a-z0-9-]|_(?=[a-z0-9-]))*$/;
const doorName = /*#__PURE__*/ z
    .string()
    .max(LIMITS.DOOR_NAME)
    .regex(DOOR_NAME, 'a door name is a lowercase letter, then lowercase letters, digits, - and _, never __ and never ending in _');
/* An extension name, as written. */
const extensionName = /*#__PURE__*/ z.string().min(1).max(LIMITS.EXTENSION);
/** Every field of a manifest, before the one rule that needs two of them. See `manifestSchema`. */
const manifestFields = /*#__PURE__*/ z.object({
    /** The word that makes this a manifest claim rather than a hopeful GET. */
    kind: /*#__PURE__*/ z.literal(MANIFEST_KIND),
    /** Which protocol this module was built against, as a single integer. */
    protocol: /*#__PURE__*/ z.number().int().min(1),
    id: /*#__PURE__*/ z.string().regex(MODULE_ID, 'lowercase reverse-DNS: letters, digits, dots and dashes'),
    name: /*#__PURE__*/ z.string().min(1).max(LIMITS.NAME),
    /**
     * The module's own version. Shown to a person; this protocol never parses or compares it, and it
     * has no agreed grammar for a host to decide anything from.
     */
    version: /*#__PURE__*/ z.string().min(1).max(LIMITS.VERSION).default('0'),
    /**
     * Which FORMAT this module writes its project data in (the files under `<project>/.kehikot/<module>/`): a
     * positive integer, absent means 1. A host refuses a version numbered lower than the highest already run for
     * the project. Raise it only in the release that first writes data an earlier release cannot read.
     */
    dataVersion: /*#__PURE__*/ z.number().int().min(1).max(LIMITS.DATA_VERSION).default(1),
    summary: /*#__PURE__*/ z.string().max(LIMITS.SUMMARY).default(''),
    /**
     * The categories this module files itself under, most fitting first: the first tag is where a
     * host puts a module it shows once, the rest only widen a search. See `TAGS`; a word outside it
     * is carried as written. Empty means no category.
     */
    tags: /*#__PURE__*/ z.array(tag).max(LIMITS.TAGS).default([]),
    /**
     * What an agent should do about this module, given that it is here: what its presence implies,
     * written by the module's author and the same on every canvas. A module's own claim: a host
     * relays it attributed to the module, before `context.prompt`. Empty by default.
     */
    guidance: /*#__PURE__*/ z.string().max(LIMITS.GUIDANCE).default(''),
    /** The page a host would frame. Relative to the module's own origin. */
    entry: url,
    /**
     * 2.14.0. The icon this module is known by: a KEY of `MODULE_ICONS` (`lucide:<name>`, or
     * `brand:<slug>` for the mark of a third-party tool the module fronts), which a host draws from
     * its own set beside the module's name. Never a path or URL: a host does not fetch it, and draws a
     * string it does not know — including the image URL this field held before 2.14.0 — as its own
     * neutral icon. Any short string still parses, so no manifest is refused for it. See `icon.ts`.
     */
    icon: /*#__PURE__*/ z.string().max(LIMITS.URL).optional(),
    /**
     * Cheap liveness, so that "not running" and "broken" can be different words. Carried on the
     * parsed manifest, though no host polls it yet. A host must resolve it against the origin the
     * manifest came from and refuse it if it leaves.
     */
    health: /*#__PURE__*/ z.string().max(LIMITS.URL).optional(),
    /**
     * Where the module's OWN MCP server answers. A host does not proxy it or speak to it; it only
     * says where it is, so a person can connect a session and an agent can be told which tools belong
     * to which module.
     */
    mcp: /*#__PURE__*/ z
        .object({
        url,
        transport: /*#__PURE__*/ z.enum(['http', 'sse', 'stdio']).default('http'),
        /** What an agent would be connecting to, in one line, for the list. */
        about: /*#__PURE__*/ z.string().max(LIMITS.SUMMARY).default(''),
        /**
         * The server name an agent host should register this door under (1.3.0), when the module
         * wants another than the one a host would derive from its id. It becomes part of every tool's
         * name (`mcp__<as>__<tool>`) and an argument on a command line, so the shape is strict: see
         * `DOOR_NAME`. Absent by default; a host that does not know the field names the door itself.
         */
        as: /*#__PURE__*/ doorName.optional(),
        /**
         * What this door can be asked to show and to answer for, by kind. The declaration that lets a
         * caller who has never heard of this module find "the tool that points". Empty by default.
         */
        subjects: /*#__PURE__*/ z
            .array(subjectSchema)
            .max(LIMITS.SUBJECTS)
            .refine((subjects) => new Set(subjects.map((s) => s.kind)).size === subjects.length, {
            message: 'two subjects cannot share a kind',
        })
            .default([]),
    })
        .optional(),
    /**
     * The formats this module speaks, by name and version: `emits` is what it will send, `consumes`
     * what it will show. Neither list is checked against the extensions this package knows; a host
     * that does not know a name does not route it.
     */
    extensions: /*#__PURE__*/ z
        .object({
        emits: /*#__PURE__*/ z.array(extensionName).max(LIMITS.EXTENSIONS).default([]),
        consumes: /*#__PURE__*/ z.array(extensionName).max(LIMITS.EXTENSIONS).default([]),
    })
        .default({ emits: [], consumes: [] }),
    /**
     * The parts of the context this module says it REACTS to. See `REACTS_TO`. The module's own
     * unchecked account, unlike `extensions`, which the host carries. List only what the program
     * actually moves for; empty is the common answer.
     */
    reacts: /*#__PURE__*/ z.array(/*#__PURE__*/ z.string().min(1).max(LIMITS.REACTION)).max(LIMITS.REACTIONS).default([]),
    /**
     * Why this module has nothing to narrow to the picked parts, in one sentence, for a module that
     * does not say `reacts: ['parts']`. Optional and never defaulted; a manifest says one or the
     * other, and `manifestSchema` refuses one that says neither or both (`partsDeclaration`).
     */
    partless: /*#__PURE__*/ z.string().trim().min(1).max(LIMITS.SUMMARY).optional(),
    /**
     * 2.28.0. The subjects this module can be asked to show (`SHOW_SUBJECTS`: `agent-session`), by a
     * `view.goto { show }` another module makes: the host relays the ask as `context.show` to it and to
     * nobody who does not say it. What the module says about itself, like `reacts`: a host that does not
     * know the field still runs it and relays nothing. Optional; one that does not parse is dropped.
     */
    shows: /*#__PURE__*/ showsSchema.optional().catch(undefined),
    /**
     * 2.31.0. The Inbox events this module may name on an activity item (`event`): each a named case of
     * one state ("Research complete", a `done`) that a host shows by its `says` and lets a person give
     * its own sound. What the module says about itself, like `reacts` and `shows`, and at the top level
     * for the same reason: a host before 2.31.0 reads an unknown `declares` key as a declaration from a
     * newer protocol (`fitOf`) and would not run the module, while it ignores this. Optional; a list
     * that does not parse is dropped, not fatal.
     */
    events: /*#__PURE__*/ inboxEventsSchema.optional().catch(undefined),
    /**
     * 2.33.0. What this module can open when the host points the canvas at it (`OPENS`: `file`). A host
     * with a file to show a person offers to open it with a module that says `file`, and names none.
     * What the module says about itself, at the top level like `shows` and for the same reason: a host
     * before 2.33.0 ignores it and runs the module. Optional; one that does not parse is dropped.
     */
    opens: /*#__PURE__*/ opensSchema.optional().catch(undefined),
    /**
     * 2.33.0. What this module holds that a restart of it ends (`HOLDS`: `live-sessions`). A host does
     * not restart such a module on its own account, and says so when a person's press would. Top-level,
     * optional, dropped when it does not parse, like `opens`.
     */
    holds: /*#__PURE__*/ holdsSchema.optional().catch(undefined),
    /**
     * 2.81.0. The services this module provides to other modules (`SERVICES`), each with its descriptor
     * in the shape that service's schema gives (`services.ts`): `services['work.queue']` is how to hand
     * heavy work to it. A consumer finds a provider through `services.find` and never names it. Top-level,
     * optional, dropped when it does not parse, like `opens`, so a host before 2.81.0 runs the module.
     */
    services: /*#__PURE__*/ servicesSchema.optional().catch(undefined),
    /**
     * 2.42.0. How the host's revealed header and footer meet this module's page (`REVEAL_MODES`):
     * `push` (the default) shrinks the frame to make room; `over` keeps the frame's size and draws the
     * rows over its top and bottom, saying how much they cover in `kehikot.covered`. For a page a resize
     * costs dearly — a terminal, whose pty redraws on every size. Top-level, optional, dropped when it
     * does not parse, like `opens`; a host before 2.42.0 ignores it. See `reveal.ts`.
     */
    reveal: /*#__PURE__*/ revealModeSchema.optional().catch(undefined),
    /**
     * 2.36.0. When an agent should use this module, in one line said beside its name to every agent
     * session on a kehikko it is on ("Queue heavy test runs here instead of running them in the shell,
     * so sessions don't collide."). Text, at most 200 characters; a host falls back to `summary`.
     * Top-level like `shows`, so a host before 2.36.0 ignores it and runs the module; one that does not
     * parse is dropped. See `sessionNotes`.
     */
    agentSays: /*#__PURE__*/ agentSaysSchema.optional().catch(undefined),
    /**
     * 2.36.0. What an agent session should know on a kehikko this module is NOT on, while it is
     * installed on this computer ("Don't start heavy test runs directly. If the person insists, suggest
     * adding Test runs to this kehikko so runs don't collide."). Text, at most 200 characters. A host
     * says it only for a module on its official list. Top-level, optional, dropped when it does not
     * parse, like `agentSays`.
     */
    absentSays: /*#__PURE__*/ agentSaysSchema.optional().catch(undefined),
    /**
     * 2.61.0. The shell commands this module guards in agent sessions on a kehikko it is placed on
     * (`guardSchema`): each one matched commands and scripts, and either run through the module's own
     * command (`rewrite`) or refused (`deny`), with why. The host hands the placed modules' guards to the
     * module that runs the session, which holds every command to them with `guardDecision`. Top-level,
     * optional; a guard that does not parse is dropped and the rest kept, like `agentSays`. A host before
     * 2.61.0 ignores it. See `guards.ts`.
     */
    guards: /*#__PURE__*/ guardsSchema.optional().catch(undefined),
    /**
     * 2.52.0. How to use this module, for a person: a one-line `summary` and short `sections` of
     * points (`helpSchema`, bounded by `HELP_LIMITS`). Plain text only: a host draws every string as
     * text, never as markup or a link. A host that has it offers "How to use" for the module. Top-level,
     * optional, dropped when it does not parse, like `agentSays`; a host before 2.52.0 ignores it.
     * See `help.ts`.
     */
    help: /*#__PURE__*/ helpSchema.optional().catch(undefined),
    /**
     * 2.57.0. This module's own short introduction, for a person: 1 to 6 slides, each a title, a
     * sentence or two and an optional picture said as shapes the host draws (`introSchema`, bounded by
     * `INTRO_LIMITS`). Plain text only. A host that has it offers "Introduction" for the module and
     * shows it in its own introduction dialog; nothing plays inside the module's page. Top-level,
     * optional, dropped when it does not parse, like `help`; a host before 2.57.0 ignores it. See
     * `intro.ts`.
     */
    intro: /*#__PURE__*/ introSchema.optional().catch(undefined),
    /**
     * 2.124.0. The sections this module contributes beside a step's record (`sectionsSchema`): each an id, an
     * `order`, a one-line `title` and the `view` of its own page that draws it, `/app?…{step}…`. The step's page
     * lays every module's out by `order` and names none. Top-level, optional; a section that does not parse is
     * dropped and the rest kept, and a list that is not one is none. A host before 2.124.0 ignores it. See
     * `sections.ts`.
     */
    sections: /*#__PURE__*/ sectionsSchema.optional().catch(undefined),
    /**
     * The scopes this module can work at, as modes: one per scope, the default first (2.29.0; see
     * `modeSchema.scope`). Required, at least one, so a host older than 2.29.0 still parses it.
     */
    modes: /*#__PURE__*/ z.array(modeSchema).min(1).max(LIMITS.MODES),
    /**
     * What the module says about itself and its host: a statement of intent a person can read before
     * installing, and that a host may show, log, ignore or contradict. Nothing is granted by it and
     * nothing is unlocked by it.
     */
    declares: /*#__PURE__*/ z
        .object({
        /**
         * The protocol range this module can speak, e.g. `>=1 <2`. See `speaks`.
         */
        protocol: /*#__PURE__*/ z.string().max(LIMITS.RANGE).default(`>=${PROTOCOL}`),
        /**
         * What it intends to call. Free strings, not an enum; see `CAPABILITIES` in `methods.ts`.
         * Documentation only: the host refuses or allows each call itself and does not check against
         * this list.
         */
        uses: /*#__PURE__*/ z.array(/*#__PURE__*/ z.string().min(1).max(LIMITS.CAPABILITY)).max(LIMITS.CAPABILITIES).default([]),
        /**
         * Whether the frame needs its own origin back (cookies, localStorage, IndexedDB). False by default: the
         * module runs on an opaque origin and cannot reach its own storage. The host decides; always refusing is
         * conforming. With an origin, messages can be addressed to it rather than `'*'`.
         */
        storage: /*#__PURE__*/ z.boolean().default(false),
        /**
         * Whether this module has a use for a prompt somebody writes for it. A declaration, not a
         * demand: it lets a host offer one. A module declaring this must still work with
         * `context.prompt` null.
         */
        prompt: /*#__PURE__*/ z.boolean().default(false),
        /**
         * Agent skills this module offers a person (2.5.0): name, summary, version, and what each
         * needs on the kehikko. Each one's text is served at `skillPath(name)`. An offer, not an
         * install: the host shows the text and the person decides. Optional and never defaulted;
         * absent means none.
         */
        skills: /*#__PURE__*/ moduleSkillsSchema.optional(),
        /**
         * What this module publishes for others to read (2.21.0): words of `PROVIDES` — `steps` (its
         * `steps.json`), `documents` and `refs` (its `parts.json`) — or a word a later version adds.
         * What a skill's `{ provides }` need is met by, and how a reader finds "any steps provider"
         * without an id. Optional and never defaulted; one that does not parse is dropped, not fatal.
         */
        provides: /*#__PURE__*/ providesSchema.optional().catch(undefined),
        /**
         * That this module runs agent sessions (2.21.0), and whether it loads skills into them
         * (`loadsSkills`): a host routes kehikko-bound skills to such a module, never to one by name.
         * Optional; absent means it runs none. One that does not parse is dropped, not fatal.
         */
        agentSessions: /*#__PURE__*/ agentSessionsSchema.optional().catch(undefined),
        /**
         * DEPRECATED (2.29.0): list a mode with `scope: 'project'` instead. Which scopes of
         * `context.scope` this module can show (2.9.0): `epic` for one epic, `project` for every epic of
         * the project at once. Still read: `project` here counts as a supported scope after the modes'
         * (`supportedScopes`). Keep it beside the mode while a host older than 2.29.0 should still
         * leave the module uncovered on "All epics".
         */
        scopes: /*#__PURE__*/ z.array(/*#__PURE__*/ z.enum(CONTEXT_SCOPES)).min(1).max(CONTEXT_SCOPES.length)
            .refine((scopes) => new Set(scopes).size === scopes.length, { message: 'a scope is listed once' })
            .optional(),
        /**
         * The settings a person can see and change from the host (2.15.0): a short list of fields a host
         * draws as one form, read and changed at the module's door (`settings.get`, `settings.set`). See
         * `settings.ts`. Optional and never defaulted; absent means none. A list that does not parse is
         * dropped, not fatal: the module then shows no settings in the host, and nothing else changes.
         */
        settings: /*#__PURE__*/ settingsDeclarationSchema.optional().catch(undefined),
        /**
         * What this module's `view.goto` carries that a host before 2.28.0 does not know (`NAVIGATES`):
         * `project` (it switches project first) and `show` (it asks for one thing to be shown there).
         * A host that knows them answers them only for a module that says so; `fitOf` holds a module
         * that says so to a host that knows them, because an older one strips the field and would go
         * to the epic of that name in the project it has open. Optional; one that does not parse is
         * dropped, not fatal.
         */
        navigates: /*#__PURE__*/ navigatesSchema.optional().catch(undefined),
    })
        .default({ protocol: `>=${PROTOCOL}`, uses: [], storage: false, prompt: false }),
    /**
     * What the server answering is built from, and when it started. Optional, added by `doors()`;
     * a malformed one reads as absent rather than failing the manifest. See `build.ts`.
     */
    build: /*#__PURE__*/ buildSchema.optional().catch(undefined),
});
/**
 * The manifest. Every field above, and one rule over two of them: a module either follows the
 * picked parts (`reacts` has `parts`) or says in `partless` why it has nothing to narrow. A
 * manifest that says neither, or both, does not parse, and the issue is the sentence saying what
 * to add (`partsDeclaration`). A `ZodEffects`, so it has no `.shape`; nothing else changed.
 */
export const manifestSchema = /*#__PURE__*/ manifestFields.superRefine((manifest, context) => {
    for (const message of partsDeclaration(manifest)) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ['partless'], message });
    }
});
/**
 * Does a range include a protocol number? Space-separated comparisons against an integer (`>=1 <2`,
 * or bare `1`), all of which must hold; anything unreadable names nothing (false). Pure, a reading
 * not a decision: a host must also compare its own protocol number against `manifest.protocol`.
 */
export function speaks(range, protocol = PROTOCOL) {
    const parts = range.trim().split(/\s+/).filter(Boolean);
    if (!parts.length)
        return false;
    for (const part of parts) {
        const m = /^(>=|<=|>|<|=)?(\d+)$/.exec(part);
        if (!m)
            return false;
        const n = Number(m[2]);
        switch (m[1]) {
            case '>=':
                if (!(protocol >= n))
                    return false;
                break;
            case '<=':
                if (!(protocol <= n))
                    return false;
                break;
            case '>':
                if (!(protocol > n))
                    return false;
                break;
            case '<':
                if (!(protocol < n))
                    return false;
                break;
            default:
                if (protocol !== n)
                    return false;
        }
    }
    return true;
}
/**
 * What is wrong with what a module says about the parts of an epic, as sentences a person can act on; `[]`
 * when nothing is. A module has `parts` in `reacts` or a reason in `partless`; neither and both are reported.
 * `manifestSchema` refuses a manifest this reports, with these sentences as the issues; call it directly to
 * say the same thing about an object that has not been parsed.
 */
export function partsDeclaration(manifest) {
    const follows = (manifest.reacts ?? []).includes('parts');
    const why = manifest.partless?.trim() ?? '';
    const who = manifest.id || 'This module';
    if (follows && why) {
        return [`${who} says it reacts to parts and also says why it has nothing to narrow (partless). It is one or the other.`];
    }
    if (!follows && !why) {
        return [
            `${who} does not say how it relates to the parts of an epic. Add 'parts' to reacts and narrow with the `
                + 'protocol’s focus helpers, or set partless to one sentence saying why nothing in it belongs to a part.',
        ];
    }
    return [];
}
/**
 * 2.9.0, DEPRECATED in 2.29.0 for `supportedScopes`. The scopes of the "All epics" choice a module
 * can show: `declares.scopes` as written; otherwise `['epic']`, with `project` added when a mode
 * says `scope: 'project'`. Takes a parsed manifest or the object about to be parsed.
 */
export function scopesOf(manifest) {
    const said = manifest?.declares?.scopes;
    if (said && said.length)
        return said;
    return supportedScopes(manifest).some((one) => one.scope === 'project') ? EPIC_AND_PROJECT : ONE_EPIC;
}
/**
 * 2.9.0. Whether a module can show a whole project at once: `project` in its supported scopes, from
 * a mode (2.29.0) or the deprecated `declares.scopes`.
 */
export function showsProject(manifest) {
    return supportedScopes(manifest).some((one) => one.scope === 'project');
}
const EPIC_AND_PROJECT = /*#__PURE__*/ Object.freeze(['epic', 'project']);
const ONE_EPIC = /*#__PURE__*/ Object.freeze(['epic']);
export const MODULE_CONDITIONS = ['ready', 'incompatible', 'silent'];
