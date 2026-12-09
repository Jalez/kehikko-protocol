import { launchHeaders } from './secret.js';
import { LIMITS } from '../limits.js';
import { SERVICE_CALL_SAYS, callDeclined, callUnavailable, plainWords, serviceAnswer, serviceCalled, } from '../service-calls.js';
import { HOST_CALLER, SERVICE_CALLER_HEADER, SERVICE_PASS_HEADER, servicePath } from '../services.js';
import { askHost } from './ask.js';
/**
 * Call another module's service through the host, for the conversation a token names. Answers what became
 * of it, always in words when it is a no (a Kehikot before 2.116.0, too); never throws. Ask once: a call that
 * was `unavailable` because nothing answered in time may have been done.
 */
export async function callService(service, op, body, options) {
    const asked = await askHost('services.call', { service, op, body, token: options.token }, { module: options.module, timeoutMs: options.timeoutMs ?? LIMITS.SERVICE_CALL_MS, ...(options.env ? { env: options.env } : {}), ...(options.fetch ? { fetch: options.fetch } : {}) });
    if (asked.ok)
        return serviceCalled(service, op, asked.data);
    return asked.refused === 'grant' ? callDeclined(asked.why) : callUnavailable(asked.why);
}
/**
 * The HOST's relaying of one call: posted to the provider as the host's own (`vouchHost`), and read within
 * `LIMITS.SERVICE_CALL_PROVIDER_MS` and `LIMITS.SERVICE_CALL_BYTES`. One answer: what comes later, or more of
 * it, changes nothing. Its words never say where the provider is, who it is, or what failed in a program's
 * terms; a provider's own refusal is said in the provider's words. Follows no redirect. Never throws.
 */
export async function relayServiceCall(options) {
    const out = (result, whole = null) => ({ result, whole });
    let url;
    try {
        if (!servicePath.safeParse(options.path).success)
            return out(callUnavailable(SERVICE_CALL_SAYS.silent));
        url = `${new URL(options.origin).origin}${options.path}`;
    }
    catch {
        return out(callUnavailable(SERVICE_CALL_SAYS.silent));
    }
    const control = new AbortController();
    let timer;
    const late = new Promise((done) => {
        timer = setTimeout(() => {
            done(out(callUnavailable(SERVICE_CALL_SAYS.late)));
            control.abort();
        }, options.timeoutMs ?? LIMITS.SERVICE_CALL_PROVIDER_MS);
    });
    const asked = (async () => {
        try {
            const response = await (options.fetch ?? fetch)(url, {
                method: 'POST',
                headers: { 'content-type': 'application/json', accept: 'application/json', [SERVICE_CALLER_HEADER]: HOST_CALLER, [SERVICE_PASS_HEADER]: options.pass, ...launchHeaders() },
                body: JSON.stringify(options.request),
                redirect: 'error',
                signal: control.signal,
            });
            const text = await bounded(response, LIMITS.SERVICE_CALL_BYTES, control);
            if (text === null)
                return out(callUnavailable(SERVICE_CALL_SAYS.oversized));
            let body;
            try {
                body = JSON.parse(text);
            }
            catch {
                return out(callUnavailable(SERVICE_CALL_SAYS.unreadable));
            }
            if (!response.ok)
                return out(callDeclined(refusalIn(body)));
            const answer = serviceAnswer(options.spec, body);
            return answer ? out({ outcome: 'answered', why: '', answer }, body) : out(callUnavailable(SERVICE_CALL_SAYS.unreadable));
        }
        catch {
            return out(callUnavailable(SERVICE_CALL_SAYS.silent));
        }
    })();
    try {
        return await Promise.race([asked, late]);
    }
    finally {
        clearTimeout(timer);
    }
}
/** A provider's refusal in its own words, or that it gave none. */
function refusalIn(body) {
    const said = body && typeof body === 'object' ? body : {};
    for (const one of [said.why, said.error])
        if (typeof one === 'string' && plainWords(one).trim())
            return one;
    return 'It would not, and gave no reason.';
}
/** A response's text, or null when it is more than `most` bytes: read no further than that. */
async function bounded(response, most, control) {
    if (!response.body)
        return '';
    const reader = response.body.getReader();
    const chunks = [];
    let size = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done)
            break;
        size += value.byteLength;
        if (size > most) {
            control.abort();
            void reader.cancel().catch(() => undefined);
            return null;
        }
        chunks.push(value);
    }
    return new TextDecoder().decode(Buffer.concat(chunks));
}
