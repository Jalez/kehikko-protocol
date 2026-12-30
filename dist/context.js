import { z } from './zod.js';
import { LIMITS } from './limits.js';
import { trackerSignalSchema } from './tracker.js';
import { contentSignalSchema } from './content.js';
import { EPIC_SLUG, MODULE_ID, PROJECT_ID } from './ids.js';
import { partsSchema } from './parts.js';
import { passageSchema } from './passage.js';
import { sharedLocationSchema } from './location.js';
import { ADDRESS_SLOTS_MOST, sharedAddressSchema } from './address.js';
import { sharedShowSchema } from './show.js';
import { filterChoiceSchema } from './filters.js';
import { kehikkoSchema, ref } from './fragments.js';
import { MODULE_SCOPES } from './scope.js';
import { spaceSchema } from './spaces.js';
import { STORAGE } from './tree.js';
import { PAGE_BACKGROUNDS } from './page.js';
import { instanceSchema } from './instance.js';
import { contextAgentSchema } from './get-started.js';
/* ------------------------------------------------------------------------ *
 * Dispositions: why a reference closed, in a person's words
 * ------------------------------------------------------------------------ */
/**
 * What a closed reference came to: the four answers people give for why it closed. Open to
 * extension: a module meeting a value it does not know treats the ref as closed for a reason it cannot name.
 */
export const DISPOSITIONS = ['done', 'wont-do', 'duplicate', 'superseded'];
/**
 * One person's verdict on one reference, as the host holds it. Marks only: what a tracker says is
 * derived by `deriveDisposition` in `facets.ts`, where a mark wins. `target` is the other ref for
 * `duplicate` (of it) and `superseded` (by it), else null; `by` (who) and `at` (ISO time) are the host's.
 */
export const dispositionSchema = /*#__PURE__*/ z.object({
    ref,
    value: /*#__PURE__*/ z.enum(DISPOSITIONS),
    target: /*#__PURE__*/ ref.nullable().default(null),
    note: /*#__PURE__*/ z.string().max(LIMITS.SUMMARY).default(''),
    by: /*#__PURE__*/ z.string().max(LIMITS.NAME).nullable().default(null),
    at: /*#__PURE__*/ z.string().max(LIMITS.NAME).nullable().default(null),
});
/* ------------------------------------------------------------------------ *
 * Containers: what is arranged on the kehikko, what each shows, which are aimed at
 * ------------------------------------------------------------------------ */
/**
 * What one container says it is showing. Module → host with `showing.set`, re-sent when the answer
 * changes, including to nothing. The host cannot check it and relays it unchanged, attributed to
 * the container that said it; a consumer treats it as that container's word.
 */
export const showingSchema = /*#__PURE__*/ z.object({
    /** The references this container is showing. The same strings `selection` carries. */
    refs: /*#__PURE__*/ z.array(ref).max(LIMITS.REFS).default([]),
    /** The places in documents it is showing, at whatever precision it has. `quoted` should be empty. */
    documents: /*#__PURE__*/ z.array(passageSchema).max(LIMITS.SHOWING_DOCUMENTS).default([]),
});
/**
 * One container on the kehikko: which module, whether it is picked out, and what it is showing.
 * Every container is listed, with `showing` empty for one that has said nothing. The host may fold
 * the current `passage` and `selection` into their setter's row. `module` is the module's id.
 */
export const containerSchema = /*#__PURE__*/ z.object({
    module: /*#__PURE__*/ z.string().regex(MODULE_ID),
    /** Whether this container is picked out as a target on this kehikko. The host's own fact. */
    selected: /*#__PURE__*/ z.boolean().default(false),
    /**
     * Whether this container is folded to its header. The host's own fact, changed by a person's
     * press, by `view.fold` and by an agent at the host's door. Absent from a host that does not say,
     * which a reader takes as not folded. Optional, not defaulted, so a host that builds this list by
     * hand is not made to say it.
     */
    folded: /*#__PURE__*/ z.boolean().optional(),
    /** What it says it is showing, or nothing. Never absent, for the reason `filters` is `{}` and not missing. */
    showing: /*#__PURE__*/ showingSchema.default({}),
});
/**
 * 2.9.0. How much of the project a context is about: `epic`, the one epic named in `epic` (or none
 * open), or `project`, every epic of the project at once — the host's "All epics". Two words,
 * closed: a module that meets another reads it as `epic`.
 */
