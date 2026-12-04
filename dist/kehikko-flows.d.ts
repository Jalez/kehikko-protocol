import { z } from 'zod';
/** A place's key in the file: its space's ids joined by `/`, or `''` for no space. */
export declare const FLOW_PLACE: RegExp;
/** The key of a place, from its space's ids (none: `''`). */
export declare const flowPlaceKey: (space: readonly string[] | null | undefined) => string;
/** A label of a hand-on: one line of text, at most `LIMITS.FLOW_LABEL`. */
export declare const flowLabelSchema: z.ZodEffects<z.ZodString, string, string>;
/** One hand-on: kehikko `from` hands `label` to kehikko `to`. `by`: the agent's module that drew it; absent, the person's. */
export declare const kehikkoHandSchema: z.ZodObject<{
    from: z.ZodString;
    to: z.ZodString;
    label: z.ZodEffects<z.ZodString, string, string>;
    at: z.ZodString;
    by: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        module: z.ZodString;
        name: z.ZodCatch<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
    }, {
        module: string;
        name?: unknown;
    }>>>;
}, "strip", z.ZodTypeAny, {
    at: string;
    from: string;
    to: string;
    label: string;
    by?: {
        name: string;
        module: string;
    } | undefined;
}, {
    at: string;
    from: string;
    to: string;
    label: string;
    by?: unknown;
}>;
export type KehikkoHand = z.infer<typeof kehikkoHandSchema>;
/** One place: its kehikot in order (each once), and the hand-ons between them. Read one entry at a time. */
export declare const kehikkoFlowPlaceSchema: z.ZodObject<{
    kehikot: z.ZodEffects<z.ZodEffects<z.ZodCatch<z.ZodArray<z.ZodUnknown, "many">>, string[], unknown>, string[], unknown>;
    hands: z.ZodEffects<z.ZodCatch<z.ZodArray<z.ZodUnknown, "many">>, {
        at: string;
        from: string;
        to: string;
        label: string;
        by?: {
            name: string;
            module: string;
        } | undefined;
    }[], unknown>;
}, "strip", z.ZodTypeAny, {
    kehikot: string[];
    hands: {
        at: string;
        from: string;
        to: string;
        label: string;
        by?: {
            name: string;
            module: string;
        } | undefined;
    }[];
}, {
    kehikot?: unknown;
    hands?: unknown;
}>;
export type KehikkoFlowPlace = z.infer<typeof kehikkoFlowPlaceSchema>;
/** The file's version. A file of another version does not parse: a host leaves it alone and says so. */
export declare const KEHIKKO_FLOWS_VERSION = 1;
/**
 * `.kehikot/host/kehikko-flows.json`. A place that does not read, or under a key that is no place, is left out,
 * never the file. A file that is not this shape at all does not parse: a host then shows no flows, says why,
 * and never writes over it.
 */
export declare const kehikkoFlowsFileSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    places: z.ZodEffects<z.ZodCatch<z.ZodRecord<z.ZodString, z.ZodUnknown>>, Record<string, {
        kehikot: string[];
        hands: {
            at: string;
            from: string;
            to: string;
            label: string;
            by?: {
                name: string;
                module: string;
            } | undefined;
        }[];
    }>, unknown>;
}, "passthrough", z.ZodTypeAny, z.objectOutputType<{
    version: z.ZodLiteral<1>;
    places: z.ZodEffects<z.ZodCatch<z.ZodRecord<z.ZodString, z.ZodUnknown>>, Record<string, {
        kehikot: string[];
        hands: {
            at: string;
            from: string;
            to: string;
            label: string;
            by?: {
                name: string;
                module: string;
            } | undefined;
        }[];
    }>, unknown>;
}, z.ZodTypeAny, "passthrough">, z.objectInputType<{
    version: z.ZodLiteral<1>;
    places: z.ZodEffects<z.ZodCatch<z.ZodRecord<z.ZodString, z.ZodUnknown>>, Record<string, {
        kehikot: string[];
        hands: {
            at: string;
            from: string;
            to: string;
            label: string;
            by?: {
                name: string;
                module: string;
            } | undefined;
        }[];
    }>, unknown>;
}, z.ZodTypeAny, "passthrough">>;
export type KehikkoFlowsFile = z.infer<typeof kehikkoFlowsFileSchema>;
/** A hand-on asked for. */
export type HandAsk = Pick<KehikkoHand, 'from' | 'to' | 'label'>;
/**
 * THE RULE for a new hand-on at a place: why it is refused, in words, or null. `known` is every kehikko key the
 * project has. In order: a kehikko the project does not have; a kehikko handing to itself; a label that is not
 * one line of at most `LIMITS.FLOW_LABEL`; the same hand-on again; a place that would list more than
 * `LIMITS.FLOW_KEHIKOT` kehikot, or hold more than `LIMITS.FLOW_HANDS` hand-ons. Adding a kehikko a place
 * does not list yet is not refused: the host adds it and says so. Pure.
 */
export declare function flowRefusal(place: KehikkoFlowPlace | undefined, known: ReadonlySet<string> | readonly string[], next: HandAsk): string | null;
