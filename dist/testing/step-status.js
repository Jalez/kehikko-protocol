import { CONTENT_STEP_STATUS } from '../content.js';
import { spaceKeyOf, spaceOfAsk, stepsSpaceParams } from '../space-loop.js';
import { stepsStatusOf, stepsStatusResult, stepIsDone } from '../step-status.js';
/** The facts of a fixture, as `stepsStatusOf` asks for them. */
export function fixtureFacts(fixture) {
    return {
        refState: (ref) => (fixture.refs && Object.hasOwn(fixture.refs, ref) ? fixture.refs[ref] : 'unknown'),
        runsOf: (module, id) => {
            const key = `${module} ${id}`;
            return fixture.runs && Object.hasOwn(fixture.runs, key) ? fixture.runs[key] : [];
        },
    };
}
const refusal = (reason, why) => Object.assign(new Error(why), { reason });
/** A host that answers `steps.status` with the pure parts a real one uses (`stepsStatusOf`), and stores none of it. */
export function fakeStepsStatusHost(options = {}) {
    /* 2.138.0: one map, by space key; an epic is the top-level space `[epic]`. */
    const epics = new Map([...Object.entries(options.epics ?? {}), ...Object.entries(options.spaces ?? {})]);
    const now = options.now ?? (() => new Date());
    const answers = options.kind === 'older' ? ['steps.list'] : ['steps.list', 'steps.status'];
    const host = {
        answers,
        content: [],
        asked: 0,
        connection: (module) => ({
            answers,
            request: async (method, params) => {
                if (method !== 'steps.status' || options.kind === 'older')
                    throw refusal('unknown-method', 'This Kehikot has no such method.');
                if (!(options.grants?.(module) ?? true))
                    throw refusal('not-granted', 'Its manifest does not declare steps:read.');
                const asked = stepsSpaceParams.safeParse(params ?? {});
                if (!asked.success)
                    throw refusal('bad-params', 'Name the space (or, older, the epic).');
                const fixture = epics.get(spaceKeyOf(spaceOfAsk(asked.data)));
                host.asked += 1;
                return { steps: fixture ? stepsStatusOf(fixture.steps, fixtureFacts(fixture)) : [] };
            },
        }),
        set: (space, fixture) => {
            const key = typeof space === 'string' ? space : spaceKeyOf(space);
            /* Content changes are keyed by the top-level space (`epic`); Root's is null, which counts for any. */
            const epic = key.split('/')[0] || null;
            const had = epics.get(key) ?? { steps: [] };
            epics.set(key, { ...had, ...fixture });
            const at = now().toISOString();
            host.content = [...host.content.filter((one) => !(one.source === CONTENT_STEP_STATUS && one.epic === epic)), { source: CONTENT_STEP_STATUS, epic, at }];
        },
    };
    return host;
}
/**
 * What a host's `steps.status` is held to, as problems in words; `[]` when it holds. It parses; it lists every
 * step once, in order; each turn is the rule's (`stepsStatusOf`) for the same facts; asked twice with nothing
 * moved, it says the same; and no step is `done` but by the person's mark or its refs merged or closed.
 */
export async function stepsStatusConformance(options) {
    const problems = [];
    const first = stepsStatusResult.safeParse(await options.ask(options.epic));
    if (!first.success)
        return [`its answer does not parse: ${first.error.issues[0]?.message ?? 'unknown'}`];
    const second = stepsStatusResult.safeParse(await options.ask(options.epic));
    if (!second.success || JSON.stringify(stripped(second.data)) !== JSON.stringify(stripped(first.data)))
        problems.push('asked twice with nothing moved, it said two things');
    const facts = fixtureFacts(options.fixture);
    const expected = stepsStatusOf(options.fixture.steps, facts);
    const said = first.data.steps;
    const keys = (list) => list.map((one) => `${one.module} ${one.id}`);
    if (JSON.stringify(keys(said)) !== JSON.stringify(keys(expected)))
        problems.push(`it lists ${keys(said).join(', ') || 'no step'}, not ${keys(expected).join(', ') || 'no step'}`);
    for (const one of said) {
        const want = expected.find((step) => step.module === one.module && step.id === one.id);
        if (want && want.turn !== one.turn)
            problems.push(`${one.module} ${one.id}: it says ${one.turn}, the rule says ${want.turn}`);
        const step = options.fixture.steps.find((two) => two.module === one.module && two.id === one.id);
        if (step && one.turn === 'done' && !stepIsDone(step, facts.refState))
            problems.push(`${one.module} ${one.id}: done, though nobody marked it and its refs are not all merged or closed`);
    }
    return problems;
}
/** `stepsStatusConformance`, throwing the problems as one error. */
export async function expectStepsStatusConformance(options) {
    const problems = await stepsStatusConformance(options);
    if (problems.length)
        throw new Error(`steps.status:\n- ${problems.join('\n- ')}`);
}
/** An answer without what a newer host may add beside the steps. */
const stripped = (result) => result.steps;