export const CONTEXT_SCOPES = ['epic', 'project'];
/**
 * What a module is told about where the reader is standing: the host's own knowledge of the open
 * epic and project. `epic` is null when none is open. Fields are null or empty rather than absent,
 * so a module can move into "none".
 */
export const contextSchema = /*#__PURE__*/ z.object({
    epic: /*#__PURE__*/ z.string().regex(EPIC_SLUG).nullable().default(null),
    /**
     * The scope the container works at (2.29.0): what its content belongs to, one of `MODULE_SCOPES`.
     * A host tells each container its own: the scope the person picked for it among the ones its
     * module lists in `modes`, or the module's default (the first mode's), and on "All epics" `project`
     * for one at `epic` or `part` (`toldScope`). A host tells a module only a word it listed, `epic`
     * or `project`, so a module built before 2.29.0 is never told a word it cannot parse.
     *
     * 2.9.0 gave it two words, `epic` and `project` ("All epics" in the host). Absent means `epic`: a
     * host older than 2.9.0 never says it, and `readScope` (or the older `scopeOf`) reads it that way.
     * On "All epics" `epic` is null and `parts` is empty — which is NOT "no epic open". When the person
     * picked `project` for one container, `epic` is still the open epic, and a module at `project`
     * shows the whole project regardless of it. Optional, not defaulted, so a parsed older context
     * stays as it was sent; a word this package does not know reads as absent.
     */
    scope: /*#__PURE__*/ z.enum(MODULE_SCOPES).optional().catch(undefined),
    /** What the project is called: the name a module puts on screen, not a path. */
    project: /*#__PURE__*/ z.string().max(LIMITS.PROJECT).nullable().default(null),
    /**
     * Where the project is: an absolute folder path on the host's machine, which this package cannot
     * check. Null when the host has no folder to point at: a module may name the project and must not
     * pretend to open it. A host should fill this and `project` in one place, from one project.
     */
    projectPath: /*#__PURE__*/ z.string().min(1).max(LIMITS.PATH).nullable().default(null),
    /**
     * 2.1.0. Which project this is, for good: the id the host keeps in `<projectPath>/.kehikot/project.json`
     * (see `PROJECT_ID`), the same after the folder is renamed or moved. Null from a host older than
     * 2.1.0 or with no project. A module keys MACHINE-level state by it, falling back to `projectPath`
     * (`projectKey`); state kept inside the project needs neither. Sent with `project` and `projectPath`.
     */
    projectId: /*#__PURE__*/ z.string().regex(PROJECT_ID).nullable().default(null),
    theme: /*#__PURE__*/ z.enum(['light', 'dark']).default('light'),
    /**
     * 2.82.0. How the host draws the container around this module's page, as the person set it in its
     * Appearance settings: `background` is `card` when the container has its own surface behind the
     * page, `none` when the canvas shows through. Sent in the greeting and in every context, so a
     * change arrives like a change of theme. The client applies it by default (`BACKGROUND_ATTR` on
     * `<html>`, `BACKGROUND_CSS`); read it with `backgroundOf`. Optional, not defaulted: absent from a
     * host before 2.82.0, which means `card`; a word this package does not know reads as `card`.
     */
    appearance: /*#__PURE__*/ z.object({ background: /*#__PURE__*/ z.enum(PAGE_BACKGROUNDS).catch('card') }).optional().catch(undefined),
    /**
     * The refs the person has picked out; `[]` when nothing is selected. A module asks the host to set
     * it with `selection.set` and the host tells everyone. Refs only: what kind each is does not travel.
     */
    selection: /*#__PURE__*/ z.array(ref).max(LIMITS.REFS).default([]),
    /**
     * Where in a document the reader is pointing. Null when no document is open, which is also what
     * a host that has never heard of passages sends.
     */
    passage: /*#__PURE__*/ passageSchema.nullable().default(null),
    /**
     * 2.13.0. Where in a change's code somebody is pointing, and why (`show`, or `comment` to start a
     * review comment there); see `location.ts`. One per kehikko, set with `location.set` and relayed to
     * every container. The host clears it when the selection no longer has its change
     * (`locationStands`). Null when nobody is pointing, which is also what an older host sends.
     */
    location: /*#__PURE__*/ sharedLocationSchema.nullable().default(null),
    /**
     * 2.16.0. The last web address handed to this kehikko to be shown, or null; see `address.ts`. Set
     * with `address.open` (or by the host for a person or an agent) and relayed to every container,
     * stamped with who asked and when. A module that shows pages (`REACTS_TO.address`) opens it when
     * its `at` is new (`addressIsNews`); everybody else may ignore it. Null from an older host.
     */
    address: /*#__PURE__*/ sharedAddressSchema.nullable().default(null),
    /**
     * 2.166.0. The newest address per sender and slot on this kehikko, newest first, at most `ADDRESS_SLOTS_MOST`
     * (`withSlotted`): the panes a module that shows pages keeps side by side, one per entry, each opened when its `at`
     * is new. Addresses with no slot are not here (`address` is). `[]` from an older host and when none was handed over.
     */
    addresses: /*#__PURE__*/ z.array(sharedAddressSchema).max(ADDRESS_SLOTS_MOST).catch([]).default([]),
    /**
     * 2.28.0. One thing a module asked to have shown on this kehikko (`view.goto { show }`), or null; see
     * `show.ts`. The host sends it only to a container on the kehikko the move ended on whose manifest
     * says it shows `subject` (`shows`), stamped with who asked and when; every other container is told
     * null. A module that holds that thing for the place it is on shows it when its `at` is new
     * (`showIsNews`); one that does not hold it does nothing. Null from an older host.
     */
    show: /*#__PURE__*/ sharedShowSchema.nullable().default(null),
    /**
     * Whether this module has been pinned. `true` means it keeps what it was last told, and further
     * changes to this canvas do not reach it until this goes false. A context is still sent when the
     * pin changes, in both directions.
     */
    pinned: /*#__PURE__*/ z.boolean().default(false),
    /**
     * What this canvas has been told to tell this module: one string the host composes from everything
     * aimed at it, for a module declaring `prompt` in its manifest. Null when there is no prompt for it.
     */
    prompt: /*#__PURE__*/ z.string().max(LIMITS.PROMPT).nullable().default(null),
    /**
     * Which kehikko (canvas) this context is about. Null when the host has no canvases; compare with
     * an event's `kehikko` to tell near from far. A kehikko is an arrangement: since 2.133.0 nothing a
     * module holds for its container is filed by it — that is the space's instance (`instance`). Where a
     * module still keeps something about the arrangement itself, it writes it under the `key`, not the
     * `id`: see `kehikkoSchema`.
     */
    kehikko: /*#__PURE__*/ kehikkoSchema.nullable().default(null),
    /**
     * 2.133.0. The instance this context is for: this module in the space the person stands in (`instance.ts`).
     * Everything a module holds for its container — a conversation, a terminal, a view, a draft — is filed
     * under `instance.key`, so a space that swaps its kehikko shows the same state. Absent from a host before
     * 2.133.0, which keeps one view per kehikko; read it with `instanceKeyOf`, which falls back to the key
     * made from `space`. Optional, not defaulted; one that does not parse reads as absent.
     */
    instance: /*#__PURE__*/ instanceSchema.optional().catch(undefined),
    /**
     * Which of the filters this module offered are currently chosen for it, per container. `{}` when
     * nothing is narrowed. For an id it does not recognise a module uses its own default for that
     * group and says nothing: the first choice it receives may predate what it now offers.
     */
    filters: /*#__PURE__*/ filterChoiceSchema.default({}),
    /**
     * 2.51.0. What this module last asked the host to keep for THIS container (`state.set`), verbatim
     * and opaque, or `null` when nothing is kept for it. A container is one module on one kehikko, so
     * the same module on two kehikot keeps two views, and its one page is told the other one's when the
     * person moves between them. Each frame is told its own, like `filters`; no other module sees it.
     *
     * 2.133.0. From a host that sends `instance`, this is the INSTANCE's string: this module in this space,
     * whatever kehikko shows it. A kehikko swap hands the page the same string; another space, another one.
     *
     * Absent (not null) from a host before 2.51.0, which keeps one string per MODULE and hands it over
     * only in the greeting (`hello.state`). The client reads this field when it is present and the
     * greeting's `state` when it is not; see `hostStore` and `useKept`.
     */
    kept: /*#__PURE__*/ z.string().max(LIMITS.MODULE_STATE).nullable().optional(),
    /**
     * Every container on this kehikko, broadcast whole to every frame; see `containerSchema`. `[]` when
     * the host says nothing about containers. When none is picked out, everything is in front of the person;
     * when some are, only the union of what those show, and a consumer lets the person turn that off.
     */
    containers: /*#__PURE__*/ z.array(containerSchema).max(LIMITS.CONTAINERS).default([]),
    /**
     * Why the open project's closed references closed, where a person has said. Per project, not per
     * canvas; only people's marks travel (see `dispositionSchema`). `[]` when nobody has said anything.
     * A module declaring `reacts: ['dispositions']` moves when it changes.
     */
    dispositions: /*#__PURE__*/ z.array(dispositionSchema).max(LIMITS.DISPOSITIONS).default([]),
    /**
     * When the open project's shared tracker reading last changed, and whether a read is in flight: the
     * signal, not the reading (rows stay behind `tracker.get`). Per project. A module declaring
     * `reacts: ['tracker']` re-asks `tracker.get` when `at` changes and draws busy while `refreshing`.
     */
    tracker: /*#__PURE__*/ trackerSignalSchema.default({}),
    /**
     * What has changed in the material kept for the open project's epics: the last change per source
     * and epic. The signal, not the material. Per project; a module declaring `reacts: ['content']`
     * re-reads what it shows when the entries for it move.
     */
    content: /*#__PURE__*/ contentSignalSchema.default([]),
    /**
     * The parts of the open epic, and which the person has picked out; see `parts.ts`. `[]` when the
     * epic has none. No module sets the pick; the list belongs to the epic, not a kehikko, and a module
     * asks for an edit of it with `parts.set`. With parts picked a module shows what `anchorInFocus` admits.
     */
    parts: /*#__PURE__*/ partsSchema.default([]),
    /**
     * 2.89.0. The space the person stands in (`spaces.ts`): its id, its path from the top-level space,
     * and the children picked out together, if any. Null when no space is open, on "All spaces", and
     * from a host before 2.89.0. `epic` and `parts` are still filled from it (`epicPartsOf`) for modules
     * that read them; a module that knows spaces narrows with `inSubtree(context.space, …)`.
     */
    space: /*#__PURE__*/ spaceSchema.nullable().default(null),
    /**
     * 2.136.0. How the open project's `.kehikot/` is laid out: `'tree'` once it mirrors the tree of spaces
     * (`TREE_MODULES` in `project.ts`), where a module keeps a space's data in `moduleDir(p, id, space)`
     * and the whole project's in `moduleDir(p, id, null)`. Absent or null: the flat layout, one folder per
     * module (`moduleDir(p, id)`), from an older host or a project that has not moved. Read it with
     * `storageOf`. One that does not parse reads as absent.
     */
    storage: /*#__PURE__*/ z.enum(STORAGE).nullable().optional().catch(undefined),
    /**
     * 2.149.0. The agent a person on this kehikko talks to: its primary agent module (the one they chose,
     * or the only one there), by name, and how its program spells a skill when its module says
     * (`get-started.ts`). What an empty module's `GetStarted` says "type /name in …" with. Null when the
     * kehikko has no agent module, or several and none chosen. Optional, not defaulted: absent from a host
     * before 2.149.0; one that does not parse reads as absent. The same at every space, Root included.
     */
    agent: /*#__PURE__*/ contextAgentSchema.nullable().optional().catch(undefined),
    /** 2.210.0. This frame's agent role on its kehikko. Missing, unknown or null clears the crown. */
    agentRole: /*#__PURE__*/ z.enum(['primary', 'secondary', 'tertiary']).nullable().optional().catch(undefined),
});
/**
 * 2.9.0. Whether a context is about one epic or the whole project, `epic` when it does not say (a
 * host older than 2.9.0) or says a word this package does not know. Since 2.29.0 `machine`, `part`
 * and `kehikko` read as `epic` here too; read the container's scope itself with `readScope`. Takes anything with a `scope`, so a page can pass what it holds.
 */
export function scopeOf(context) {
    return context?.scope === 'project' ? 'project' : 'epic';
}
