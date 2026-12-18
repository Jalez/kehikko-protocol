import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { messageSendResult, messageTellParams } from '../agent-messages.js';
import { epicPartsOf } from '../compat.js';
import { checkoutsListResult } from '../checkouts.js';
import { doorPlaceSchema } from '../door.js';
import { projectPickResult } from '../methods.js';
import { HOST_FOLDER, KEHIKOT_DIR, PROJECT_FILE, SPACE_RECORD_FILE, TREE_MODULES, spaceDirUnder } from '../project.js';
import { isProjectResult, projectNamedResult } from '../serve/host.js';
import { servicesFindParams, servicesFindResult } from '../services.js';
import { nextRecordAt, recordAddParams, recordAddResult, recordAfter, recordKeyOf, recordReadParams, recordRowOf, sameStep } from '../step-record.js';
import { inSubtree } from '../subtree.js';
import { FakeSpaces } from './kehikot-spaces.js';
const SAYS = {
    noStep: 'No plan here publishes that step, and no conversation was started for it.',
    noSpace: 'There is no such space here.',
    otherStep: 'That token does not name this step, so nothing was added.',
    otherSpace: 'That token’s conversation was not started in this space or one above it, so nothing was added.',
    notHeld: (folder) => `This stand-in Kehikot holds no project at ${folder}.`,
};
/** The picker's answer when a scenario set none: the person closed it. */
const CANCELLED = /*#__PURE__*/ projectPickResult.parse({ outcome: 'cancelled' });
const placeIds = (place) => (place.space ?? []).map((one) => one.id);
export class FakeHeld extends FakeSpaces {
    /** The projects held besides the main one (`hold`). */
    others = [];
    /** The folders a project HAD, each to where it went (`move`). */
    formerly = new Map();
    /** The worktrees the host made for the main project's spaces (`checkouts.list`), as `madeCheckoutSchema` reads them. */
    checkouts = [];
    /** The providers of a service, by its name, when a scenario sets them; otherwise those whose manifests say so (`services.find`). */
    providers = new Map();
    /** What the person does in the project picker (`projects.pick`): `pickProject` sets it. */
    pick = CANCELLED;
    /** Each record, by `recordKeyOf`: what `record.add` added. */
    records = new Map();
    /** Every module's news to a place (`messages.tell`), in order. */
    tells = [];
    placed = new Map();
    /** Whether a scenario put the tree on disk (`writeTree`): an edit the host makes then writes it again. */
    written = false;
    /* ---------------------------------------------------------------- what a scenario sets */
    /**
     * A conversation of an agent module, placed in `space`: the token its door calls carry. The fourth argument is its
     * own id (as before) or what it was started for: `{ conversation, step, startedIn }`.
     */
    place(token, by, space, started) {
        const options = typeof started === 'string' ? { conversation: started } : (started ?? {});
        const path = space.map((id, n) => ({ id, name: this.node(space.slice(0, n + 1))?.name ?? id }));
        const place = doorPlaceSchema.parse({
            token,
            ...(options.conversation ? { conversation: options.conversation } : {}),
            projectId: this.projectId,
            project: this.project,
            projectName: this.projectName,
            ...epicPartsOf([...space]),
            kehikko: null,
            space: path.length ? path : null,
            ...(options.step ? { step: options.step } : {}),
            ...(options.startedIn ? { startedIn: [...options.startedIn] } : {}),
        });
        this.placed.set(token, { by, place });
    }
    /** Another project folder this host holds: answered by `/host/is-project` and `/host/project-named`. */
    hold(project) {
        const held = { folder: project.folder, id: project.id ?? `project-${String(this.others.length + 2).padStart(4, '0')}`, name: project.name ?? project.folder.split('/').filter(Boolean).pop() ?? project.folder };
        this.others.push(held);
        return held;
    }
    /** A held project's folder moved from `from` to `to`: `from` is now a path it HAD (`movedTo`). The main project moves too. */
    move(from, to) {
        const other = this.others.find((one) => one.folder === from);
        if (from === this.project)
            this.project = to;
        else if (other)
            other.folder = to;
        else
            throw new Error(SAYS.notHeld(from));
        for (const [was, now] of this.formerly)
            if (now === from)
                this.formerly.set(was, to);
        this.formerly.set(from, to);
    }
    /** The project held at `folder` now, or null. */
    heldAt(folder) {
        if (folder === this.project)
            return { folder: this.project, id: this.projectId, name: this.projectName };
        return this.others.find((one) => one.folder === folder) ?? null;
    }
    /** What the person does in the picker: picks the project held at `folder`, or `null` to close it. */
    pickProject(folder) {
        if (folder === null)
            return void (this.pick = CANCELLED);
        const held = this.heldAt(folder);
        if (!held)
            throw new Error(SAYS.notHeld(folder));
        this.pick = projectPickResult.parse({ outcome: 'picked', project: { path: held.folder, name: held.name, id: held.id } });
    }
    /**
     * Put the main project on the tree of spaces on disk, as the host does: `.kehikot/project.json` (when there is none),
     * Root's `modules/host/space.json` (the switch `projectOnTree` reads) and, for every space, its folder with its own
     * `space.json` (its name and the order of its sub-spaces). Answers the `.kehikot` folder. Once written, a space the
     * host makes (`spaces.create`) is written too.
     */
    writeTree() {
        this.written = true;
        const base = join(this.project, KEHIKOT_DIR);
        const write = (space, record) => {
            const dir = join(spaceDirUnder(base, space), TREE_MODULES, HOST_FOLDER);
            mkdirSync(dir, { recursive: true });
            writeFileSync(join(dir, `${SPACE_RECORD_FILE}.json`), `${JSON.stringify({ version: 1, ...record }, null, 2)}\n`);
        };
        mkdirSync(base, { recursive: true });
        if (!existsSync(join(base, PROJECT_FILE)))
            writeFileSync(join(base, PROJECT_FILE), `${JSON.stringify({ id: this.projectId, createdAt: null }, null, 2)}\n`);
        const walk = (nodes, above) => {
            for (const one of nodes) {
                write([...above, one.id], { name: one.name, order: one.children.map((child) => child.id), ...(one.summary ? { summary: one.summary } : {}) });
                walk(one.children, [...above, one.id]);
            }
        };
        write([], { order: this.tree.map((one) => one.id) });
        walk(this.tree, []);
        return base;
    }
    treeChanged() {
        if (this.written)
            this.writeTree();
    }
    /* ---------------------------------------------------------------- the routes a server reads */
    /** `/host/is-project?path=`: held (with its id), a path a held project had (`movedTo`, with its id), or not a project. */
    isProject(path) {
        const held = this.heldAt(path);
        if (held)
            return isProjectResult.parse({ ok: true, project: true, id: held.id });
        const now = this.formerly.get(path);
        const went = now ? this.heldAt(now) : null;
        if (now && went)
            return isProjectResult.parse({ ok: true, project: false, movedTo: now, id: went.id, why: `The project that was here is now at ${now}.` });
        return isProjectResult.parse({ ok: true, project: false });
    }
    /** `/host/project-named?named=`: a held project by its folder, id or name (any case). */
    projectNamed(named) {
        const said = named.trim();
        const all = [{ folder: this.project, id: this.projectId, name: this.projectName }, ...this.others];
        const held = all.find((one) => said === one.folder || said === one.id || said.toLowerCase() === one.name.toLowerCase());
        return projectNamedResult.parse(held ? { ok: true, project: true, path: held.folder, id: held.id, name: held.name } : { ok: true, project: false, why: `This host holds no project called ${said}.` });
    }
    /* ---------------------------------------------------------------- answers */
    /** `checkouts.list`: the worktrees the host made, held to `checkoutsListResult`. */
    checkoutsRead() {
        return checkoutsListResult.parse({ checkouts: this.checkouts });
    }
    /** `services.find`: the providers a scenario set, or those whose manifests describe the service; placed ones first. */
    servicesFound(raw, modules) {
        const asked = servicesFindParams.safeParse(raw);
        if (!asked.success)
            return { ok: false, error: `services.find: ${asked.error.issues[0]?.path.join('.') || 'params'} — ${asked.error.issues[0]?.message ?? 'malformed'}.` };
        const { service, kehikko } = asked.data;
        const set = this.providers.get(service);
        const found = set ?? [...modules].flatMap((one) => (one.services?.[service] === undefined ? [] : [{ module: one.id, name: one.name ?? one.id, descriptor: one.services[service] }]));
        const providers = found
            .map((one) => ({ ...one, placed: kehikko ? (one.placed ?? false) : null }))
            .sort((a, b) => Number(b.placed === true) - Number(a.placed === true));
        return { ok: true, data: servicesFindResult.parse({ providers }) };
    }
    /** `record.add`, as the host does: the space (or, older, a step a conversation was started for), and a token only for its own. */
    recordAdd(module, raw) {
        const read = recordAddParams.safeParse(raw);
        if (!read.success)
            return { ok: false, error: `That is not a row: ${read.error.issues[0]?.path.join('.') || 'params'} — ${read.error.issues[0]?.message ?? 'malformed'}.` };
        const { step, space, token, ...entry } = read.data;
        const place = token ? (this.placed.get(token)?.place ?? null) : null;
        const answer = (said) => ({ ok: true, data: recordAddResult.parse(said) });
        if (step && token && !sameStep(place?.step ?? null, step))
            return answer({ outcome: 'declined', why: SAYS.otherStep });
        if (space && token && !(place?.startedIn && inSubtree(place.startedIn, space)))
            return answer({ outcome: 'declined', why: SAYS.otherSpace });
        const stepped = step ? [...this.placed.values()].find((one) => sameStep(one.place.step ?? null, step)) : undefined;
        if (space && space.length && !this.node(space))
            return answer({ outcome: 'unknown', why: SAYS.noSpace });
        if (step && !stepped)
            return answer({ outcome: 'unknown', why: SAYS.noStep });
        const key = space ? recordKeyOf({ space }) : recordKeyOf({ space: placeIds(stepped.place) });
        const had = this.records.get(key) ?? [];
        const row = recordRowOf(entry, { id: `r${[...this.records.values()].flat().length + 1}`, at: nextRecordAt(had.at(-1)?.at, new Date(this.now())), module, session: place?.conversation ?? token ?? null });
        this.records.set(key, [...had, row]);
        return answer({ outcome: 'added', id: row.id });
    }
    /** `record.read`: one space's record (or, older, a step's space's), after `since`. */
    recordRead(raw) {
        const read = recordReadParams.safeParse(raw);
        if (!read.success)
            return { ok: false, error: 'Name the space: { space: [ids], since? } (or, older, { step: { module, epic, id } }).' };
        const stepped = read.data.step ? [...this.placed.values()].find((one) => sameStep(one.place.step ?? null, read.data.step)) : undefined;
        const space = read.data.space ?? (stepped ? placeIds(stepped.place) : []);
        return { ok: true, data: recordAfter(this.records.get(recordKeyOf({ space })) ?? [], read.data.since) };
    }
    /** `messages.tell`: a module's news to every placed session at the place (its epic, parts, space, kehikko). */
    tell(module, raw) {
        const asked = messageTellParams.safeParse(raw);
        if (!asked.success)
            return { ok: false, error: `messages.tell: ${asked.error.issues[0]?.path.join('.') || 'params'} — ${asked.error.issues[0]?.message ?? 'malformed'}.` };
        const { to, body, kind } = asked.data;
        const at = to.place;
        const reaches = (place) => (at.epic === undefined || place.epic === at.epic)
            && (at.parts === undefined || place.parts.length === 0 || place.parts.some((part) => at.parts.includes(part)))
            && (at.space === undefined || inSubtree(at.space, placeIds(place)))
            && (at.kehikko === undefined || place.kehikko?.key === at.kehikko);
        const reached = [...this.placed].filter(([, one]) => reaches(one.place)).map(([token]) => token);
        const id = this.tells.length + 1;
        this.tells.push({ id, module, place: at, body, kind: kind ?? null, reached });
        return { ok: true, data: messageSendResult.parse({ outcome: 'sent', id }) };
    }
}
