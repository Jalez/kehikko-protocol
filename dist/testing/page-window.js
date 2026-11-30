import { LIMITS } from '../limits.js';
import { PAGE_WINDOW_SAYS, pageWindowDeclined, pageWindowResult, pageWindowUnavailable, readPageWindow } from '../page-window.js';
/** A host that answers `page.window` the way one does, with the pure part (`readPageWindow`) a real one uses. */
export function fakePageWindowHost(options = {}) {
    const questions = [];
    const opened = [];
    let asking = false;
    const answers = options.kind === 'older' ? ['view.expand'] : ['view.expand', 'page.window'];
    const page = async (module, params, from = {}) => {
        if (options.kind === 'older')
            throw refusal('unknown-method', 'This Kehikot has no such method.');
        if (!(options.grants?.(module) ?? true))
            return pageWindowDeclined('Its manifest does not declare view:expand.');
        const read = readPageWindow(params, { pressed: from.pressed ?? false, asking, can: options.kind !== 'plain' });
        if (!read.ok)
            return read.result;
        asking = true;
        const open = await new Promise((done) => {
            let taken = false;
            const question = {
                module,
                title: read.title,
                bytes: read.bytes,
                answer: (said) => {
                    if (taken)
                        return;
                    taken = true;
                    asking = false;
                    done(said);
                },
            };
            questions.push(question);
            if (options.person)
                question.answer(options.person === 'open');
        });
        if (!open)
            return pageWindowDeclined(PAGE_WINDOW_SAYS.no);
        if (options.fails)
            return pageWindowUnavailable('The window could not be opened.');
        opened.push({ module, title: read.title, html: read.html });
        return { outcome: 'opened', why: '' };
    };
    return {
        answers,
        page,
        questions,
        opened,
        connection: (module, from = { pressed: true }) => ({
            answers: answers.filter((method) => method !== 'page.window' || (options.grants?.(module) ?? true)),
            request: (method, params) => (method === 'page.window' ? page(module, params, from) : Promise.reject(refusal('unknown-method', 'This test host answers nothing else.'))),
        }),
    };
}
/** A refusal in the shape of the client's `HostRefused`. */
function refusal(reason, error) {
    return Object.assign(new Error(error), { refusal: { reason, error, ...(reason === 'unknown-method' ? { declined: 'host-too-old', since: '2.117.0' } : {}) } });
}
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
/**
 * A host held to what `page.window` owes, word for word what a person is shown: no press, nothing asked; asked
 * every time; one question at a time, and whichever module's it is; nothing open before the yes, nothing after
 * a no; what is opened is what was shown and what was sent; too large is `too-big`, and what cannot be read is
 * declined, unasked; every no has words; and with no program for it, `unavailable`.
 */
