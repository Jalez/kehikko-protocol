import { LIMITS } from '../limits.js';
import { linkKey, linkRefusal } from '../space-links.js';
import { SPACE_EDIT_SAYS, spaceLinkCallRefusal, spaceLinkOwnerRefusal, spacePressRefusal, spacesLinkParams, spacesLinkResult, spacesLinksResult, spacesStatesResult, spacesTreeResult, } from '../space-map.js';
import { spacesRunsParams, spacesRunsResult, spacesUnqueueParams, spacesUnqueueResult } from '../space-runs.js';
import { editSections, spacesSectionsParams, spacesSectionsResult } from '../space-sections.js';
import { spacesDescribeParams, spacesDescribeResult, summaryRefusal, summaryText } from '../space-summary.js';
/** How many links one conversation may change in an hour, and one project in a day: the host's pace on agents' links. */
export const FAKE_LINKS_PER_SESSION_HOUR = 20;
export const FAKE_LINKS_PER_PROJECT_DAY = 200;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** The limits in force when a scenario sets none. */
export const FAKE_RUN_LIMITS = { atWork: 3, startsAnHour: 8, depth: 2, queued: 0 };
const SAYS = {
    noLink: 'There is no such link; nothing changed.',
    notBlocks: 'Only a blocks link is stacked: a shares link makes nothing wait.',
    elsewhere: 'Nothing was changed: that conversation is in another project than the one the question names.',
    notWaiting: 'That start is no longer waiting.',
    noSpace: 'There is no such space.',
};
const ensure = (schema, raw) => schema.parse(raw);
const startsWith = (long, short) => short.length <= long.length && short.every((id, at) => id === long[at]);
/** A name as an id: lower case, runs of anything else one dash. */
export const fakeSpaceId = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export class FakeSpaces {
    project;
    projectId;
    projectName;
    /** The project's tree of spaces, root first. */
    tree = [];
    /** Root's own sections. */
    rootSections = [];
    links = [];
    /** Each space's state, by its path joined with `/`. */
    states = new Map();
    /** The spaces the person finished. */
    finished = [];
    /** The runs spaces started that are at work, and the starts that wait. */
    runs = [];
    waiting = [];
    /** The person's limits; `queued` is counted from `waiting`. */
    limits = { ...FAKE_RUN_LIMITS };
    /** The host's news of the spaces (`CONTENT_SPACES`): moves on every change. */
    stamp = 1;
    /** The agents' link changes counted for the pace, by `session:<id>` and `project`. */
    paces = new Map();
    now = Date.now;
    constructor(
    /** The main project's folder: `move` changes it, as a project moved on disk. */
    project, projectId, projectName) {
        this.project = project;
        this.projectId = projectId;
        this.projectName = projectName;
    }
    /* ---------------------------------------------------------------- setting the tree */
    node(path) {
        let level = this.tree;
        let found = null;
        for (const id of path) {
            found = level.find((one) => one.id === id) ?? null;
            if (!found)
                return null;
            level = found.children;
        }
        return found;
    }
    /** The path of the space called `name`, at any depth. Throws when there is none. */
    pathOf(name) {
        const walk = (nodes, above) => {
            for (const one of nodes) {
                if (one.name === name)
                    return [...above, one.id];
                const deeper = walk(one.children, [...above, one.id]);
                if (deeper)
                    return deeper;
            }
            return null;
        };
        const found = walk(this.tree, []);
        if (!found)
            throw new Error(`there is no space called ${JSON.stringify(name)}`);
        return found;
    }
    /** A new space called `name` in `parent` (`[]`: Root), its id made from the name. Answers its path. */
    add(parent, name) {
        const level = parent.length ? this.node(parent)?.children : this.tree;
        if (!level)
            throw new Error(`there is no space ${parent.join('/')} to add ${JSON.stringify(name)} to`);
        const id = fakeSpaceId(name);
        level.push({ id, name, kehikko: null, sections: [], section: null, summary: null, children: [] });
        this.stamp += 1;
        return [...parent, id];
    }
    setState(path, row) {
        const key = path.join('/');
        this.states.set(key, { state: 'idle', why: '', left: null, ...this.states.get(key), ...row });
        this.stamp += 1;
    }
    /* ---------------------------------------------------------------- reads */
    treeRead() {
        return ensure(spacesTreeResult, { tree: structuredClone(this.tree), finished: this.finished, root: { kehikko: null, sections: this.rootSections }, holds: [] });
    }
    linksRead() {
        const edges = this.links.map((one) => ({ key: linkKey(one), from: one.from, to: one.to, kind: one.kind, source: 'link', at: '2026-12-01T10:00:00Z', by: one.by, session: null, why: one.why, stacked: one.stacked, plan: null }));
        return ensure(spacesLinksResult, { edges, off: null });
    }
    statesRead() {
        const states = [...this.states].map(([key, row]) => ({ space: key.split('/'), state: row.state, why: row.why, left: row.left, finished: this.finished.some((one) => one.join('/') === key) }));
        return ensure(spacesStatesResult, { states, root: { parent: null }, steps: [] });
    }
    /** `spaces.runs`: one space's subtree (`[]` or none: the project), or, `everywhere`, this project marked as such. */
    runsRead(raw) {
        const asked = spacesRunsParams.safeParse(raw);
        const space = asked.success && !asked.data.everywhere ? (asked.data.space ?? []) : [];
        const everywhere = asked.success && asked.data.everywhere === true;
        const mark = (one) => (everywhere ? { ...one, project: this.projectId } : one);
        const runs = this.runs.filter((one) => startsWith(one.space, space)).map(mark);
        const waiting = this.waiting.filter((one) => startsWith(one.space, space)).map(mark);
        const limits = { ...this.limits, queued: this.waiting.length };
        const projects = everywhere && (runs.length || waiting.length) ? [{ id: this.projectId, name: this.projectName, limits }] : undefined;
        return ensure(spacesRunsResult, { runs, waiting, limits, ...(everywhere ? { projects: projects ?? [] } : {}) });
    }
    /* ---------------------------------------------------------------- edits */
    /** `spaces.unqueue`: the person's cancel of one waiting start, from a page on their press; never a server's. */
    unqueue(raw, from) {
        const refused = spacePressRefusal(from.kind === 'page' ? from : { kind: 'server', placed: false }, 'spaces.unqueue');
        if (refused)
            return ensure(spacesUnqueueResult, { outcome: 'declined', why: refused });
        const asked = spacesUnqueueParams.safeParse(raw);
        if (!asked.success)
            return ensure(spacesUnqueueResult, { outcome: 'declined', why: 'spaces.unqueue takes { id }: a waiting start’s id from spaces.runs.' });
        const at = this.waiting.findIndex((one) => one.id === asked.data.id);
        if (at < 0)
            return ensure(spacesUnqueueResult, { outcome: 'unchanged', why: SAYS.notWaiting });
        this.waiting.splice(at, 1);
        this.stamp += 1;
        return ensure(spacesUnqueueResult, { outcome: 'changed', why: '' });
    }
    /** `spaces.link`, the host's way: who may ask (`spaceLinkCallRefusal`), whose link it is, the pace, then `linkRefusal`. */
    link(raw, from) {
        const parsed = spacesLinkParams.safeParse(raw);
        if (!parsed.success)
            return declined(`That is not an edit of a link: ${parsed.error.issues[0]?.path.join('.') || 'params'} — ${parsed.error.issues[0]?.message ?? 'malformed'}.`);
        const asker = from.kind === 'page' ? from : { kind: 'server', placed: from.agent !== null };
        const refused = spaceLinkCallRefusal(asker, parsed.data);
        if (refused)
            return declined(refused);
        const agent = from.kind === 'server' ? from.agent : null;
        if (from.kind === 'server' && from.named !== null && agent && from.named !== agent.project)
            return declined(SAYS.elsewhere);
        const { act, from: start, to, kind, stacked } = parsed.data;
        const key = linkKey({ from: start, to, kind });
        const at = this.links.findIndex((one) => linkKey(one) === key);
        const there = at >= 0 ? this.links[at] : null;
        const owner = spaceLinkOwnerRefusal(act, there ? { by: there.by ?? undefined } : null, agent !== null);
        if (owner)
            return declined(owner, key);
        const write = (change) => {
            const slow = agent ? this.paced(agent.session) : null;
            if (slow)
                return declined(slow, key);
            change();
            if (agent)
                this.counted(agent.session);
            this.stamp += 1;
            return ensure(spacesLinkResult, { outcome: 'changed', why: '', key });
        };
        const unchanged = (why = '') => ensure(spacesLinkResult, { outcome: 'unchanged', why, key });
        if (act === 'stack' || act === 'unstack' || (act === 'add' && stacked !== undefined && there)) {
            if (!there)
                return unchanged(SAYS.noLink);
            if (there.kind !== 'blocks')
                return declined(SAYS.notBlocks, key);
            const on = act === 'add' ? stacked === true : act === 'stack';
            return there.stacked === on ? unchanged() : write(() => (there.stacked = on));
        }
        if (act === 'remove' || act === 'take-back')
            return there ? write(() => this.links.splice(at, 1)) : unchanged(SAYS.noLink);
        if (act === 'keep')
            return there ? write(() => (there.by = null)) : unchanged(SAYS.noLink);
        const ask = { from: start, to, kind };
        const no = linkRefusal(this.links, { steps: [], edges: [] }, this.tree, ask);
        if (no === 'Already linked so; nothing changed.')
            return unchanged(no);
        if (no)
            return declined(no, key);
        const why = (parsed.data.why ?? '').replace(/\s+/g, ' ').trim();
        return write(() => this.links.push({ ...ask, by: agent ? agent.by : null, why: agent && why ? why : null, stacked: stacked === true }));
    }
    paced(session) {
        const now = this.now();
        const mine = (this.paces.get(`session:${session}`) ?? []).filter((at) => now - at < HOUR);
        const ours = (this.paces.get('project') ?? []).filter((at) => now - at < DAY);
        if (mine.length >= FAKE_LINKS_PER_SESSION_HOUR)
            return `You changed ${FAKE_LINKS_PER_SESSION_HOUR} links in the last hour; ask the person before more.`;
        if (ours.length >= FAKE_LINKS_PER_PROJECT_DAY)
            return `Agents changed ${FAKE_LINKS_PER_PROJECT_DAY} links in this project today; ask the person before more.`;
        return null;
    }
    counted(session) {
        const now = this.now();
        for (const key of [`session:${session}`, 'project'])
            this.paces.set(key, [...(this.paces.get(key) ?? []).filter((at) => now - at < DAY), now]);
    }
    /** `spaces.sections`: an edit of one space's sections (`[]`: Root's), by `editSections`. */
    sections(raw) {
        const read = spacesSectionsParams.safeParse(raw);
        if (!read.success)
            return ensure(spacesSectionsResult, { outcome: 'declined', why: 'That is not a sections edit.' });
        const space = read.data.space;
        const here = space.length ? this.node(space) : null;
        if (space.length && !here)
            return ensure(spacesSectionsResult, { outcome: 'declined', why: SAYS.noSpace });
        const children = here ? here.children : this.tree;
        const done = editSections(here ? (here.sections ?? []) : this.rootSections, children, read.data);
        if (done.outcome === 'declined')
            return ensure(spacesSectionsResult, { outcome: 'declined', why: done.why });
        if (here)
            here.sections = done.sections;
        else
            this.rootSections = done.sections;
        for (const [child, section] of done.placed) {
            const one = children.find((node) => node.id === child);
            if (one)
                one.section = section;
        }
        if (done.outcome === 'changed')
            this.stamp += 1;
        return ensure(spacesSectionsResult, { outcome: done.outcome, why: '', section: done.section, sections: done.sections });
    }
    /** `spaces.describe`: a space's summary, held to `summaryRefusal`. */
    describe(raw) {
        /* The summary is judged by `summaryRefusal`, in the host's words; only the space is read off the schema here. */
        const space = spacesDescribeParams.shape.space.safeParse(raw.space);
        const node = space.success && space.data.length ? this.node(space.data) : null;
        if (!node)
            return ensure(spacesDescribeResult, { outcome: 'declined', why: SAYS.noSpace, summary: null });
        const refused = summaryRefusal(raw.summary);
        if (refused)
            return ensure(spacesDescribeResult, { outcome: 'declined', why: refused, summary: null });
        const summary = summaryText(String(raw.summary)).slice(0, LIMITS.SPACE_SUMMARY);
        if (summary === node.summary)
            return ensure(spacesDescribeResult, { outcome: 'unchanged', why: '', summary });
        node.summary = summary;
        this.stamp += 1;
        return ensure(spacesDescribeResult, { outcome: 'changed', why: '', summary });
    }
}
function declined(why, key = null) {
    return spacesLinkResult.parse({ outcome: 'declined', why, key });
}
/** The words a server is told for a pressed-only method (`SPACE_PRESSED_METHODS`), as the host declines it before anything else. */
export const serverPressRefusal = (method) => spacePressRefusal({ kind: 'server', placed: false }, method) ?? SPACE_EDIT_SAYS.serverUnqueue;
