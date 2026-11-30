import { type ServiceOp, type ServicesCallResult } from '../service-calls.js';
/**
 * 2.116.0. `services.call` from a module's SERVER, and the host's relaying of one. Node-only, like the rest
 * of `/serve`. The shapes are `service-calls.ts`; design notes: docs/services.md, "A call through the host".
 */
export interface CallThroughHostOptions {
    /** This module's id: who asks. It declares `services:call`. */
    module: string;
    /** The place token that came with the request this call is for: the conversation that asks. */
    token: string;
    env?: Record<string, string | undefined>;
    timeoutMs?: number;
    fetch?: typeof fetch;
}
/**
 * Call another module's service through the host, for the conversation a token names. Answers what became
 * of it, always in words when it is a no (a Kehikot before 2.116.0, too); never throws. Ask once: a call that
 * was `unavailable` because nothing answered in time may have been done.
 */
export declare function callService(service: string, op: string, body: Record<string, unknown>, options: CallThroughHostOptions): Promise<ServicesCallResult>;
export interface RelayOptions {
    /** The provider in use: its registered origin, and the route its descriptor gives the operation. */
    origin: string;
    path: string;
    spec: ServiceOp;
    /** What it is sent (`serviceRequest`), and the pass the host minted for this one call. */
    request: Record<string, unknown>;
    pass: string;
    timeoutMs?: number;
    fetch?: typeof fetch;
}
/** What a relayed call came to: what the caller is told, and the provider's whole answer for the host's own records. */
export interface Relayed {
    result: ServicesCallResult;
    whole: unknown;
}
/**
 * The HOST's relaying of one call: posted to the provider as the host's own (`vouchHost`), and read within
 * `LIMITS.SERVICE_CALL_PROVIDER_MS` and `LIMITS.SERVICE_CALL_BYTES`. One answer: what comes later, or more of
 * it, changes nothing. Its words never say where the provider is, who it is, or what failed in a program's
 * terms; a provider's own refusal is said in the provider's words. Follows no redirect. Never throws.
 */
export declare function relayServiceCall(options: RelayOptions): Promise<Relayed>;