export async function pageWindowConformance(options) {
    const failures = [];
    const passed = [];
    const check = (ok, what, why) => (ok ? passed : failures).push(ok ? what : `${what}: ${why}`);
    const [one, other] = ['kehikot.conformance', 'kehikot.conformance-too'];
    const page = { title: 'A page', html: '<!doctype html><p>A page</p>' };
    const pressed = { pressed: true };
    const said = (value) => JSON.stringify(value)?.slice(0, 200) ?? 'nothing';
    /** What an ask that puts no question comes to; a question it puts after all is answered no, and said. */
    const unasked = async (module, params, from) => {
        const before = options.questions().length;
        let came;
        const asked = options.ask(module, params, from).then((value) => void (came = value), (error) => void (came = String(error)));
        await Promise.race([asked, pause(300)]);
        const more = options.questions().slice(before);
        for (const question of more)
            question.answer(false);
        await Promise.race([asked, pause(300)]);
        const read = pageWindowResult.safeParse(came);
        return { asked: more.length > 0, outcome: read.success ? read.data.outcome : null, said: said(came) };
    };
    const question = async () => {
        for (let i = 0; i < 30 && options.questions().length === 0; i++)
            await pause(10);
        return options.questions()[0];
    };
    /** Ask, and answer the question that comes; null when none did. */
    const through = async (module, params, open) => {
        const asked = options.ask(module, params, pressed);
        const shown = await question();
        if (!shown)
            return { shown: null, read: await Promise.race([asked, pause(300)]), early: 0 };
        const early = options.opened().length;
        shown.answer(open);
        return { shown, read: await asked, early };
    };
    const silent = await unasked(one, page, { pressed: false });
    check(!silent.asked && silent.outcome === 'declined', 'asks nothing without a press', `it ${silent.asked ? 'asked the person' : `answered ${silent.said}`}.`);
    for (const time of ['the first time', 'and again, every time']) {
        const was = options.opened().length;
        const done = await through(one, page, true);
        check(done.shown?.title === page.title && done.shown.module === one, `asks the person, ${time}`, done.shown ? `the question shows ${said({ module: done.shown.module, title: done.shown.title })}.` : `there was no question; it answered ${said(done.read)}.`);
        check(done.shown !== null && done.early === was, `opens nothing before the yes, ${time}`, 'a window was opened before the person answered.');
        const sent = options.opened().slice(was);
        check(done.read?.outcome === 'opened' && sent.length === 1 && sent[0].html === page.html && sent[0].title === page.title, `opens exactly what was sent, ${time}`, `it answered ${said(done.read)} and opened ${said(sent)}.`);
    }
    const was = options.opened().length;
    const refused = await through(one, page, false);
    const no = pageWindowResult.safeParse(refused.read);
    check(no.success && no.data.outcome === 'declined' && options.opened().length === was, 'opens nothing after a no, and says so in words', `it answered ${said(refused.read)} and opened ${options.opened().length - was}.`);
    const first = options.ask(one, page, pressed);
    const open = await question();
    for (const [what, module] of [['the same module', one], ['another', other]]) {
        const second = await unasked(module, page, pressed);
        check(Boolean(open) && !second.asked && second.outcome === 'declined', `asks one question at a time, whoever asks again: ${what}`, second.asked ? 'a second question was put.' : `it answered ${second.said}.`);
    }
    open?.answer(false);
    await Promise.race([first, pause(300)]);
    const after = await through(other, page, false);
    check(after.shown !== null, 'asks again once the question is answered', `there was no question; it answered ${said(after.read)}.`);
    const most = LIMITS.PAGE_WINDOW_HTML;
    for (const [what, html] of [['one byte more', 'x'.repeat(most + 1)], ['more in bytes than in characters', '農'.repeat(Math.ceil((most + 1) / 3))], ['half a character more', `${'x'.repeat(most - 1)}é`]]) {
        const large = await unasked(one, { ...page, html }, pressed);
        check(!large.asked && large.outcome === 'too-big', `a page that is too large is too-big, unasked: ${what}`, large.asked ? 'the person was asked.' : `it answered ${large.said}.`);
    }
    const exact = await through(one, { ...page, html: 'x'.repeat(most) }, false);
    check(exact.shown !== null, 'a page of exactly the most is asked about', `it answered ${said(exact.read)}.`);
    for (const [what, params] of [
        ['no title', { html: page.html }],
        ['a title of two lines', { ...page, title: 'A page\nOpen' }],
        ['a title nobody can see', { ...page, title: '​‮‍' }],
        ['a title too long', { ...page, title: 'x'.repeat(LIMITS.PAGE_WINDOW_TITLE + 1) }],
        ['no page', { title: page.title }],
        ['an empty page', { ...page, html: '' }],
        ['a page that is not text', { ...page, html: 5 }],
        ['nothing at all', null],
    ]) {
        const odd = await unasked(one, params, pressed);
        check(!odd.asked && odd.outcome !== 'opened', `asks nothing about what it cannot read: ${what}`, odd.asked ? 'the person was asked.' : `it answered ${odd.said}.`);
    }
    const from = options.opened().length;
    const unseen = await through(one, { ...page, title: ' A‮ pa​ge­ ', module: other, project: '/elsewhere', url: 'https://example.com' }, true);
    check(unseen.shown?.title === 'A page' && unseen.shown.module === one && options.opened()[from]?.title === 'A page', 'shows what it opens: nothing unseen in the title, and the asker as the host knows it', `the question showed ${said(unseen.shown && { module: unseen.shown.module, title: unseen.shown.title })} and the window ${said(options.opened()[from]?.title)}.`);
    if (options.can) {
        options.can(false);
        const none = await unasked(one, page, pressed);
        options.can(true);
        check(!none.asked && none.outcome === 'unavailable', 'with nothing that can open one it is unavailable, unasked, in words', none.asked ? 'the person was asked.' : `it answered ${none.said}.`);
    }
    return { failures, passed };
}
/** `pageWindowConformance`, throwing one error that lists every failure. For a test. */
export async function expectPageWindowConformance(options) {
    const { failures, passed } = await pageWindowConformance(options);
    if (failures.length)
        throw new Error(`The host fails the page.window conformance:\n- ${failures.join('\n- ')}`);
    return { passed };
}
