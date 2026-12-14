import { z } from './zod.js';
import { type SpaceLike } from './spaces.js';
/** An instance key's spelling: a space path (possibly empty), a colon, a module id. */
export declare const INSTANCE_KEY: RegExp;
/**
 * What a host tells a module about the instance a context is for (`context.instance`, 2.133.0): its key,
 * the space by ids (`[]` for the root), and the module. The project is `context.projectId`.
 */
export declare const instanceSchema: z.ZodEffects<z.ZodObject<{
    key: z.ZodString;
    space: z.ZodArray<z.ZodString, "many">;
    module: z.ZodString;
}, "strip", z.ZodTypeAny, {
    space: string[];
    key: string;
    module: string;
}, {
    space: string[];
    key: string;
    module: string;
}>, {
    space: string[];
    key: string;
    module: string;
}, {
    space: string[];
    key: string;
    module: string;
}>;
export type Instance = z.infer<typeof instanceSchema>;
/** The key of a module's instance in a space (`null` or `[]` is the root space). Pure. */
export declare function instanceKey(space: SpaceLike | null | undefined, module: string): string;
/** A key read back into its space and module, or `null` when it is not a key's spelling. Never throws. */
export declare function readInstanceKey(key: unknown): {
    space: string[];
    module: string;
} | null;
/**
 * Where a context stands, as a module keys its instance state: the host's `instance.key` when it sent
 * one, else the key made from `context.space` (a host before 2.133.0, which keeps one view per kehikko and
 * says so by sending no instance). The space, never the kehikko: a module that files by this keeps the
 * space's state through a kehikko swap on every host. Picked children do not make another instance; the
 * space they were picked in does. Pure.
 */
export declare function instanceKeyOf(context: {
    instance?: {
        key: string;
    } | null;
    space?: {
        path: readonly {
            id: string;
        }[];
    } | null;
} | null | undefined, module: string): string;
/**
 * The space a conversation place stands for, by ids: its `space` when it says one, else the place's epic
 * and its one part (one picked part is standing in that part; several are picked within the epic), else
 * the root (`[]`). Never the kehikko: since 2.133.0 a place's `kehikko` is not part of where it is filed.
 */
export declare function placeSpaceIds(place: {
    epic?: string | null;
    parts?: readonly string[];
    space?: readonly string[];
} | null | undefined): string[];
/** The instance key a conversation place is filed under, for one module. Pure. */
export declare function placeInstanceKey(place: Parameters<typeof placeSpaceIds>[0], module: string): string;
/** Whether two places are the same SPACE (2.133.0): what a conversation is filed under, the kehikko aside. */
export declare function sameSpacePlace(a: Parameters<typeof placeSpaceIds>[0], b: Parameters<typeof placeSpaceIds>[0]): boolean;
