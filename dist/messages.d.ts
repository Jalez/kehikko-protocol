import { z } from './zod.js';
/**
 * Module → host. What a module currently offers to be narrowed by. The whole offer, every time: it
 * replaces, never merges, and an empty `groups` takes the control away. Sent whenever the answer
 * changes, including its words. Two groups cannot share an id.
 */
export declare const filtersSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.filters">;
    groups: z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodEffects<z.ZodObject<{
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        kind: z.ZodOptional<z.ZodEnum<["choice", "text", "toggles"]>>;
        options: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodEffects<z.ZodString, string, string>;
            label: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            id: string;
            label: string;
        }, {
            id: string;
            label: string;
        }>, "many">>;
        fallback: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    }, "strip", z.ZodTypeAny, {
        options: {
            id: string;
            label: string;
        }[];
        id: string;
        label: string;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }, {
        id: string;
        label: string;
        options?: {
            id: string;
            label: string;
        }[] | undefined;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }>, {
        options: {
            id: string;
            label: string;
        }[];
        id: string;
        label: string;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }, {
        id: string;
        label: string;
        options?: {
            id: string;
            label: string;
        }[] | undefined;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }>, {
        options: {
            id: string;
            label: string;
        }[];
        id: string;
        label: string;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }, {
        id: string;
        label: string;
        options?: {
            id: string;
            label: string;
        }[] | undefined;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }>, "many">, {
        options: {
            id: string;
            label: string;
        }[];
        id: string;
        label: string;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }[], {
        id: string;
        label: string;
        options?: {
            id: string;
            label: string;
        }[] | undefined;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }[]>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.filters";
    groups: {
        options: {
            id: string;
            label: string;
        }[];
        id: string;
        label: string;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }[];
}, {
    type: "kehikot.filters";
    groups: {
        id: string;
        label: string;
        options?: {
            id: string;
            label: string;
        }[] | undefined;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }[];
}>;
export type Filters = z.infer<typeof filtersSchema>;
/**
 * Module → host. What a module offers to clear, in its own words. The whole offer, every time; any
 * count rides in the label. Re-announced whenever what it shows changes, including immediately
 * after it has been asked to clear.
 */
export declare const clearableSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.clearable">;
    /** The words on the control, or `null` to take the control away. */
    label: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.clearable";
    label: string | null;
}, {
    type: "kehikot.clearable";
    label?: string | null | undefined;
}>;
export type Clearable = z.infer<typeof clearableSchema>;
/**
 * Host → module. The press, relayed: "clear what you are showing". Empty apart from `type` and
 * `protocol`: no list of what to delete, no filter choice, no correlation id, and no answer.
 */
export declare const clearSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.clear">;
    protocol: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.clear";
    protocol: number;
}, {
    type: "kehikot.clear";
    protocol: number;
}>;
export type Clear = z.infer<typeof clearSchema>;
/**
 * Module → host. What a module says about being refreshed. The whole state, every time, re-announced
 * whenever any of the three changes. `at` is an ISO 8601 instant with an offset, or null for "I
 * cannot say" (the host then draws no time). `busy` keeps the control and says a read is in flight.
 */
export declare const refreshableSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.refreshable">;
    /** Whether there is anything to read again right now. `false` withdraws the control. */
    can: z.ZodDefault<z.ZodBoolean>;
    /** When this module's material was last read, as the MODULE knows it. */
    at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    /** Whether a read is in flight this second. */
    busy: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.refreshable";
    at: string | null;
    busy: boolean;
    can: boolean;
}, {
    type: "kehikot.refreshable";
    at?: string | null | undefined;
    busy?: boolean | undefined;
    can?: boolean | undefined;
}>;
export type Refreshable = z.infer<typeof refreshableSchema>;
/**
 * Host → module. The press, relayed: "read your material again". Carries no reason, no interval and
 * no correlation id; what comes back is a new `kehikot.refreshable` (`busy`, then a new `at`).
 */
export declare const refreshSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.refresh">;
    protocol: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.refresh";
    protocol: number;
}, {
    type: "kehikot.refresh";
    protocol: number;
}>;
export type Refresh = z.infer<typeof refreshSchema>;
/**
 * Module → host. Every header item this module has, whole, every time: it replaces, never merges,
 * and an empty `items` takes the module's menus away. Sent again whenever anything in it changes —
 * a switch moved, a run went busy — including right after a press. See `header.ts`.
 */
export declare const headerSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.header">;
    items: z.ZodEffects<z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodDiscriminatedUnion<"kind", [z.ZodObject<{
        options: z.ZodArray<z.ZodEffects<z.ZodObject<{
            id: z.ZodEffects<z.ZodString, string, string>;
            label: z.ZodString;
            token: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            edit: z.ZodOptional<z.ZodObject<{
                text: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                text: string;
            }, {
                text: string;
            }>>;
            remove: z.ZodOptional<z.ZodObject<{
                confirm: z.ZodEffects<z.ZodString, string, string>;
            }, "strip", z.ZodTypeAny, {
                confirm: string;
            }, {
                confirm: string;
            }>>;
            group: z.ZodOptional<z.ZodString>;
            detail: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }>, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }>, "many">;
        value: z.ZodEffects<z.ZodString, string, string>;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
        shortcut: z.ZodOptional<z.ZodString>;
        group: z.ZodOptional<z.ZodString>;
        agents: z.ZodDefault<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"switch">;
    }, "strip", z.ZodTypeAny, {
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    }, {
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    }>, z.ZodObject<{
        checked: z.ZodBoolean;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
        shortcut: z.ZodOptional<z.ZodString>;
        group: z.ZodOptional<z.ZodString>;
        agents: z.ZodDefault<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"toggle">;
    }, "strip", z.ZodTypeAny, {
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    }, {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    }>, z.ZodObject<{
        options: z.ZodArray<z.ZodEffects<z.ZodObject<{
            id: z.ZodEffects<z.ZodString, string, string>;
            label: z.ZodString;
            token: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            edit: z.ZodOptional<z.ZodObject<{
                text: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                text: string;
            }, {
                text: string;
            }>>;
            remove: z.ZodOptional<z.ZodObject<{
                confirm: z.ZodEffects<z.ZodString, string, string>;
            }, "strip", z.ZodTypeAny, {
                confirm: string;
            }, {
                confirm: string;
            }>>;
            group: z.ZodOptional<z.ZodString>;
            detail: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }>, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }>, "many">;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
        shortcut: z.ZodOptional<z.ZodString>;
        group: z.ZodOptional<z.ZodString>;
        agents: z.ZodDefault<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"go">;
    }, "strip", z.ZodTypeAny, {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    }, {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    }>, z.ZodObject<{
        state: z.ZodDefault<z.ZodEnum<["idle", "busy", "failed"]>>;
        result: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        disabled: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        confirm: z.ZodDefault<z.ZodBoolean>;
        surface: z.ZodOptional<z.ZodEnum<["fullscreen"]>>;
        pinned: z.ZodOptional<z.ZodBoolean>;
        signal: z.ZodOptional<z.ZodObject<{
            words: z.ZodString;
            short: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            words: string;
            short: string;
        }, {
            words: string;
            short: string;
        }>>;
        copy: z.ZodOptional<z.ZodObject<{
            plain: z.ZodString;
            html: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            plain: string;
            html?: string | undefined;
        }, {
            plain: string;
            html?: string | undefined;
        }>>;
        open: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
        shortcut: z.ZodOptional<z.ZodString>;
        group: z.ZodOptional<z.ZodString>;
        agents: z.ZodDefault<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"run">;
    }, "strip", z.ZodTypeAny, {
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        surface?: "fullscreen" | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    }, {
        id: string;
        kind: "run";
        label: string;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        result?: string | null | undefined;
        surface?: "fullscreen" | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    }>]>, {
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        surface?: "fullscreen" | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    }, {
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        id: string;
        kind: "run";
        label: string;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        result?: string | null | undefined;
        surface?: "fullscreen" | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    }>, "many">, ({
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        surface?: "fullscreen" | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    })[], ({
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        id: string;
        kind: "run";
        label: string;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        result?: string | null | undefined;
        surface?: "fullscreen" | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    })[]>, ({
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        surface?: "fullscreen" | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    })[], ({
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        id: string;
        kind: "run";
        label: string;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        result?: string | null | undefined;
        surface?: "fullscreen" | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    })[]>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.header";
    items: ({
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        surface?: "fullscreen" | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    })[];
}, {
    type: "kehikot.header";
    items: ({
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        id: string;
        kind: "run";
        label: string;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        result?: string | null | undefined;
        surface?: "fullscreen" | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    })[];
}>;
export type Header = z.infer<typeof headerSchema>;
/**
 * Module → host (2.38.0). Every footer item this module has, whole, every time, like the header: it
 * replaces, never merges, and an empty `items` takes the footer away. A host draws it as one row at
 * the bottom of the container. See `footer.ts` and docs/footer.md.
 */
export declare const footerSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.footer">;
    items: z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodDiscriminatedUnion<"kind", [z.ZodObject<{
        align: z.ZodDefault<z.ZodEnum<["start", "center", "end"]>>;
        optional: z.ZodDefault<z.ZodBoolean>;
        tooltip: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"text">;
        id: z.ZodEffects<z.ZodString, string, string>;
        text: z.ZodString;
        level: z.ZodDefault<z.ZodEnum<["normal", "warn", "critical"]>>;
    }, "strip", z.ZodTypeAny, {
        optional: boolean;
        id: string;
        kind: "text";
        text: string;
        level: "normal" | "warn" | "critical";
        align: "start" | "end" | "center";
        tooltip?: string | undefined;
    }, {
        id: string;
        kind: "text";
        text: string;
        optional?: boolean | undefined;
        level?: "normal" | "warn" | "critical" | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
    }>, z.ZodObject<{
        align: z.ZodDefault<z.ZodEnum<["start", "center", "end"]>>;
        optional: z.ZodDefault<z.ZodBoolean>;
        tooltip: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"meter">;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        value: z.ZodNumber;
        level: z.ZodDefault<z.ZodEnum<["normal", "warn", "critical"]>>;
        text: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        optional: boolean;
        value: number;
        id: string;
        kind: "meter";
        label: string;
        level: "normal" | "warn" | "critical";
        align: "start" | "end" | "center";
        text?: string | undefined;
        tooltip?: string | undefined;
    }, {
        value: number;
        id: string;
        kind: "meter";
        label: string;
        optional?: boolean | undefined;
        text?: string | undefined;
        level?: "normal" | "warn" | "critical" | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
    }>, z.ZodObject<{
        options: z.ZodArray<z.ZodEffects<z.ZodObject<{
            id: z.ZodEffects<z.ZodString, string, string>;
            label: z.ZodString;
            token: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            edit: z.ZodOptional<z.ZodObject<{
                text: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                text: string;
            }, {
                text: string;
            }>>;
            remove: z.ZodOptional<z.ZodObject<{
                confirm: z.ZodEffects<z.ZodString, string, string>;
            }, "strip", z.ZodTypeAny, {
                confirm: string;
            }, {
                confirm: string;
            }>>;
            group: z.ZodOptional<z.ZodString>;
            detail: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }>, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }>, "many">;
        value: z.ZodEffects<z.ZodString, string, string>;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
        shortcut: z.ZodOptional<z.ZodString>;
        group: z.ZodOptional<z.ZodString>;
        agents: z.ZodDefault<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"switch">;
    } & {
        align: z.ZodDefault<z.ZodEnum<["start", "center", "end"]>>;
        optional: z.ZodDefault<z.ZodBoolean>;
        tooltip: z.ZodOptional<z.ZodString>;
    } & {
        actsOn: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    } & {
        menu: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        optional: boolean;
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    }, {
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    }>, z.ZodObject<{
        checked: z.ZodBoolean;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
        shortcut: z.ZodOptional<z.ZodString>;
        group: z.ZodOptional<z.ZodString>;
        agents: z.ZodDefault<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"toggle">;
    } & {
        align: z.ZodDefault<z.ZodEnum<["start", "center", "end"]>>;
        optional: z.ZodDefault<z.ZodBoolean>;
        tooltip: z.ZodOptional<z.ZodString>;
    } & {
        actsOn: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    } & {
        menu: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        optional: boolean;
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    }, {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    }>, z.ZodObject<{
        options: z.ZodArray<z.ZodEffects<z.ZodObject<{
            id: z.ZodEffects<z.ZodString, string, string>;
            label: z.ZodString;
            token: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            edit: z.ZodOptional<z.ZodObject<{
                text: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                text: string;
            }, {
                text: string;
            }>>;
            remove: z.ZodOptional<z.ZodObject<{
                confirm: z.ZodEffects<z.ZodString, string, string>;
            }, "strip", z.ZodTypeAny, {
                confirm: string;
            }, {
                confirm: string;
            }>>;
            group: z.ZodOptional<z.ZodString>;
            detail: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }>, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }>, "many">;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
        shortcut: z.ZodOptional<z.ZodString>;
        group: z.ZodOptional<z.ZodString>;
        agents: z.ZodDefault<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"go">;
    } & {
        align: z.ZodDefault<z.ZodEnum<["start", "center", "end"]>>;
        optional: z.ZodDefault<z.ZodBoolean>;
        tooltip: z.ZodOptional<z.ZodString>;
    } & {
        actsOn: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    } & {
        menu: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        optional: boolean;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    }, {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    }>, z.ZodObject<Omit<{
        state: z.ZodDefault<z.ZodEnum<["idle", "busy", "failed"]>>;
        result: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        disabled: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        confirm: z.ZodDefault<z.ZodBoolean>;
        surface: z.ZodOptional<z.ZodEnum<["fullscreen"]>>;
        pinned: z.ZodOptional<z.ZodBoolean>;
        signal: z.ZodOptional<z.ZodObject<{
            words: z.ZodString;
            short: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            words: string;
            short: string;
        }, {
            words: string;
            short: string;
        }>>;
        copy: z.ZodOptional<z.ZodObject<{
            plain: z.ZodString;
            html: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            plain: string;
            html?: string | undefined;
        }, {
            plain: string;
            html?: string | undefined;
        }>>;
        open: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
        shortcut: z.ZodOptional<z.ZodString>;
        group: z.ZodOptional<z.ZodString>;
        agents: z.ZodDefault<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"run">;
    }, "pinned" | "surface" | "signal"> & {
        align: z.ZodDefault<z.ZodEnum<["start", "center", "end"]>>;
        optional: z.ZodDefault<z.ZodBoolean>;
        tooltip: z.ZodOptional<z.ZodString>;
    } & {
        actsOn: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    } & {
        menu: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        optional: boolean;
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    }, {
        id: string;
        kind: "run";
        label: string;
        optional?: boolean | undefined;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        result?: string | null | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    }>, z.ZodObject<{
        align: z.ZodDefault<z.ZodEnum<["start", "center", "end"]>>;
        optional: z.ZodDefault<z.ZodBoolean>;
        tooltip: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"input">;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        value: z.ZodDefault<z.ZodString>;
        placeholder: z.ZodOptional<z.ZodString>;
        grow: z.ZodDefault<z.ZodBoolean>;
        agents: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        optional: boolean;
        value: string;
        id: string;
        kind: "input";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        grow: boolean;
        tooltip?: string | undefined;
        placeholder?: string | undefined;
    }, {
        id: string;
        kind: "input";
        label: string;
        optional?: boolean | undefined;
        value?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        placeholder?: string | undefined;
        grow?: boolean | undefined;
    }>]>, {
        optional: boolean;
        id: string;
        kind: "text";
        text: string;
        level: "normal" | "warn" | "critical";
        align: "start" | "end" | "center";
        tooltip?: string | undefined;
    } | {
        optional: boolean;
        value: number;
        id: string;
        kind: "meter";
        label: string;
        level: "normal" | "warn" | "critical";
        align: "start" | "end" | "center";
        text?: string | undefined;
        tooltip?: string | undefined;
    } | {
        optional: boolean;
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        value: string;
        id: string;
        kind: "input";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        grow: boolean;
        tooltip?: string | undefined;
        placeholder?: string | undefined;
    }, {
        id: string;
        kind: "text";
        text: string;
        optional?: boolean | undefined;
        level?: "normal" | "warn" | "critical" | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
    } | {
        value: number;
        id: string;
        kind: "meter";
        label: string;
        optional?: boolean | undefined;
        text?: string | undefined;
        level?: "normal" | "warn" | "critical" | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
    } | {
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "run";
        label: string;
        optional?: boolean | undefined;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        result?: string | null | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "input";
        label: string;
        optional?: boolean | undefined;
        value?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        placeholder?: string | undefined;
        grow?: boolean | undefined;
    }>, "many">, ({
        optional: boolean;
        id: string;
        kind: "text";
        text: string;
        level: "normal" | "warn" | "critical";
        align: "start" | "end" | "center";
        tooltip?: string | undefined;
    } | {
        optional: boolean;
        value: number;
        id: string;
        kind: "meter";
        label: string;
        level: "normal" | "warn" | "critical";
        align: "start" | "end" | "center";
        text?: string | undefined;
        tooltip?: string | undefined;
    } | {
        optional: boolean;
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        value: string;
        id: string;
        kind: "input";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        grow: boolean;
        tooltip?: string | undefined;
        placeholder?: string | undefined;
    })[], ({
        id: string;
        kind: "text";
        text: string;
        optional?: boolean | undefined;
        level?: "normal" | "warn" | "critical" | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
    } | {
        value: number;
        id: string;
        kind: "meter";
        label: string;
        optional?: boolean | undefined;
        text?: string | undefined;
        level?: "normal" | "warn" | "critical" | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
    } | {
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "run";
        label: string;
        optional?: boolean | undefined;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        result?: string | null | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "input";
        label: string;
        optional?: boolean | undefined;
        value?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        placeholder?: string | undefined;
        grow?: boolean | undefined;
    })[]>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.footer";
    items: ({
        optional: boolean;
        id: string;
        kind: "text";
        text: string;
        level: "normal" | "warn" | "critical";
        align: "start" | "end" | "center";
        tooltip?: string | undefined;
    } | {
        optional: boolean;
        value: number;
        id: string;
        kind: "meter";
        label: string;
        level: "normal" | "warn" | "critical";
        align: "start" | "end" | "center";
        text?: string | undefined;
        tooltip?: string | undefined;
    } | {
        optional: boolean;
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        value: string;
        id: string;
        kind: "input";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        grow: boolean;
        tooltip?: string | undefined;
        placeholder?: string | undefined;
    })[];
}, {
    type: "kehikot.footer";
    items: ({
        id: string;
        kind: "text";
        text: string;
        optional?: boolean | undefined;
        level?: "normal" | "warn" | "critical" | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
    } | {
        value: number;
        id: string;
        kind: "meter";
        label: string;
        optional?: boolean | undefined;
        text?: string | undefined;
        level?: "normal" | "warn" | "critical" | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
    } | {
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "run";
        label: string;
        optional?: boolean | undefined;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        result?: string | null | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "input";
        label: string;
        optional?: boolean | undefined;
        value?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        placeholder?: string | undefined;
        grow?: boolean | undefined;
    })[];
}>;
export type Footer = z.infer<typeof footerSchema>;
/** Where a pressed item was declared (2.38.0): the header, or the footer. */
export declare const PRESS_PLACES: readonly ["header", "footer"];
export type PressPlace = (typeof PRESS_PLACES)[number];
/**
 * Host → module. One item was pressed. `value` is the option chosen for a switch or a go item, the
 * state wanted for a toggle (so a press delivered twice does not flip twice), and absent for a run.
 * `id` pairs it with its `pressed`. A host sends this only for an item in the module's last header,
 * after any arm of its own, and must time out: no `pressed` means the press was not taken.
 */
export declare const pressSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.press">;
    protocol: z.ZodNumber;
    id: z.ZodString;
    item: z.ZodString;
    value: z.ZodOptional<z.ZodUnion<[z.ZodEffects<z.ZodString, string, string>, z.ZodBoolean]>>;
    /**
     * 2.38.0. `footer` for an item of the module's footer; absent (or `header`) for one of its header,
     * as before. A module built before 2.38.0 strips it and judges the press against its header, where
     * a footer item is not, and answers "not taken": a host sends footer presses only to a module that
     * declared a footer, which an older one cannot have.
     */
    place: z.ZodOptional<z.ZodEnum<["header", "footer"]>>;
    /**
     * 2.40.0. What the host carried out itself, in the person's click, before sending this press: the
     * run's `copy` or its `open`. Absent when it did neither — a host before 2.40.0, a host that
     * could not (the clipboard refused), or a run that asks for neither.
     */
    carried: z.ZodOptional<z.ZodEnum<["copy", "open"]>>;
    /**
     * 2.46.0. The text submitted in a footer field (`kind: 'input'`): what the person typed when they
     * pressed Enter, whole, possibly empty. Only for a field; absent for every other press. A module
     * built before 2.46.0 strips it, and could not have declared a field.
     */
    text: z.ZodOptional<z.ZodString>;
    /**
     * 2.171.0. A one-time pass the host minted because the person pressed this run with their own click (never on an
     * agent's `press_item`): proof of their press for a third party, which asks the host at `PRESS_PASS_PATH`. See
     * `press-pass.ts`. Absent from an older host and on every press that is not the person's own run.
     */
    pass: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.press";
    id: string;
    item: string;
    protocol: number;
    value?: string | boolean | undefined;
    text?: string | undefined;
    place?: "header" | "footer" | undefined;
    pass?: string | undefined;
    carried?: "open" | "copy" | undefined;
}, {
    type: "kehikot.press";
    id: string;
    item: string;
    protocol: number;
    value?: string | boolean | undefined;
    text?: string | undefined;
    place?: "header" | "footer" | undefined;
    pass?: string | undefined;
    carried?: "open" | "copy" | undefined;
}>;
export declare const optionPressSchema: z.ZodIntersection<z.ZodObject<{
    type: z.ZodLiteral<"kehikot.optionPress">;
    protocol: z.ZodNumber;
    id: z.ZodString;
    item: z.ZodEffects<z.ZodString, string, string>;
    pass: z.ZodString;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.optionPress";
    id: string;
    item: string;
    pass: string;
    protocol: number;
}, {
    type: "kehikot.optionPress";
    id: string;
    item: string;
    pass: string;
    protocol: number;
}>, z.ZodEffects<z.ZodObject<{
    value: z.ZodEffects<z.ZodString, string, string>;
    token: z.ZodEffects<z.ZodString, string, string>;
    optionAction: z.ZodEnum<["edit", "delete"]>;
    text: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    value: string;
    token: string;
    optionAction: "edit" | "delete";
    text?: string | undefined;
}, {
    value: string;
    token: string;
    optionAction: "edit" | "delete";
    text?: string | undefined;
}>, {
    value: string;
    token: string;
    optionAction: "edit" | "delete";
    text?: string | undefined;
}, {
    value: string;
    token: string;
    optionAction: "edit" | "delete";
    text?: string | undefined;
}>>;
export type Press = z.infer<typeof pressSchema>;
/**
 * Module → host. What became of one press: taken, or not and why. "Taken" is not "finished": a run
 * that takes a minute answers at once and says how it is going by declaring its header again.
 */
export declare const pressedSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.pressed">;
    id: z.ZodString;
    ok: z.ZodBoolean;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.pressed";
    id: string;
    why: string;
    ok: boolean;
}, {
    type: "kehikot.pressed";
    id: string;
    ok: boolean;
    why?: string | undefined;
}>;
export type Pressed = z.infer<typeof pressedSchema>;
/**
 * Host → module. Hello: the whole of what a module is given without asking, sent on every frame
 * load. `protocol` is what the two sides settled on when the manifest was read. `session` names
 * this conversation; it is not a credential and must never become one.
 */
export declare const helloSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.hello">;
    protocol: z.ZodNumber;
    session: z.ZodString;
    context: z.ZodObject<{
        epic: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        scope: z.ZodCatch<z.ZodOptional<z.ZodEnum<["machine", "project", "epic", "part", "kehikko"]>>>;
        project: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        projectPath: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        projectId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        theme: z.ZodDefault<z.ZodEnum<["light", "dark"]>>;
        appearance: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            background: z.ZodCatch<z.ZodEnum<["card", "none"]>>;
        }, "strip", z.ZodTypeAny, {
            background: "none" | "card";
        }, {
            background?: unknown;
        }>>>;
        selection: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        passage: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodEffects<z.ZodObject<{
            path: z.ZodString;
            page: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            quoted: z.ZodDefault<z.ZodString>;
            section: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                title: z.ZodString;
                from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            }, "strip", z.ZodTypeAny, {
                title: string;
                to: number | null;
                from: number | null;
            }, {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            }>, {
                title: string;
                to: number | null;
                from: number | null;
            }, {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            }>, {
                title: string;
                to: number | null;
                from: number | null;
            }, {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            }>>>;
        }, "strip", z.ZodTypeAny, {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        }, {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        }>, {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        }, {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        }>, {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        }, {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        }>>>;
        location: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodObject<{
            intent: z.ZodCatch<z.ZodEnum<["show", "comment"]>>;
            by: z.ZodOptional<z.ZodString>;
            at: z.ZodOptional<z.ZodString>;
            change: z.ZodString;
            path: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
            line: z.ZodNumber;
            endLine: z.ZodOptional<z.ZodNumber>;
            side: z.ZodEnum<["new", "old"]>;
            commit: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            path: string;
            intent: "show" | "comment";
            change: string;
            line: number;
            side: "new" | "old";
            at?: string | undefined;
            by?: string | undefined;
            commit?: string | undefined;
            endLine?: number | undefined;
        }, {
            path: string;
            change: string;
            line: number;
            side: "new" | "old";
            at?: string | undefined;
            by?: string | undefined;
            intent?: unknown;
            commit?: string | undefined;
            endLine?: number | undefined;
        }>, {
            path: string;
            intent: "show" | "comment";
            change: string;
            line: number;
            side: "new" | "old";
            at?: string | undefined;
            by?: string | undefined;
            commit?: string | undefined;
            endLine?: number | undefined;
        }, {
            path: string;
            change: string;
            line: number;
            side: "new" | "old";
            at?: string | undefined;
            by?: string | undefined;
            intent?: unknown;
            commit?: string | undefined;
            endLine?: number | undefined;
        }>>>;
        address: z.ZodDefault<z.ZodNullable<z.ZodObject<{
            url: z.ZodEffects<z.ZodString, string, string>;
            title: z.ZodOptional<z.ZodString>;
            intent: z.ZodCatch<z.ZodEnum<["show"]>>;
            slot: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            by: z.ZodOptional<z.ZodString>;
            agent: z.ZodOptional<z.ZodLiteral<true>>;
            at: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            url: string;
            intent: "show";
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            slot?: string | undefined;
            agent?: true | undefined;
        }, {
            url: string;
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            intent?: unknown;
            slot?: unknown;
            agent?: true | undefined;
        }>>>;
        addresses: z.ZodDefault<z.ZodCatch<z.ZodArray<z.ZodObject<{
            url: z.ZodEffects<z.ZodString, string, string>;
            title: z.ZodOptional<z.ZodString>;
            intent: z.ZodCatch<z.ZodEnum<["show"]>>;
            slot: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            by: z.ZodOptional<z.ZodString>;
            agent: z.ZodOptional<z.ZodLiteral<true>>;
            at: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            url: string;
            intent: "show";
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            slot?: string | undefined;
            agent?: true | undefined;
        }, {
            url: string;
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            intent?: unknown;
            slot?: unknown;
            agent?: true | undefined;
        }>, "many">>>;
        show: z.ZodDefault<z.ZodNullable<z.ZodObject<{
            subject: z.ZodString;
            id: z.ZodString;
        } & {
            by: z.ZodOptional<z.ZodString>;
            at: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            subject: string;
            at?: string | undefined;
            by?: string | undefined;
        }, {
            id: string;
            subject: string;
            at?: string | undefined;
            by?: string | undefined;
        }>>>;
        pinned: z.ZodDefault<z.ZodBoolean>;
        prompt: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        kehikko: z.ZodDefault<z.ZodNullable<z.ZodObject<{
            id: z.ZodNumber;
            name: z.ZodString;
            key: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            id: number;
            key?: string | undefined;
        }, {
            name: string;
            id: number;
            key?: string | undefined;
        }>>>;
        instance: z.ZodCatch<z.ZodOptional<z.ZodEffects<z.ZodObject<{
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
        }>>>;
        filters: z.ZodDefault<z.ZodEffects<z.ZodRecord<z.ZodEffects<z.ZodString, string, string>, z.ZodUnion<[z.ZodString, z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">, string[], string[]>]>>, Record<string, string | string[]>, Record<string, string | string[]>>>;
        kept: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        containers: z.ZodDefault<z.ZodArray<z.ZodObject<{
            module: z.ZodString;
            selected: z.ZodDefault<z.ZodBoolean>;
            folded: z.ZodOptional<z.ZodBoolean>;
            showing: z.ZodDefault<z.ZodObject<{
                refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
                documents: z.ZodDefault<z.ZodArray<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                    path: z.ZodString;
                    page: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                    from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                    to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                    quoted: z.ZodDefault<z.ZodString>;
                    section: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                        title: z.ZodString;
                        from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                        to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                    }, "strip", z.ZodTypeAny, {
                        title: string;
                        to: number | null;
                        from: number | null;
                    }, {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    }>, {
                        title: string;
                        to: number | null;
                        from: number | null;
                    }, {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    }>, {
                        title: string;
                        to: number | null;
                        from: number | null;
                    }, {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    }>>>;
                }, "strip", z.ZodTypeAny, {
                    path: string;
                    to: number | null;
                    from: number | null;
                    page: number | null;
                    quoted: string;
                    section: {
                        title: string;
                        to: number | null;
                        from: number | null;
                    } | null;
                }, {
                    path: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                    page?: number | null | undefined;
                    quoted?: string | undefined;
                    section?: {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    } | null | undefined;
                }>, {
                    path: string;
                    to: number | null;
                    from: number | null;
                    page: number | null;
                    quoted: string;
                    section: {
                        title: string;
                        to: number | null;
                        from: number | null;
                    } | null;
                }, {
                    path: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                    page?: number | null | undefined;
                    quoted?: string | undefined;
                    section?: {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    } | null | undefined;
                }>, {
                    path: string;
                    to: number | null;
                    from: number | null;
                    page: number | null;
                    quoted: string;
                    section: {
                        title: string;
                        to: number | null;
                        from: number | null;
                    } | null;
                }, {
                    path: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                    page?: number | null | undefined;
                    quoted?: string | undefined;
                    section?: {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    } | null | undefined;
                }>, "many">>;
            }, "strip", z.ZodTypeAny, {
                refs: string[];
                documents: {
                    path: string;
                    to: number | null;
                    from: number | null;
                    page: number | null;
                    quoted: string;
                    section: {
                        title: string;
                        to: number | null;
                        from: number | null;
                    } | null;
                }[];
            }, {
                refs?: string[] | undefined;
                documents?: {
                    path: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                    page?: number | null | undefined;
                    quoted?: string | undefined;
                    section?: {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    } | null | undefined;
                }[] | undefined;
            }>>;
        }, "strip", z.ZodTypeAny, {
            module: string;
            selected: boolean;
            showing: {
                refs: string[];
                documents: {
                    path: string;
                    to: number | null;
                    from: number | null;
                    page: number | null;
                    quoted: string;
                    section: {
                        title: string;
                        to: number | null;
                        from: number | null;
                    } | null;
                }[];
            };
            folded?: boolean | undefined;
        }, {
            module: string;
            selected?: boolean | undefined;
            folded?: boolean | undefined;
            showing?: {
                refs?: string[] | undefined;
                documents?: {
                    path: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                    page?: number | null | undefined;
                    quoted?: string | undefined;
                    section?: {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    } | null | undefined;
                }[] | undefined;
            } | undefined;
        }>, "many">>;
        dispositions: z.ZodDefault<z.ZodArray<z.ZodObject<{
            ref: z.ZodString;
            value: z.ZodEnum<["done", "wont-do", "duplicate", "superseded"]>;
            target: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            note: z.ZodDefault<z.ZodString>;
            by: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            value: "done" | "wont-do" | "duplicate" | "superseded";
            at: string | null;
            by: string | null;
            ref: string;
            note: string;
            target: string | null;
        }, {
            value: "done" | "wont-do" | "duplicate" | "superseded";
            ref: string;
            at?: string | null | undefined;
            by?: string | null | undefined;
            note?: string | undefined;
            target?: string | null | undefined;
        }>, "many">>;
        tracker: z.ZodDefault<z.ZodObject<{
            at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            refreshing: z.ZodDefault<z.ZodBoolean>;
            changedAt: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
        }, "strip", z.ZodTypeAny, {
            at: string | null;
            refreshing: boolean;
            changedAt?: string | null | undefined;
        }, {
            at?: string | null | undefined;
            refreshing?: boolean | undefined;
            changedAt?: unknown;
        }>>;
        content: z.ZodDefault<z.ZodArray<z.ZodObject<{
            source: z.ZodString;
            epic: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            at: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            at: string;
            epic: string | null;
            source: string;
        }, {
            at: string;
            source: string;
            epic?: string | null | undefined;
        }>, "many">>;
        parts: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            heading: z.ZodDefault<z.ZodString>;
            refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
            picked: z.ZodDefault<z.ZodBoolean>;
            files: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
            documents: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            picked: boolean;
            heading: string;
            refs: string[];
            files?: string[] | undefined;
            documents?: string[] | undefined;
        }, {
            id: string;
            picked?: boolean | undefined;
            heading?: string | undefined;
            refs?: string[] | undefined;
            files?: string[] | undefined;
            documents?: string[] | undefined;
        }>, "many">>;
        space: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodObject<{
            id: z.ZodString;
            path: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodCatch<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                name: string;
                id: string;
            }, {
                id: string;
                name?: unknown;
            }>, "many">;
            picked: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
            branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            path: {
                name: string;
                id: string;
            }[];
            id: string;
            picked: string[];
            branch?: string | undefined;
        }, {
            path: {
                id: string;
                name?: unknown;
            }[];
            id: string;
            picked?: string[] | undefined;
            branch?: unknown;
        }>, {
            path: {
                name: string;
                id: string;
            }[];
            id: string;
            picked: string[];
            branch?: string | undefined;
        }, {
            path: {
                id: string;
                name?: unknown;
            }[];
            id: string;
            picked?: string[] | undefined;
            branch?: unknown;
        }>>>;
        storage: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodEnum<["tree"]>>>>;
        agent: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodObject<{
            name: z.ZodString;
            skillPrefix: z.ZodCatch<z.ZodOptional<z.ZodEnum<["/", "$"]>>>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            skillPrefix?: "/" | "$" | undefined;
        }, {
            name: string;
            skillPrefix?: unknown;
        }>>>>;
        agentRole: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodEnum<["primary", "secondary", "tertiary"]>>>>;
    }, "strip", z.ZodTypeAny, {
        space: {
            path: {
                name: string;
                id: string;
            }[];
            id: string;
            picked: string[];
            branch?: string | undefined;
        } | null;
        epic: string | null;
        parts: {
            id: string;
            picked: boolean;
            heading: string;
            refs: string[];
            files?: string[] | undefined;
            documents?: string[] | undefined;
        }[];
        kehikko: {
            name: string;
            id: number;
            key?: string | undefined;
        } | null;
        projectId: string | null;
        projectPath: string | null;
        project: string | null;
        show: {
            id: string;
            subject: string;
            at?: string | undefined;
            by?: string | undefined;
        } | null;
        address: {
            url: string;
            intent: "show";
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            slot?: string | undefined;
            agent?: true | undefined;
        } | null;
        tracker: {
            at: string | null;
            refreshing: boolean;
            changedAt?: string | null | undefined;
        };
        theme: "light" | "dark";
        selection: string[];
        passage: {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        } | null;
        location: {
            path: string;
            intent: "show" | "comment";
            change: string;
            line: number;
            side: "new" | "old";
            at?: string | undefined;
            by?: string | undefined;
            commit?: string | undefined;
            endLine?: number | undefined;
        } | null;
        addresses: {
            url: string;
            intent: "show";
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            slot?: string | undefined;
            agent?: true | undefined;
        }[];
        pinned: boolean;
        prompt: string | null;
        filters: Record<string, string | string[]>;
        containers: {
            module: string;
            selected: boolean;
            showing: {
                refs: string[];
                documents: {
                    path: string;
                    to: number | null;
                    from: number | null;
                    page: number | null;
                    quoted: string;
                    section: {
                        title: string;
                        to: number | null;
                        from: number | null;
                    } | null;
                }[];
            };
            folded?: boolean | undefined;
        }[];
        dispositions: {
            value: "done" | "wont-do" | "duplicate" | "superseded";
            at: string | null;
            by: string | null;
            ref: string;
            note: string;
            target: string | null;
        }[];
        content: {
            at: string;
            epic: string | null;
            source: string;
        }[];
        agent?: {
            name: string;
            skillPrefix?: "/" | "$" | undefined;
        } | null | undefined;
        instance?: {
            space: string[];
            key: string;
            module: string;
        } | undefined;
        scope?: "epic" | "kehikko" | "part" | "project" | "machine" | undefined;
        appearance?: {
            background: "none" | "card";
        } | undefined;
        kept?: string | null | undefined;
        storage?: "tree" | null | undefined;
        agentRole?: "primary" | "secondary" | "tertiary" | null | undefined;
    }, {
        space?: {
            path: {
                id: string;
                name?: unknown;
            }[];
            id: string;
            picked?: string[] | undefined;
            branch?: unknown;
        } | null | undefined;
        epic?: string | null | undefined;
        parts?: {
            id: string;
            picked?: boolean | undefined;
            heading?: string | undefined;
            refs?: string[] | undefined;
            files?: string[] | undefined;
            documents?: string[] | undefined;
        }[] | undefined;
        kehikko?: {
            name: string;
            id: number;
            key?: string | undefined;
        } | null | undefined;
        projectId?: string | null | undefined;
        projectPath?: string | null | undefined;
        project?: string | null | undefined;
        show?: {
            id: string;
            subject: string;
            at?: string | undefined;
            by?: string | undefined;
        } | null | undefined;
        agent?: unknown;
        instance?: unknown;
        scope?: unknown;
        address?: {
            url: string;
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            intent?: unknown;
            slot?: unknown;
            agent?: true | undefined;
        } | null | undefined;
        tracker?: {
            at?: string | null | undefined;
            refreshing?: boolean | undefined;
            changedAt?: unknown;
        } | undefined;
        theme?: "light" | "dark" | undefined;
        appearance?: unknown;
        selection?: string[] | undefined;
        passage?: {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        } | null | undefined;
        location?: {
            path: string;
            change: string;
            line: number;
            side: "new" | "old";
            at?: string | undefined;
            by?: string | undefined;
            intent?: unknown;
            commit?: string | undefined;
            endLine?: number | undefined;
        } | null | undefined;
        addresses?: unknown;
        pinned?: boolean | undefined;
        prompt?: string | null | undefined;
        filters?: Record<string, string | string[]> | undefined;
        kept?: string | null | undefined;
        containers?: {
            module: string;
            selected?: boolean | undefined;
            folded?: boolean | undefined;
            showing?: {
                refs?: string[] | undefined;
                documents?: {
                    path: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                    page?: number | null | undefined;
                    quoted?: string | undefined;
                    section?: {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    } | null | undefined;
                }[] | undefined;
            } | undefined;
        }[] | undefined;
        dispositions?: {
            value: "done" | "wont-do" | "duplicate" | "superseded";
            ref: string;
            at?: string | null | undefined;
            by?: string | null | undefined;
            note?: string | undefined;
            target?: string | null | undefined;
        }[] | undefined;
        content?: {
            at: string;
            source: string;
            epic?: string | null | undefined;
        }[] | undefined;
        storage?: unknown;
        agentRole?: unknown;
    }>;
    /**
     * Whatever this module last asked the host to keep for it (`state.set`), verbatim and opaque. This
     * module's alone, which is why it is not in the context. `null` when the host keeps nothing for it.
     */
    state: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    /**
     * 1.4.0. The methods this host will answer for THIS module: spoken by the protocol, kept by the
     * host and granted by the manifest's `declares.uses`. Absent from a host before 1.4.0, which is
     * "unknown", not "none": ask and be refused, as before. An empty list is a host that answers
     * nothing for this module. Order carries no meaning; names are not checked against `METHODS`.
     *
     * FROZEN since 2.118.0: a host says here only the names in `ANSWERS_METHODS`, and the rest in
     * `answersMore` (`splitAnswers`). A module before 2.118.0 refuses the whole greeting over a 65th name.
     */
    answers: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    /**
     * 2.118.0. The methods newer than 2.117.0 this host answers for this module, beside `answers`. Never
     * costs the greeting (`answersMoreSchema`). Absent: none. Read both with `readAnswers`.
     */
    answersMore: z.ZodEffects<z.ZodUnknown, string[] | undefined, unknown>;
    /**
     * 1.4.0. Whether this host draws the module's declared header (`kehikot.header`) in its own menus.
     * Absent from a host before 1.4.0: unknown. `false` is a host that does not, so the module keeps
     * its own control. See docs/header.md.
     */
    header: z.ZodOptional<z.ZodBoolean>;
    /**
     * 2.38.0. Whether this host draws the module's declared footer (`kehikot.footer`) as a row at the
     * bottom of its container. Absent from a host before 2.38.0: it does not, so a module keeps
     * drawing its own footer. See docs/footer.md.
     */
    footer: z.ZodOptional<z.ZodBoolean>;
    /**
     * 2.40.0. The acts this host carries out itself for a run, in the person's click (`RUN_CARRIES`:
     * `copy`, `open`). Absent from a host before 2.40.0, which carries out none: a module then does the
     * act in its own page, where it has the person's click. Names a host does not know are kept.
     */
    carries: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    /**
     * 2.46.0. The footer item kinds this host draws (`FOOTER_KINDS`), when it draws a footer at all.
     * Absent from a host before 2.46.0, which draws the 2.38.0 kinds (`FOOTER_KINDS_2_38`) and refuses
     * a footer naming any other: declare a field (`input`) only when this names it. `footerDraws` is
     * the rule. Names a host does not know are kept.
     */
    footerKinds: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    /**
     * 2.49.0. Whether this host wants to hear the person's presses inside the page (`kehikot.pointer`).
     * Absent from a host before 2.49.0: it does not, and nothing is sent. `connect` sends them for a
     * page by itself when this is `true`; a hand-rolled page may.
     */
    pointer: z.ZodOptional<z.ZodBoolean>;
    /**
     * 2.69.0. Whether this host draws a find bar for this module (`kehikot.find`). Absent from a host
     * before 2.69.0: it does not, so a page leaves ⌘F alone (a browser's own find may answer it).
     * `connect` catches ⌘F and ⌘G inside the page, and searches it, only when this is `true`.
     */
    find: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.hello";
    session: string;
    state: string | null;
    protocol: number;
    context: {
        space: {
            path: {
                name: string;
                id: string;
            }[];
            id: string;
            picked: string[];
            branch?: string | undefined;
        } | null;
        epic: string | null;
        parts: {
            id: string;
            picked: boolean;
            heading: string;
            refs: string[];
            files?: string[] | undefined;
            documents?: string[] | undefined;
        }[];
        kehikko: {
            name: string;
            id: number;
            key?: string | undefined;
        } | null;
        projectId: string | null;
        projectPath: string | null;
        project: string | null;
        show: {
            id: string;
            subject: string;
            at?: string | undefined;
            by?: string | undefined;
        } | null;
        address: {
            url: string;
            intent: "show";
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            slot?: string | undefined;
            agent?: true | undefined;
        } | null;
        tracker: {
            at: string | null;
            refreshing: boolean;
            changedAt?: string | null | undefined;
        };
        theme: "light" | "dark";
        selection: string[];
        passage: {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        } | null;
        location: {
            path: string;
            intent: "show" | "comment";
            change: string;
            line: number;
            side: "new" | "old";
            at?: string | undefined;
            by?: string | undefined;
            commit?: string | undefined;
            endLine?: number | undefined;
        } | null;
        addresses: {
            url: string;
            intent: "show";
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            slot?: string | undefined;
            agent?: true | undefined;
        }[];
        pinned: boolean;
        prompt: string | null;
        filters: Record<string, string | string[]>;
        containers: {
            module: string;
            selected: boolean;
            showing: {
                refs: string[];
                documents: {
                    path: string;
                    to: number | null;
                    from: number | null;
                    page: number | null;
                    quoted: string;
                    section: {
                        title: string;
                        to: number | null;
                        from: number | null;
                    } | null;
                }[];
            };
            folded?: boolean | undefined;
        }[];
        dispositions: {
            value: "done" | "wont-do" | "duplicate" | "superseded";
            at: string | null;
            by: string | null;
            ref: string;
            note: string;
            target: string | null;
        }[];
        content: {
            at: string;
            epic: string | null;
            source: string;
        }[];
        agent?: {
            name: string;
            skillPrefix?: "/" | "$" | undefined;
        } | null | undefined;
        instance?: {
            space: string[];
            key: string;
            module: string;
        } | undefined;
        scope?: "epic" | "kehikko" | "part" | "project" | "machine" | undefined;
        appearance?: {
            background: "none" | "card";
        } | undefined;
        kept?: string | null | undefined;
        storage?: "tree" | null | undefined;
        agentRole?: "primary" | "secondary" | "tertiary" | null | undefined;
    };
    find?: boolean | undefined;
    answers?: string[] | undefined;
    answersMore?: string[] | undefined;
    header?: boolean | undefined;
    footer?: boolean | undefined;
    carries?: string[] | undefined;
    footerKinds?: string[] | undefined;
    pointer?: boolean | undefined;
}, {
    type: "kehikot.hello";
    session: string;
    protocol: number;
    context: {
        space?: {
            path: {
                id: string;
                name?: unknown;
            }[];
            id: string;
            picked?: string[] | undefined;
            branch?: unknown;
        } | null | undefined;
        epic?: string | null | undefined;
        parts?: {
            id: string;
            picked?: boolean | undefined;
            heading?: string | undefined;
            refs?: string[] | undefined;
            files?: string[] | undefined;
            documents?: string[] | undefined;
        }[] | undefined;
        kehikko?: {
            name: string;
            id: number;
            key?: string | undefined;
        } | null | undefined;
        projectId?: string | null | undefined;
        projectPath?: string | null | undefined;
        project?: string | null | undefined;
        show?: {
            id: string;
            subject: string;
            at?: string | undefined;
            by?: string | undefined;
        } | null | undefined;
        agent?: unknown;
        instance?: unknown;
        scope?: unknown;
        address?: {
            url: string;
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            intent?: unknown;
            slot?: unknown;
            agent?: true | undefined;
        } | null | undefined;
        tracker?: {
            at?: string | null | undefined;
            refreshing?: boolean | undefined;
            changedAt?: unknown;
        } | undefined;
        theme?: "light" | "dark" | undefined;
        appearance?: unknown;
        selection?: string[] | undefined;
        passage?: {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        } | null | undefined;
        location?: {
            path: string;
            change: string;
            line: number;
            side: "new" | "old";
            at?: string | undefined;
            by?: string | undefined;
            intent?: unknown;
            commit?: string | undefined;
            endLine?: number | undefined;
        } | null | undefined;
        addresses?: unknown;
        pinned?: boolean | undefined;
        prompt?: string | null | undefined;
        filters?: Record<string, string | string[]> | undefined;
        kept?: string | null | undefined;
        containers?: {
            module: string;
            selected?: boolean | undefined;
            folded?: boolean | undefined;
            showing?: {
                refs?: string[] | undefined;
                documents?: {
                    path: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                    page?: number | null | undefined;
                    quoted?: string | undefined;
                    section?: {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    } | null | undefined;
                }[] | undefined;
            } | undefined;
        }[] | undefined;
        dispositions?: {
            value: "done" | "wont-do" | "duplicate" | "superseded";
            ref: string;
            at?: string | null | undefined;
            by?: string | null | undefined;
            note?: string | undefined;
            target?: string | null | undefined;
        }[] | undefined;
        content?: {
            at: string;
            source: string;
            epic?: string | null | undefined;
        }[] | undefined;
        storage?: unknown;
        agentRole?: unknown;
    };
    find?: boolean | undefined;
    answers?: string[] | undefined;
    state?: string | null | undefined;
    answersMore?: unknown;
    header?: boolean | undefined;
    footer?: boolean | undefined;
    carries?: string[] | undefined;
    footerKinds?: string[] | undefined;
    pointer?: boolean | undefined;
}>;
/**
 * Host → module. Which epic is open now: the `contextSchema` fields flat, not wrapped in `context`.
 * Sent when the reader switches epics and when the module's own tab is shown. Only epic-scoped
 * modes are told; a `global` mode is not.
 */
export declare const contextMessageSchema: z.ZodObject<{
    epic: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    scope: z.ZodCatch<z.ZodOptional<z.ZodEnum<["machine", "project", "epic", "part", "kehikko"]>>>;
    project: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    projectPath: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    projectId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    theme: z.ZodDefault<z.ZodEnum<["light", "dark"]>>;
    appearance: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        background: z.ZodCatch<z.ZodEnum<["card", "none"]>>;
    }, "strip", z.ZodTypeAny, {
        background: "none" | "card";
    }, {
        background?: unknown;
    }>>>;
    selection: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    passage: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodEffects<z.ZodObject<{
        path: z.ZodString;
        page: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
        from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
        to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
        quoted: z.ZodDefault<z.ZodString>;
        section: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodEffects<z.ZodObject<{
            title: z.ZodString;
            from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
        }, "strip", z.ZodTypeAny, {
            title: string;
            to: number | null;
            from: number | null;
        }, {
            title: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
        }>, {
            title: string;
            to: number | null;
            from: number | null;
        }, {
            title: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
        }>, {
            title: string;
            to: number | null;
            from: number | null;
        }, {
            title: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
        }>>>;
    }, "strip", z.ZodTypeAny, {
        path: string;
        to: number | null;
        from: number | null;
        page: number | null;
        quoted: string;
        section: {
            title: string;
            to: number | null;
            from: number | null;
        } | null;
    }, {
        path: string;
        to?: number | null | undefined;
        from?: number | null | undefined;
        page?: number | null | undefined;
        quoted?: string | undefined;
        section?: {
            title: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
        } | null | undefined;
    }>, {
        path: string;
        to: number | null;
        from: number | null;
        page: number | null;
        quoted: string;
        section: {
            title: string;
            to: number | null;
            from: number | null;
        } | null;
    }, {
        path: string;
        to?: number | null | undefined;
        from?: number | null | undefined;
        page?: number | null | undefined;
        quoted?: string | undefined;
        section?: {
            title: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
        } | null | undefined;
    }>, {
        path: string;
        to: number | null;
        from: number | null;
        page: number | null;
        quoted: string;
        section: {
            title: string;
            to: number | null;
            from: number | null;
        } | null;
    }, {
        path: string;
        to?: number | null | undefined;
        from?: number | null | undefined;
        page?: number | null | undefined;
        quoted?: string | undefined;
        section?: {
            title: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
        } | null | undefined;
    }>>>;
    location: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodObject<{
        intent: z.ZodCatch<z.ZodEnum<["show", "comment"]>>;
        by: z.ZodOptional<z.ZodString>;
        at: z.ZodOptional<z.ZodString>;
        change: z.ZodString;
        path: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
        line: z.ZodNumber;
        endLine: z.ZodOptional<z.ZodNumber>;
        side: z.ZodEnum<["new", "old"]>;
        commit: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        path: string;
        intent: "show" | "comment";
        change: string;
        line: number;
        side: "new" | "old";
        at?: string | undefined;
        by?: string | undefined;
        commit?: string | undefined;
        endLine?: number | undefined;
    }, {
        path: string;
        change: string;
        line: number;
        side: "new" | "old";
        at?: string | undefined;
        by?: string | undefined;
        intent?: unknown;
        commit?: string | undefined;
        endLine?: number | undefined;
    }>, {
        path: string;
        intent: "show" | "comment";
        change: string;
        line: number;
        side: "new" | "old";
        at?: string | undefined;
        by?: string | undefined;
        commit?: string | undefined;
        endLine?: number | undefined;
    }, {
        path: string;
        change: string;
        line: number;
        side: "new" | "old";
        at?: string | undefined;
        by?: string | undefined;
        intent?: unknown;
        commit?: string | undefined;
        endLine?: number | undefined;
    }>>>;
    address: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        url: z.ZodEffects<z.ZodString, string, string>;
        title: z.ZodOptional<z.ZodString>;
        intent: z.ZodCatch<z.ZodEnum<["show"]>>;
        slot: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        by: z.ZodOptional<z.ZodString>;
        agent: z.ZodOptional<z.ZodLiteral<true>>;
        at: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        url: string;
        intent: "show";
        at?: string | undefined;
        by?: string | undefined;
        title?: string | undefined;
        slot?: string | undefined;
        agent?: true | undefined;
    }, {
        url: string;
        at?: string | undefined;
        by?: string | undefined;
        title?: string | undefined;
        intent?: unknown;
        slot?: unknown;
        agent?: true | undefined;
    }>>>;
    addresses: z.ZodDefault<z.ZodCatch<z.ZodArray<z.ZodObject<{
        url: z.ZodEffects<z.ZodString, string, string>;
        title: z.ZodOptional<z.ZodString>;
        intent: z.ZodCatch<z.ZodEnum<["show"]>>;
        slot: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        by: z.ZodOptional<z.ZodString>;
        agent: z.ZodOptional<z.ZodLiteral<true>>;
        at: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        url: string;
        intent: "show";
        at?: string | undefined;
        by?: string | undefined;
        title?: string | undefined;
        slot?: string | undefined;
        agent?: true | undefined;
    }, {
        url: string;
        at?: string | undefined;
        by?: string | undefined;
        title?: string | undefined;
        intent?: unknown;
        slot?: unknown;
        agent?: true | undefined;
    }>, "many">>>;
    show: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        subject: z.ZodString;
        id: z.ZodString;
    } & {
        by: z.ZodOptional<z.ZodString>;
        at: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        subject: string;
        at?: string | undefined;
        by?: string | undefined;
    }, {
        id: string;
        subject: string;
        at?: string | undefined;
        by?: string | undefined;
    }>>>;
    pinned: z.ZodDefault<z.ZodBoolean>;
    prompt: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    kehikko: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        id: z.ZodNumber;
        name: z.ZodString;
        key: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        id: number;
        key?: string | undefined;
    }, {
        name: string;
        id: number;
        key?: string | undefined;
    }>>>;
    instance: z.ZodCatch<z.ZodOptional<z.ZodEffects<z.ZodObject<{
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
    }>>>;
    filters: z.ZodDefault<z.ZodEffects<z.ZodRecord<z.ZodEffects<z.ZodString, string, string>, z.ZodUnion<[z.ZodString, z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">, string[], string[]>]>>, Record<string, string | string[]>, Record<string, string | string[]>>>;
    kept: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    containers: z.ZodDefault<z.ZodArray<z.ZodObject<{
        module: z.ZodString;
        selected: z.ZodDefault<z.ZodBoolean>;
        folded: z.ZodOptional<z.ZodBoolean>;
        showing: z.ZodDefault<z.ZodObject<{
            refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
            documents: z.ZodDefault<z.ZodArray<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                path: z.ZodString;
                page: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                quoted: z.ZodDefault<z.ZodString>;
                section: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                    title: z.ZodString;
                    from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                    to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                }, "strip", z.ZodTypeAny, {
                    title: string;
                    to: number | null;
                    from: number | null;
                }, {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                }>, {
                    title: string;
                    to: number | null;
                    from: number | null;
                }, {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                }>, {
                    title: string;
                    to: number | null;
                    from: number | null;
                }, {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                }>>>;
            }, "strip", z.ZodTypeAny, {
                path: string;
                to: number | null;
                from: number | null;
                page: number | null;
                quoted: string;
                section: {
                    title: string;
                    to: number | null;
                    from: number | null;
                } | null;
            }, {
                path: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
                page?: number | null | undefined;
                quoted?: string | undefined;
                section?: {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                } | null | undefined;
            }>, {
                path: string;
                to: number | null;
                from: number | null;
                page: number | null;
                quoted: string;
                section: {
                    title: string;
                    to: number | null;
                    from: number | null;
                } | null;
            }, {
                path: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
                page?: number | null | undefined;
                quoted?: string | undefined;
                section?: {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                } | null | undefined;
            }>, {
                path: string;
                to: number | null;
                from: number | null;
                page: number | null;
                quoted: string;
                section: {
                    title: string;
                    to: number | null;
                    from: number | null;
                } | null;
            }, {
                path: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
                page?: number | null | undefined;
                quoted?: string | undefined;
                section?: {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                } | null | undefined;
            }>, "many">>;
        }, "strip", z.ZodTypeAny, {
            refs: string[];
            documents: {
                path: string;
                to: number | null;
                from: number | null;
                page: number | null;
                quoted: string;
                section: {
                    title: string;
                    to: number | null;
                    from: number | null;
                } | null;
            }[];
        }, {
            refs?: string[] | undefined;
            documents?: {
                path: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
                page?: number | null | undefined;
                quoted?: string | undefined;
                section?: {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                } | null | undefined;
            }[] | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        module: string;
        selected: boolean;
        showing: {
            refs: string[];
            documents: {
                path: string;
                to: number | null;
                from: number | null;
                page: number | null;
                quoted: string;
                section: {
                    title: string;
                    to: number | null;
                    from: number | null;
                } | null;
            }[];
        };
        folded?: boolean | undefined;
    }, {
        module: string;
        selected?: boolean | undefined;
        folded?: boolean | undefined;
        showing?: {
            refs?: string[] | undefined;
            documents?: {
                path: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
                page?: number | null | undefined;
                quoted?: string | undefined;
                section?: {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                } | null | undefined;
            }[] | undefined;
        } | undefined;
    }>, "many">>;
    dispositions: z.ZodDefault<z.ZodArray<z.ZodObject<{
        ref: z.ZodString;
        value: z.ZodEnum<["done", "wont-do", "duplicate", "superseded"]>;
        target: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        note: z.ZodDefault<z.ZodString>;
        by: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        value: "done" | "wont-do" | "duplicate" | "superseded";
        at: string | null;
        by: string | null;
        ref: string;
        note: string;
        target: string | null;
    }, {
        value: "done" | "wont-do" | "duplicate" | "superseded";
        ref: string;
        at?: string | null | undefined;
        by?: string | null | undefined;
        note?: string | undefined;
        target?: string | null | undefined;
    }>, "many">>;
    tracker: z.ZodDefault<z.ZodObject<{
        at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        refreshing: z.ZodDefault<z.ZodBoolean>;
        changedAt: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    }, "strip", z.ZodTypeAny, {
        at: string | null;
        refreshing: boolean;
        changedAt?: string | null | undefined;
    }, {
        at?: string | null | undefined;
        refreshing?: boolean | undefined;
        changedAt?: unknown;
    }>>;
    content: z.ZodDefault<z.ZodArray<z.ZodObject<{
        source: z.ZodString;
        epic: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        at: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        at: string;
        epic: string | null;
        source: string;
    }, {
        at: string;
        source: string;
        epic?: string | null | undefined;
    }>, "many">>;
    parts: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        heading: z.ZodDefault<z.ZodString>;
        refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        picked: z.ZodDefault<z.ZodBoolean>;
        files: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
        documents: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        picked: boolean;
        heading: string;
        refs: string[];
        files?: string[] | undefined;
        documents?: string[] | undefined;
    }, {
        id: string;
        picked?: boolean | undefined;
        heading?: string | undefined;
        refs?: string[] | undefined;
        files?: string[] | undefined;
        documents?: string[] | undefined;
    }>, "many">>;
    space: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodObject<{
        id: z.ZodString;
        path: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodCatch<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            id: string;
        }, {
            id: string;
            name?: unknown;
        }>, "many">;
        picked: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        path: {
            name: string;
            id: string;
        }[];
        id: string;
        picked: string[];
        branch?: string | undefined;
    }, {
        path: {
            id: string;
            name?: unknown;
        }[];
        id: string;
        picked?: string[] | undefined;
        branch?: unknown;
    }>, {
        path: {
            name: string;
            id: string;
        }[];
        id: string;
        picked: string[];
        branch?: string | undefined;
    }, {
        path: {
            id: string;
            name?: unknown;
        }[];
        id: string;
        picked?: string[] | undefined;
        branch?: unknown;
    }>>>;
    storage: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodEnum<["tree"]>>>>;
    agent: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodObject<{
        name: z.ZodString;
        skillPrefix: z.ZodCatch<z.ZodOptional<z.ZodEnum<["/", "$"]>>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        skillPrefix?: "/" | "$" | undefined;
    }, {
        name: string;
        skillPrefix?: unknown;
    }>>>>;
    agentRole: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodEnum<["primary", "secondary", "tertiary"]>>>>;
} & {
    type: z.ZodLiteral<"kehikot.context">;
    protocol: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.context";
    space: {
        path: {
            name: string;
            id: string;
        }[];
        id: string;
        picked: string[];
        branch?: string | undefined;
    } | null;
    epic: string | null;
    parts: {
        id: string;
        picked: boolean;
        heading: string;
        refs: string[];
        files?: string[] | undefined;
        documents?: string[] | undefined;
    }[];
    kehikko: {
        name: string;
        id: number;
        key?: string | undefined;
    } | null;
    projectId: string | null;
    projectPath: string | null;
    project: string | null;
    show: {
        id: string;
        subject: string;
        at?: string | undefined;
        by?: string | undefined;
    } | null;
    address: {
        url: string;
        intent: "show";
        at?: string | undefined;
        by?: string | undefined;
        title?: string | undefined;
        slot?: string | undefined;
        agent?: true | undefined;
    } | null;
    tracker: {
        at: string | null;
        refreshing: boolean;
        changedAt?: string | null | undefined;
    };
    theme: "light" | "dark";
    protocol: number;
    selection: string[];
    passage: {
        path: string;
        to: number | null;
        from: number | null;
        page: number | null;
        quoted: string;
        section: {
            title: string;
            to: number | null;
            from: number | null;
        } | null;
    } | null;
    location: {
        path: string;
        intent: "show" | "comment";
        change: string;
        line: number;
        side: "new" | "old";
        at?: string | undefined;
        by?: string | undefined;
        commit?: string | undefined;
        endLine?: number | undefined;
    } | null;
    addresses: {
        url: string;
        intent: "show";
        at?: string | undefined;
        by?: string | undefined;
        title?: string | undefined;
        slot?: string | undefined;
        agent?: true | undefined;
    }[];
    pinned: boolean;
    prompt: string | null;
    filters: Record<string, string | string[]>;
    containers: {
        module: string;
        selected: boolean;
        showing: {
            refs: string[];
            documents: {
                path: string;
                to: number | null;
                from: number | null;
                page: number | null;
                quoted: string;
                section: {
                    title: string;
                    to: number | null;
                    from: number | null;
                } | null;
            }[];
        };
        folded?: boolean | undefined;
    }[];
    dispositions: {
        value: "done" | "wont-do" | "duplicate" | "superseded";
        at: string | null;
        by: string | null;
        ref: string;
        note: string;
        target: string | null;
    }[];
    content: {
        at: string;
        epic: string | null;
        source: string;
    }[];
    agent?: {
        name: string;
        skillPrefix?: "/" | "$" | undefined;
    } | null | undefined;
    instance?: {
        space: string[];
        key: string;
        module: string;
    } | undefined;
    scope?: "epic" | "kehikko" | "part" | "project" | "machine" | undefined;
    appearance?: {
        background: "none" | "card";
    } | undefined;
    kept?: string | null | undefined;
    storage?: "tree" | null | undefined;
    agentRole?: "primary" | "secondary" | "tertiary" | null | undefined;
}, {
    type: "kehikot.context";
    protocol: number;
    space?: {
        path: {
            id: string;
            name?: unknown;
        }[];
        id: string;
        picked?: string[] | undefined;
        branch?: unknown;
    } | null | undefined;
    epic?: string | null | undefined;
    parts?: {
        id: string;
        picked?: boolean | undefined;
        heading?: string | undefined;
        refs?: string[] | undefined;
        files?: string[] | undefined;
        documents?: string[] | undefined;
    }[] | undefined;
    kehikko?: {
        name: string;
        id: number;
        key?: string | undefined;
    } | null | undefined;
    projectId?: string | null | undefined;
    projectPath?: string | null | undefined;
    project?: string | null | undefined;
    show?: {
        id: string;
        subject: string;
        at?: string | undefined;
        by?: string | undefined;
    } | null | undefined;
    agent?: unknown;
    instance?: unknown;
    scope?: unknown;
    address?: {
        url: string;
        at?: string | undefined;
        by?: string | undefined;
        title?: string | undefined;
        intent?: unknown;
        slot?: unknown;
        agent?: true | undefined;
    } | null | undefined;
    tracker?: {
        at?: string | null | undefined;
        refreshing?: boolean | undefined;
        changedAt?: unknown;
    } | undefined;
    theme?: "light" | "dark" | undefined;
    appearance?: unknown;
    selection?: string[] | undefined;
    passage?: {
        path: string;
        to?: number | null | undefined;
        from?: number | null | undefined;
        page?: number | null | undefined;
        quoted?: string | undefined;
        section?: {
            title: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
        } | null | undefined;
    } | null | undefined;
    location?: {
        path: string;
        change: string;
        line: number;
        side: "new" | "old";
        at?: string | undefined;
        by?: string | undefined;
        intent?: unknown;
        commit?: string | undefined;
        endLine?: number | undefined;
    } | null | undefined;
    addresses?: unknown;
    pinned?: boolean | undefined;
    prompt?: string | null | undefined;
    filters?: Record<string, string | string[]> | undefined;
    kept?: string | null | undefined;
    containers?: {
        module: string;
        selected?: boolean | undefined;
        folded?: boolean | undefined;
        showing?: {
            refs?: string[] | undefined;
            documents?: {
                path: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
                page?: number | null | undefined;
                quoted?: string | undefined;
                section?: {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                } | null | undefined;
            }[] | undefined;
        } | undefined;
    }[] | undefined;
    dispositions?: {
        value: "done" | "wont-do" | "duplicate" | "superseded";
        ref: string;
        at?: string | null | undefined;
        by?: string | null | undefined;
        note?: string | undefined;
        target?: string | null | undefined;
    }[] | undefined;
    content?: {
        at: string;
        source: string;
        epic?: string | null | undefined;
    }[] | undefined;
    storage?: unknown;
    agentRole?: unknown;
}>;
/**
 * Why a request was refused, a closed set: `unknown-module`, this host has no module by that name;
 * `unknown-method`, no such method, which an author should treat as fatal; `failed`, everything
 * else including a host's own refusals, and the only one worth retrying.
 */
export declare const responseFailureReasons: readonly ["unknown-module", "unknown-method", "failed"];
export type ResponseFailureReason = (typeof responseFailureReasons)[number];
/**
 * Why a host declined a call rather than failing it (2.22.0), said beside `reason` on a refusal as
 * `declined`. One word: `host-too-old`, the method is newer than this host, which answers
 * `reason: 'unknown-method'` with it. A reader before 2.22.0 strips the field and sees
 * `unknown-method`, as before. Read it with `hostTooOld` (`fit.ts`).
 */
export declare const DECLINED_REASONS: readonly ["host-too-old"];
export type DeclinedReason = (typeof DECLINED_REASONS)[number];
/**
 * The two fields a refusal may carry for a call the host is too old for (2.22.0): `declined`, and
 * `since`, the version that has the method when the host can say (it usually cannot: the module's
 * own `SINCE` knows). Optional, and dropped rather than fatal when out of shape.
 */
export declare const declinedFields: {
    declined: z.ZodCatch<z.ZodOptional<z.ZodEnum<["host-too-old"]>>>;
    since: z.ZodCatch<z.ZodOptional<z.ZodString>>;
};
/**
 * Host → module. The answer to exactly one request: data or a refusal, two shapes under one type.
 * A refusal always carries both `reason`, a word from `responseFailureReasons` for the program, and
 * `error`, a sentence for the person writing the module.
 */
export declare const responseSchema: z.ZodDiscriminatedUnion<"ok", [z.ZodObject<{
    type: z.ZodLiteral<"kehikot.response">;
    id: z.ZodString;
    ok: z.ZodLiteral<true>;
    /**
     * Whatever the method answers with, and deliberately untyped. See the note
     * at the top of `methods.ts`: a client that asserted a shape here would be
     * asserting something no host promised.
     */
    data: z.ZodUnknown;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.response";
    id: string;
    ok: true;
    data?: unknown;
}, {
    type: "kehikot.response";
    id: string;
    ok: true;
    data?: unknown;
}>, z.ZodObject<{
    declined: z.ZodCatch<z.ZodOptional<z.ZodEnum<["host-too-old"]>>>;
    since: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    type: z.ZodLiteral<"kehikot.response">;
    id: z.ZodString;
    ok: z.ZodLiteral<false>;
    reason: z.ZodEnum<["unknown-module", "unknown-method", "failed"]>;
    /** The sentence for the person. Bounded because a refusal quotes the module's own text back at it. */
    error: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.response";
    id: string;
    ok: false;
    reason: "failed" | "unknown-module" | "unknown-method";
    error: string;
    since?: string | undefined;
    declined?: "host-too-old" | undefined;
}, {
    type: "kehikot.response";
    id: string;
    ok: false;
    reason: "failed" | "unknown-module" | "unknown-method";
    since?: unknown;
    declined?: unknown;
    error?: string | undefined;
}>]>;
/**
 * Host → module. Go to a reference. Names a `ref` or a 1-based `step`; an epic alone is refused,
 * and `epic` means "switch first". `id` is required and pairs it with its `went`; see `wentSchema`.
 * Mirrors the `view.goto` method, which does accept an epic alone.
 */
export declare const gotoSchema: z.ZodEffects<z.ZodObject<{
    type: z.ZodLiteral<"kehikot.goto">;
    id: z.ZodString;
    ref: z.ZodOptional<z.ZodString>;
    step: z.ZodOptional<z.ZodNumber>;
    epic: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.goto";
    id: string;
    epic?: string | undefined;
    ref?: string | undefined;
    step?: number | undefined;
}, {
    type: "kehikot.goto";
    id: string;
    epic?: string | undefined;
    ref?: string | undefined;
    step?: number | undefined;
}>, {
    type: "kehikot.goto";
    id: string;
    epic?: string | undefined;
    ref?: string | undefined;
    step?: number | undefined;
}, {
    type: "kehikot.goto";
    id: string;
    epic?: string | undefined;
    ref?: string | undefined;
    step?: number | undefined;
}>;
/**
 * Host → module. An extension payload one module emitted, delivered to a module whose manifest
 * consumes that format. The host validated `extension` and `payload` and names `from` itself; the
 * contents are the sender's claim. Never answered, and lost if the receiver is still loading.
 */
export declare const eventSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.event">;
    protocol: z.ZodNumber;
    /** The format, e.g. `kehikot.notifications@1`. Known to the host, or unsent. */
    extension: z.ZodString;
    /** Whatever that format says. Validated by the host before it left. */
    payload: z.ZodUnknown;
    /** The module that emitted it, named by the host from its own registry. */
    from: z.ZodString;
    /**
     * When the host accepted it, ISO 8601. A receiver ordering by arrival would
     * be ordering by its own scheduler instead.
     */
    at: z.ZodString;
    /**
     * The kehikko it happened on, or null. Compare with `context.kehikko` to tell near from far; a
     * receiver that KEEPS an event files it under the kehikko's `key` when there is one, not its `id`.
     */
    kehikko: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        id: z.ZodNumber;
        name: z.ZodString;
        key: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        id: number;
        key?: string | undefined;
    }, {
        name: string;
        id: number;
        key?: string | undefined;
    }>>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.event";
    at: string;
    kehikko: {
        name: string;
        id: number;
        key?: string | undefined;
    } | null;
    from: string;
    protocol: number;
    extension: string;
    payload?: unknown;
}, {
    type: "kehikot.event";
    at: string;
    from: string;
    protocol: number;
    extension: string;
    kehikko?: {
        name: string;
        id: number;
        key?: string | undefined;
    } | null | undefined;
    payload?: unknown;
}>;
/**
 * Module → host. "I heard you." `id` is the module's own, so a host can confirm the frame holds the
 * program whose manifest it read; a mismatch is a fault to report, not how the host identifies it.
 * A host waits a bounded time, counted from the greeting, then says the module did not answer.
 */
export declare const readySchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.ready">;
    id: z.ZodString;
    protocol: z.ZodDefault<z.ZodNumber>;
    /** The build that served this page, as printed into it. A host compares it with the server's now. */
    build: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        version: z.ZodString;
        commit: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        started: z.ZodString;
        protocol: z.ZodString;
        start: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        started: string;
        version: string;
        commit: string | null;
        protocol: string;
        start?: string | undefined;
    }, {
        started: string;
        version: string;
        protocol: string;
        start?: unknown;
        commit?: string | null | undefined;
    }>>>;
    /**
     * 2.70.0. "Keep your cover up until I say `kehikot.drawn`": the page is still reading what it shows,
     * and would otherwise draw a "Reading…" of its own. Absent or false: the page is ready now. A host
     * before 2.70.0 strips it and lifts its cover on this message, as before.
     */
    hold: z.ZodOptional<z.ZodBoolean>;
    /**
     * 2.84.0. What the held cover says while it is up: "Loading the journey…". Plain text, one line.
     * Absent: the host's own words ("Loading <module>…"). Out of shape: dropped, not the message.
     */
    label: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.ready";
    id: string;
    protocol: number;
    label?: string | undefined;
    build?: {
        started: string;
        version: string;
        commit: string | null;
        protocol: string;
        start?: string | undefined;
    } | undefined;
    hold?: boolean | undefined;
}, {
    type: "kehikot.ready";
    id: string;
    label?: unknown;
    build?: unknown;
    hold?: boolean | undefined;
    protocol?: number | undefined;
}>;
/**
 * Module → host (2.70.0). The page that said `hold: true` in its `ready` is drawn: lift the cover.
 * Nothing else is said; a host that was not holding drops it.
 */
export declare const drawnSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.drawn">;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.drawn";
}, {
    type: "kehikot.drawn";
}>;
export type Drawn = z.infer<typeof drawnSchema>;
/**
 * Module → host (2.84.0). After a `kehikot.context`: the page is drawing what it asks for, and that
 * waits on something. Cover the container if `kehikot.drawn` has not followed within
 * `LOADING_COVER_AFTER_MS`, saying `label`, until it does or `HOLD_COVER_MS` passes. Sent while a
 * greeting's hold is up, it only gives that cover its label. Plain text, one line.
 */
export declare const loadingSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.loading">;
    label: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.loading";
    label?: string | undefined;
}, {
    type: "kehikot.loading";
    label?: unknown;
}>;
export type Loading = z.infer<typeof loadingSchema>;
/** One question, with an id the answer will carry back. */
export declare const requestSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.request">;
    id: z.ZodString;
    /**
     * Bounded but not held to the list of known methods. A host may refuse one it does not have, with
     * `unknown-method`.
     */
    method: z.ZodString;
    params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, "strip", z.ZodTypeAny, {
    params: Record<string, unknown>;
    type: "kehikot.request";
    id: string;
    method: string;
}, {
    type: "kehikot.request";
    id: string;
    method: string;
    params?: Record<string, unknown> | undefined;
}>;
/**
 * Module → host. How tall the module would like to be. No id and no answer: the host clamps it
 * (`clampHeight`) and may ignore it entirely.
 */
export declare const resizeSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.resize">;
    height: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.resize";
    height: number;
}, {
    type: "kehikot.resize";
    height: number;
}>;
/**
 * Module → host. "I went", or "there is nothing here by that name": one per `goto`, carrying its
 * `id`, sent only once the walk has settled. `found` is what the host acts on; `why` is for the
 * person. A host must time out, and a timeout means `found: false`: fall back to the link.
 */
export declare const wentSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.went">;
    id: z.ZodString;
    found: z.ZodBoolean;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.went";
    id: string;
    why: string;
    found: boolean;
}, {
    type: "kehikot.went";
    id: string;
    found: boolean;
    why?: string | undefined;
}>;
/**
 * Host → module (2.35.0). The person opened one of this module's Inbox items — pressed it in the
 * Inbox, on a toast, or with "Next that needs me" — and the host has gone to its place. `item` is the
 * item's `id`, exactly as the module's last `activity.set` carried it. Fire and forget: no id, no
 * answer. Sent to the module's pages on the kehikko the host arrived at, after it got there.
 *
 * What a module does with it is its own: show that thing (the session, the question) and count it
 * as seen. It changes nothing on the host by itself: an `attention` item stays until the module's
 * next list drops it or moves it on. An id the module no longer has is ignored. A host before
 * 2.35.0 sends nothing; a module before it drops the message unread (`HOST_MESSAGES`).
 */
export declare const openedSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.opened">;
    protocol: z.ZodNumber;
    item: z.ZodString;
    /**
     * 2.120.0. The host's own token for this one press of Go to it, on an item that asks a question: the
     * page lands on the question and says so once with `kehikot.landed`, carrying it back. A reply without
     * the token the host sent, from another frame, for another item or after the host stopped waiting is
     * ignored. Absent: nothing is waited for (an older host, or an item that asks nothing). Dropped, not
     * fatal, when it does not parse; a module before 2.120.0 strips it.
     */
    go: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.opened";
    item: string;
    protocol: number;
    go?: string | undefined;
}, {
    type: "kehikot.opened";
    item: string;
    protocol: number;
    go?: unknown;
}>;
export type Opened = z.infer<typeof openedSchema>;
/**
 * 2.120.0. Where a page put the person after `kehikot.opened` with `go`: `question`, on the question
 * itself (scrolled to it, or the dialog asking it); `conversation`, the conversation is open but the
 * question could not be brought into view (the page says so in its own words, and in `why`); `none`,
 * nothing was opened (no such conversation, it would not open now), with `why`.
 */
export declare const LANDINGS: readonly ["question", "conversation", "none"];
export type Landing = (typeof LANDINGS)[number];
/**
 * 2.122.1. How long a page may take, from receiving `kehikot.opened` with `go`, to answer with
 * `kehikot.landed`, in ms. Finding its conversation can take a while (the agent kit waits up to this
 * long for it), so a page that cannot find it within this time answers `none` rather than keep the host
 * waiting. A page on 2.120.0 or later ALWAYS answers within it: silence means it did not land.
 */
export declare const LAND_WITHIN_MS = 4000;
/**
 * 2.120.0 (1500), 2.122.1 (derived). How long a host waits for `kehikot.landed`, in ms: longer than
 * `LAND_WITHIN_MS`, so a slow but working page is never taken as silent. Silence after it from a page on
 * 2.120.0 or later means `none` (it did not land), never "opened"; only a page before 2.120.0, which
 * cannot answer, is taken as having opened the conversation. `landedWaitFor` says which applies.
 */
export declare const LANDED_WAIT_MS: number;
/** 2.122.1. The first version whose pages answer `kehikot.opened` with `kehikot.landed`. */
export declare const LANDED_SINCE = "2.120.0";
/**
 * 2.122.1. What a host does about a page's answer to `kehikot.opened` with `go`: how long to wait for
 * `kehikot.landed`, and whether silence after that counts as landed. A page on 2.120.0 or later can answer
 * and is bound by `LAND_WITHIN_MS`, so its silence is `none` (`silenceIsLanded: false`); a page before
 * 2.120.0 (or one whose version is unreadable) cannot answer, so its silence counts as opened (`true`),
 * after the same wait.
 */
export declare function landedWaitFor(protocolVersion: string): {
    waitMs: number;
    silenceIsLanded: boolean;
};
/**
 * Module → host (2.120.0). The answer to `kehikot.opened` with `go`: where the page put the person
 * (`LANDINGS`), with the host's `go` token and the `item` it was for, and `why` in the page's words when
 * it did not land on the question. At most once per `go`; optional — a host waits `LANDED_WAIT_MS` and
 * goes on (`landedWaitFor` says what silence means), and a page answers within `LAND_WITHIN_MS` or says `none`. A host before 2.120.0 drops it unread. What the host does with it is its own: after
 * `question` or `conversation` it counts the conversation's questions as gone to; after `none` it clears
 * nothing.
 */
export declare const landedSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.landed">;
    protocol: z.ZodNumber;
    item: z.ZodString;
    go: z.ZodString;
    landed: z.ZodEnum<["question", "conversation", "none"]>;
    why: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.landed";
    item: string;
    go: string;
    protocol: number;
    landed: "question" | "conversation" | "none";
    why?: string | undefined;
}, {
    type: "kehikot.landed";
    item: string;
    go: string;
    protocol: number;
    landed: "question" | "conversation" | "none";
    why?: string | undefined;
}>;
export type Landed = z.infer<typeof landedSchema>;
/**
 * Host → module (2.42.0). How much of this module's frame the host's own rows cover now: `top` and
 * `bottom` in CSS pixels. Sent only to a module whose manifest says `reveal: 'over'`, whenever it
 * changes, and after a greeting while anything is covered; `{ top: 0, bottom: 0 }` says the rows
 * are gone. The frame keeps its size throughout, so a module never refits for it: it moves what
 * must stay readable out from under the rows (`keepInView`). Fire and forget. A host before 2.42.0
 * sends nothing; a module before it drops the message unread (`HOST_MESSAGES`).
 */
export declare const coveredSchema: z.ZodObject<{
    top: z.ZodNumber;
    bottom: z.ZodNumber;
    type: z.ZodLiteral<"kehikot.covered">;
    protocol: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.covered";
    protocol: number;
    top: number;
    bottom: number;
}, {
    type: "kehikot.covered";
    protocol: number;
    top: number;
    bottom: number;
}>;
export type CoveredMessage = z.infer<typeof coveredSchema>;
/**
 * Host → module (2.45.0). Whether this module's page is on screen: the host keeps the pages of
 * kehikot the person left alive and hidden (CSS, so no `visibilitychange` fires inside), and tells
 * a page `visible: false` when it hides it and `visible: true` when it shows it again — which is the
 * person arriving back at it. Sent once after every greeting too, so a page always knows. Fire and
 * forget. A page that is hidden is not being looked at: a module that counts "the person saw this"
 * from what is on screen must not count it then, and may count what is in front of the person when
 * it is shown. A host before 2.45.0 sends nothing (the page is to be taken as shown); a module before
 * it drops the message unread (`HOST_MESSAGES`).
 *
 * 2.199.0. `pass`: with `visible: true` only, a one-time pass proving that the PERSON showed the page (`press-pass.ts`,
 * minted for the item `SHOWN_ITEM`), so what the module starts because it was shown can be counted as theirs by a third
 * party that asks the host (a work queue's lease). One per showing; never minted for an agent, whose acts never reach
 * the route that mints. Absent from a host before 2.199.0, and on `visible: false`. Dropped, not fatal, when it does not
 * read.
 */
export declare const visibleSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.visible">;
    protocol: z.ZodNumber;
    visible: z.ZodBoolean;
    pass: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.visible";
    protocol: number;
    visible: boolean;
    pass?: string | undefined;
}, {
    type: "kehikot.visible";
    protocol: number;
    visible: boolean;
    pass?: unknown;
}>;
export type VisibleMessage = z.infer<typeof visibleSchema>;
/**
 * Host → module (2.79.0). The person's Inbox: `changed` (read it again with `inbox.read`; `rev` is the
 * record's newest), or `next` — the person pressed the host's shortcut for the next thing that needs
 * them, and `next` names it (null: nothing does), with its `project` when it is another (2.112.0). Sent only to a frame whose manifest declares
 * `inbox:person`; a module before 2.79.0 could not have, and drops it unread. See `inbox.ts`.
 */
export declare const inboxMessageSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.inbox">;
    protocol: z.ZodNumber;
    kind: z.ZodEnum<["changed", "next"]>;
    rev: z.ZodNumber;
    next: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        module: z.ZodString;
        id: z.ZodString;
    } & {
        project: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        module: string;
        project?: number | undefined;
    }, {
        id: string;
        module: string;
        project?: number | undefined;
    }>>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.inbox";
    kind: "next" | "changed";
    rev: number;
    protocol: number;
    next?: {
        id: string;
        module: string;
        project?: number | undefined;
    } | null | undefined;
}, {
    type: "kehikot.inbox";
    kind: "next" | "changed";
    rev: number;
    protocol: number;
    next?: {
        id: string;
        module: string;
        project?: number | undefined;
    } | null | undefined;
}>;
export type InboxMessage = z.infer<typeof inboxMessageSchema>;
/** 2.49.0. What a `kehikot.pointer` says happened: a press began, ended, or was taken away (`cancel`). */
export declare const POINTER_PHASES: readonly ["down", "up", "cancel"];
export type PointerPhase = (typeof POINTER_PHASES)[number];
/**
 * Module → host (2.49.0). A press inside the page: `down` when the primary button (or a touch, or a
 * pen) went down, `up` when it came up, `cancel` when the press was taken away (a scroll, the window
 * losing it). `at` is the page's `performance.now()` in milliseconds: only the difference between a
 * `down` and its `up` means anything, which is how long the press was held. Sent only to a host whose
 * greeting said `pointer: true`; carries no position and no target — what was pressed is the page's.
 * Fire and forget. A host before 2.49.0 drops it unread; one that asked uses it for when a
 * container's rows show (a click, or a held press, inside the page).
 */
export declare const pointerSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.pointer">;
    phase: z.ZodEnum<["down", "up", "cancel"]>;
    at: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.pointer";
    at: number;
    phase: "up" | "down" | "cancel";
}, {
    type: "kehikot.pointer";
    at: number;
    phase: "up" | "down" | "cancel";
}>;
export type PointerMessage = z.infer<typeof pointerSchema>;
/**
 * 2.59.0. Where a page's failure was caught: an uncaught `error` on the window (a script that threw,
 * or failed to load or link), an unhandled promise `rejection`, a React `render` caught by the
 * client's boundary (`ReportErrors`), a `greeting` handler that threw (`onHello`), or one the page
 * `reported` itself (`reportPageError`). Words a host does not know are kept: the field is text.
 */
export declare const PAGE_ERROR_WHERE: readonly ["error", "rejection", "render", "greeting", "reported"];
export type PageErrorWhere = (typeof PAGE_ERROR_WHERE)[number];
/**
 * Module → host (2.59.0). The page failed: an uncaught error or unhandled rejection, a render a
 * boundary caught, or a greeting handler that threw. `message` is the error's own (`TypeError: x is
 * undefined`), `where` says how it was caught (`PAGE_ERROR_WHERE`), `stack` its first lines, trimmed
 * (`trimStack`). Sent by the client without being asked, rate-limited, to the window that greeted
 * the page; buffered until a greeting when it came first. The page document's blocking script
 * (`errorsScript`) sends it for a page whose scripts never ran, so a page that cannot answer the
 * greeting still says why. Fire and forget.
 *
 * A host shows it as the module's own words, as text, never markup: it is the reason a page did not
 * answer, in place of "not answering". A host before 2.59.0 drops it unread (`MODULE_MESSAGES`).
 * Long text is cut, never refused.
 */
export declare const pageErrorSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.page.error">;
    message: z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>;
    where: z.ZodDefault<z.ZodEffects<z.ZodString, string, string>>;
    stack: z.ZodDefault<z.ZodEffects<z.ZodString, string, string>>;
}, "strip", z.ZodTypeAny, {
    message: string;
    type: "kehikot.page.error";
    where: string;
    stack: string;
}, {
    message: string;
    type: "kehikot.page.error";
    where?: string | undefined;
    stack?: string | undefined;
}>;
export type PageErrorMessage = z.infer<typeof pageErrorSchema>;
/**
 * Module → host (2.93.0). The page will not answer this window: the greeting came from `origin`,
 * which is not among the origins the page was told it may be framed by (`allowed`, as its server
 * printed them — the same list its `frame-ancestors` names, so nothing here is a secret). Before
 * 2.93.0 such a greeting was dropped without a word, and a host could only see a page that loaded
 * every script and said nothing, which reads as a broken module. Sent to the greeting's window
 * only, once per greeting; nothing else is answered to it. Text, never markup. A host shows why
 * and offers the restart that starts the module with this window's origin; a host before 2.93.0
 * drops it unread (`MODULE_MESSAGES`).
 */
export declare const refusedSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.refused">;
    origin: z.ZodEffects<z.ZodString, string, string>;
    allowed: z.ZodDefault<z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">, string[], string[]>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.refused";
    origin: string;
    allowed: string[];
}, {
    type: "kehikot.refused";
    origin: string;
    allowed?: string[] | undefined;
}>;
export type RefusedMessage = z.infer<typeof refusedSchema>;
/**
 * Host → module (2.69.0). Search what this page shows. `direction` says what to do: `first` (the
 * query or an option changed: search anew, go to the first match at or after what is on screen),
 * `next` and `prev` (move, wrapping), or `close` (the bar closed: clear every mark). `id` pairs it
 * with its `kehikot.find.result`; a host draws only the result for its latest `id`. An empty query
 * matches nothing and clears the marks. A module before 2.69.0 drops it unread (`HOST_MESSAGES`), so
 * a host that hears nothing back says the module cannot be searched. See `find.ts`.
 */
export declare const findSchema: z.ZodObject<{
    direction: z.ZodEnum<["first", "next", "prev", "close"]>;
    caseSensitive: z.ZodDefault<z.ZodBoolean>;
    wholeWord: z.ZodDefault<z.ZodBoolean>;
    type: z.ZodLiteral<"kehikot.find">;
    protocol: z.ZodNumber;
    id: z.ZodString;
    query: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.find";
    id: string;
    protocol: number;
    caseSensitive: boolean;
    wholeWord: boolean;
    query: string;
    direction: "next" | "first" | "prev" | "close";
}, {
    type: "kehikot.find";
    id: string;
    protocol: number;
    direction: "next" | "first" | "prev" | "close";
    caseSensitive?: boolean | undefined;
    wholeWord?: boolean | undefined;
    query?: string | undefined;
}>;
export type FindMessage = z.infer<typeof findSchema>;
/**
 * Module → host (2.69.0). What a search came to: `total` matches and the `current` one (1-based, 0
 * when there are none), or `unsupported: true` from a page that cannot search what it shows. `id`
 * is the `kehikot.find` it answers; a page that re-counts by itself (what it shows changed while the
 * bar is open) sends the id of the last one again. No answer to a `close`.
 */
export declare const findResultSchema: z.ZodEffects<z.ZodObject<{
    unsupported: z.ZodDefault<z.ZodBoolean>;
    total: z.ZodNumber;
    current: z.ZodNumber;
    type: z.ZodLiteral<"kehikot.find.result">;
    id: z.ZodString;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.find.result";
    id: string;
    total: number;
    unsupported: boolean;
    current: number;
}, {
    type: "kehikot.find.result";
    id: string;
    total: number;
    current: number;
    unsupported?: boolean | undefined;
}>, {
    type: "kehikot.find.result";
    id: string;
    total: number;
    unsupported: boolean;
    current: number;
}, {
    type: "kehikot.find.result";
    id: string;
    total: number;
    current: number;
    unsupported?: boolean | undefined;
}>;
export type FindResultMessage = z.infer<typeof findResultSchema>;
/** 2.69.0. What ⌘G and ⇧⌘G ask the host's bar for, beside opening it. */
export declare const FIND_STEPS: readonly ["next", "prev"];
export type FindStep = (typeof FIND_STEPS)[number];
/**
 * Module → host (2.69.0). The person pressed ⌘F inside the page: open the find bar for this
 * container, and put focus in it. `query` is the page's selected text when there is a short one on
 * one line, to search for; absent otherwise (the host keeps what the bar last held). `step` is ⌘G
 * (`next`) or ⇧⌘G (`prev`): open the bar if it is closed and move. Sent only to a host whose greeting
 * said `find: true`; a host before 2.69.0 drops it unread.
 */
export declare const findOpenSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.find.open">;
    query: z.ZodOptional<z.ZodString>;
    step: z.ZodOptional<z.ZodEnum<["next", "prev"]>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.find.open";
    step?: "next" | "prev" | undefined;
    query?: string | undefined;
}, {
    type: "kehikot.find.open";
    step?: "next" | "prev" | undefined;
    query?: string | undefined;
}>;
export type FindOpenMessage = z.infer<typeof findOpenSchema>;
/** 2.94.0. A point in a page, in CSS pixels from its top left; bounded, so a forged one is refused. */
export declare const pagePointSchema: z.ZodObject<{
    x: z.ZodNumber;
    y: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    x: number;
    y: number;
}, {
    x: number;
    y: number;
}>;
export type PagePoint = z.infer<typeof pagePointSchema>;
export declare const DRAG_PHASES: readonly ["start", "end"];
export type DragPhase = (typeof DRAG_PHASES)[number];
/**
 * Module → host (2.94.0). A file of the project dragged out of this page (`fileDrag.set`), told when
 * the drag starts and when it ends. On `end`, `at` is where the pointer was let go, in this page's
 * coordinates (it may be outside the page), and `dropped` whether something took the drop. `connect`
 * sends it by itself. A host hands a drop nothing took to the frame under `at` as `kehikot.drop`.
 */
export declare const dragSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.drag">;
    phase: z.ZodEnum<["start", "end"]>;
    file: z.ZodObject<{
        project: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
        path: z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>, string, string>;
        kind: z.ZodDefault<z.ZodEnum<["file", "folder"]>>;
    }, "strip", z.ZodTypeAny, {
        path: string;
        kind: "file" | "folder";
        project: string;
    }, {
        path: string;
        project: string;
        kind?: "file" | "folder" | undefined;
    }>;
    at: z.ZodOptional<z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        x: number;
        y: number;
    }, {
        x: number;
        y: number;
    }>>;
    dropped: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.drag";
    file: {
        path: string;
        kind: "file" | "folder";
        project: string;
    };
    phase: "start" | "end";
    dropped: boolean;
    at?: {
        x: number;
        y: number;
    } | undefined;
}, {
    type: "kehikot.drag";
    file: {
        path: string;
        project: string;
        kind?: "file" | "folder" | undefined;
    };
    phase: "start" | "end";
    at?: {
        x: number;
        y: number;
    } | undefined;
    dropped?: boolean | undefined;
}>;
export type DragMessage = z.infer<typeof dragSchema>;
/**
 * Host → module (2.94.0). A file another module's page was dragging was let go over this page, and
 * nothing took it there: `at` is where, in this page's coordinates. Only to a module whose manifest
 * says `opens: ['file']`. The file is the dragging page's claim; confine it as any path.
 */
export declare const dropSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.drop">;
    protocol: z.ZodNumber;
    file: z.ZodObject<{
        project: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
        path: z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>, string, string>;
        kind: z.ZodDefault<z.ZodEnum<["file", "folder"]>>;
    }, "strip", z.ZodTypeAny, {
        path: string;
        kind: "file" | "folder";
        project: string;
    }, {
        path: string;
        project: string;
        kind?: "file" | "folder" | undefined;
    }>;
    at: z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        x: number;
        y: number;
    }, {
        x: number;
        y: number;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.drop";
    at: {
        x: number;
        y: number;
    };
    file: {
        path: string;
        kind: "file" | "folder";
        project: string;
    };
    protocol: number;
}, {
    type: "kehikot.drop";
    at: {
        x: number;
        y: number;
    };
    file: {
        path: string;
        project: string;
        kind?: "file" | "folder" | undefined;
    };
    protocol: number;
}>;
export type DropMessage = z.infer<typeof dropSchema>;
/**
 * Host → module (2.196.0). Whether a reload of the page would lose anything. Asked at the moment it
 * matters and never kept: what a page said a minute ago is not what it holds now.
 */
export declare const unsavedSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.unsaved">;
    protocol: z.ZodNumber;
    id: z.ZodString;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.unsaved";
    id: string;
    protocol: number;
}, {
    type: "kehikot.unsaved";
    id: string;
    protocol: number;
}>;
export type UnsavedMessage = z.infer<typeof unsavedSchema>;
/**
 * Module → host (2.196.0). `unsaved: true` when a reload would lose something the person typed, chose
 * or has half done (an open dialog counts); `false` when it would not, because there is nothing or
 * because the page keeps it across a reload (`held`). A page that cannot tell sends nothing: no answer
 * is never read as `false`.
 */
export declare const unsavedResultSchema: z.ZodObject<{
    type: z.ZodLiteral<"kehikot.unsaved.result">;
    id: z.ZodString;
    unsaved: z.ZodBoolean;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.unsaved.result";
    id: string;
    unsaved: boolean;
}, {
    type: "kehikot.unsaved.result";
    id: string;
    unsaved: boolean;
}>;
export type UnsavedResultMessage = z.infer<typeof unsavedResultSchema>;
/**
 * Every message a host sends. A plain union, not a `discriminatedUnion`, because `responseSchema`
 * is itself a union on a different key and cannot be an option of one.
 */
export declare const hostMessageSchema: z.ZodUnion<[z.ZodObject<{
    type: z.ZodLiteral<"kehikot.hello">;
    protocol: z.ZodNumber;
    session: z.ZodString;
    context: z.ZodObject<{
        epic: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        scope: z.ZodCatch<z.ZodOptional<z.ZodEnum<["machine", "project", "epic", "part", "kehikko"]>>>;
        project: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        projectPath: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        projectId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        theme: z.ZodDefault<z.ZodEnum<["light", "dark"]>>;
        appearance: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            background: z.ZodCatch<z.ZodEnum<["card", "none"]>>;
        }, "strip", z.ZodTypeAny, {
            background: "none" | "card";
        }, {
            background?: unknown;
        }>>>;
        selection: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        passage: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodEffects<z.ZodObject<{
            path: z.ZodString;
            page: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            quoted: z.ZodDefault<z.ZodString>;
            section: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                title: z.ZodString;
                from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            }, "strip", z.ZodTypeAny, {
                title: string;
                to: number | null;
                from: number | null;
            }, {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            }>, {
                title: string;
                to: number | null;
                from: number | null;
            }, {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            }>, {
                title: string;
                to: number | null;
                from: number | null;
            }, {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            }>>>;
        }, "strip", z.ZodTypeAny, {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        }, {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        }>, {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        }, {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        }>, {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        }, {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        }>>>;
        location: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodObject<{
            intent: z.ZodCatch<z.ZodEnum<["show", "comment"]>>;
            by: z.ZodOptional<z.ZodString>;
            at: z.ZodOptional<z.ZodString>;
            change: z.ZodString;
            path: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
            line: z.ZodNumber;
            endLine: z.ZodOptional<z.ZodNumber>;
            side: z.ZodEnum<["new", "old"]>;
            commit: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            path: string;
            intent: "show" | "comment";
            change: string;
            line: number;
            side: "new" | "old";
            at?: string | undefined;
            by?: string | undefined;
            commit?: string | undefined;
            endLine?: number | undefined;
        }, {
            path: string;
            change: string;
            line: number;
            side: "new" | "old";
            at?: string | undefined;
            by?: string | undefined;
            intent?: unknown;
            commit?: string | undefined;
            endLine?: number | undefined;
        }>, {
            path: string;
            intent: "show" | "comment";
            change: string;
            line: number;
            side: "new" | "old";
            at?: string | undefined;
            by?: string | undefined;
            commit?: string | undefined;
            endLine?: number | undefined;
        }, {
            path: string;
            change: string;
            line: number;
            side: "new" | "old";
            at?: string | undefined;
            by?: string | undefined;
            intent?: unknown;
            commit?: string | undefined;
            endLine?: number | undefined;
        }>>>;
        address: z.ZodDefault<z.ZodNullable<z.ZodObject<{
            url: z.ZodEffects<z.ZodString, string, string>;
            title: z.ZodOptional<z.ZodString>;
            intent: z.ZodCatch<z.ZodEnum<["show"]>>;
            slot: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            by: z.ZodOptional<z.ZodString>;
            agent: z.ZodOptional<z.ZodLiteral<true>>;
            at: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            url: string;
            intent: "show";
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            slot?: string | undefined;
            agent?: true | undefined;
        }, {
            url: string;
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            intent?: unknown;
            slot?: unknown;
            agent?: true | undefined;
        }>>>;
        addresses: z.ZodDefault<z.ZodCatch<z.ZodArray<z.ZodObject<{
            url: z.ZodEffects<z.ZodString, string, string>;
            title: z.ZodOptional<z.ZodString>;
            intent: z.ZodCatch<z.ZodEnum<["show"]>>;
            slot: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            by: z.ZodOptional<z.ZodString>;
            agent: z.ZodOptional<z.ZodLiteral<true>>;
            at: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            url: string;
            intent: "show";
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            slot?: string | undefined;
            agent?: true | undefined;
        }, {
            url: string;
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            intent?: unknown;
            slot?: unknown;
            agent?: true | undefined;
        }>, "many">>>;
        show: z.ZodDefault<z.ZodNullable<z.ZodObject<{
            subject: z.ZodString;
            id: z.ZodString;
        } & {
            by: z.ZodOptional<z.ZodString>;
            at: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            subject: string;
            at?: string | undefined;
            by?: string | undefined;
        }, {
            id: string;
            subject: string;
            at?: string | undefined;
            by?: string | undefined;
        }>>>;
        pinned: z.ZodDefault<z.ZodBoolean>;
        prompt: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        kehikko: z.ZodDefault<z.ZodNullable<z.ZodObject<{
            id: z.ZodNumber;
            name: z.ZodString;
            key: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            id: number;
            key?: string | undefined;
        }, {
            name: string;
            id: number;
            key?: string | undefined;
        }>>>;
        instance: z.ZodCatch<z.ZodOptional<z.ZodEffects<z.ZodObject<{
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
        }>>>;
        filters: z.ZodDefault<z.ZodEffects<z.ZodRecord<z.ZodEffects<z.ZodString, string, string>, z.ZodUnion<[z.ZodString, z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">, string[], string[]>]>>, Record<string, string | string[]>, Record<string, string | string[]>>>;
        kept: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        containers: z.ZodDefault<z.ZodArray<z.ZodObject<{
            module: z.ZodString;
            selected: z.ZodDefault<z.ZodBoolean>;
            folded: z.ZodOptional<z.ZodBoolean>;
            showing: z.ZodDefault<z.ZodObject<{
                refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
                documents: z.ZodDefault<z.ZodArray<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                    path: z.ZodString;
                    page: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                    from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                    to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                    quoted: z.ZodDefault<z.ZodString>;
                    section: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                        title: z.ZodString;
                        from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                        to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                    }, "strip", z.ZodTypeAny, {
                        title: string;
                        to: number | null;
                        from: number | null;
                    }, {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    }>, {
                        title: string;
                        to: number | null;
                        from: number | null;
                    }, {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    }>, {
                        title: string;
                        to: number | null;
                        from: number | null;
                    }, {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    }>>>;
                }, "strip", z.ZodTypeAny, {
                    path: string;
                    to: number | null;
                    from: number | null;
                    page: number | null;
                    quoted: string;
                    section: {
                        title: string;
                        to: number | null;
                        from: number | null;
                    } | null;
                }, {
                    path: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                    page?: number | null | undefined;
                    quoted?: string | undefined;
                    section?: {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    } | null | undefined;
                }>, {
                    path: string;
                    to: number | null;
                    from: number | null;
                    page: number | null;
                    quoted: string;
                    section: {
                        title: string;
                        to: number | null;
                        from: number | null;
                    } | null;
                }, {
                    path: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                    page?: number | null | undefined;
                    quoted?: string | undefined;
                    section?: {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    } | null | undefined;
                }>, {
                    path: string;
                    to: number | null;
                    from: number | null;
                    page: number | null;
                    quoted: string;
                    section: {
                        title: string;
                        to: number | null;
                        from: number | null;
                    } | null;
                }, {
                    path: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                    page?: number | null | undefined;
                    quoted?: string | undefined;
                    section?: {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    } | null | undefined;
                }>, "many">>;
            }, "strip", z.ZodTypeAny, {
                refs: string[];
                documents: {
                    path: string;
                    to: number | null;
                    from: number | null;
                    page: number | null;
                    quoted: string;
                    section: {
                        title: string;
                        to: number | null;
                        from: number | null;
                    } | null;
                }[];
            }, {
                refs?: string[] | undefined;
                documents?: {
                    path: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                    page?: number | null | undefined;
                    quoted?: string | undefined;
                    section?: {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    } | null | undefined;
                }[] | undefined;
            }>>;
        }, "strip", z.ZodTypeAny, {
            module: string;
            selected: boolean;
            showing: {
                refs: string[];
                documents: {
                    path: string;
                    to: number | null;
                    from: number | null;
                    page: number | null;
                    quoted: string;
                    section: {
                        title: string;
                        to: number | null;
                        from: number | null;
                    } | null;
                }[];
            };
            folded?: boolean | undefined;
        }, {
            module: string;
            selected?: boolean | undefined;
            folded?: boolean | undefined;
            showing?: {
                refs?: string[] | undefined;
                documents?: {
                    path: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                    page?: number | null | undefined;
                    quoted?: string | undefined;
                    section?: {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    } | null | undefined;
                }[] | undefined;
            } | undefined;
        }>, "many">>;
        dispositions: z.ZodDefault<z.ZodArray<z.ZodObject<{
            ref: z.ZodString;
            value: z.ZodEnum<["done", "wont-do", "duplicate", "superseded"]>;
            target: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            note: z.ZodDefault<z.ZodString>;
            by: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            value: "done" | "wont-do" | "duplicate" | "superseded";
            at: string | null;
            by: string | null;
            ref: string;
            note: string;
            target: string | null;
        }, {
            value: "done" | "wont-do" | "duplicate" | "superseded";
            ref: string;
            at?: string | null | undefined;
            by?: string | null | undefined;
            note?: string | undefined;
            target?: string | null | undefined;
        }>, "many">>;
        tracker: z.ZodDefault<z.ZodObject<{
            at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            refreshing: z.ZodDefault<z.ZodBoolean>;
            changedAt: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
        }, "strip", z.ZodTypeAny, {
            at: string | null;
            refreshing: boolean;
            changedAt?: string | null | undefined;
        }, {
            at?: string | null | undefined;
            refreshing?: boolean | undefined;
            changedAt?: unknown;
        }>>;
        content: z.ZodDefault<z.ZodArray<z.ZodObject<{
            source: z.ZodString;
            epic: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            at: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            at: string;
            epic: string | null;
            source: string;
        }, {
            at: string;
            source: string;
            epic?: string | null | undefined;
        }>, "many">>;
        parts: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            heading: z.ZodDefault<z.ZodString>;
            refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
            picked: z.ZodDefault<z.ZodBoolean>;
            files: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
            documents: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            picked: boolean;
            heading: string;
            refs: string[];
            files?: string[] | undefined;
            documents?: string[] | undefined;
        }, {
            id: string;
            picked?: boolean | undefined;
            heading?: string | undefined;
            refs?: string[] | undefined;
            files?: string[] | undefined;
            documents?: string[] | undefined;
        }>, "many">>;
        space: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodObject<{
            id: z.ZodString;
            path: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodCatch<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                name: string;
                id: string;
            }, {
                id: string;
                name?: unknown;
            }>, "many">;
            picked: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
            branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            path: {
                name: string;
                id: string;
            }[];
            id: string;
            picked: string[];
            branch?: string | undefined;
        }, {
            path: {
                id: string;
                name?: unknown;
            }[];
            id: string;
            picked?: string[] | undefined;
            branch?: unknown;
        }>, {
            path: {
                name: string;
                id: string;
            }[];
            id: string;
            picked: string[];
            branch?: string | undefined;
        }, {
            path: {
                id: string;
                name?: unknown;
            }[];
            id: string;
            picked?: string[] | undefined;
            branch?: unknown;
        }>>>;
        storage: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodEnum<["tree"]>>>>;
        agent: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodObject<{
            name: z.ZodString;
            skillPrefix: z.ZodCatch<z.ZodOptional<z.ZodEnum<["/", "$"]>>>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            skillPrefix?: "/" | "$" | undefined;
        }, {
            name: string;
            skillPrefix?: unknown;
        }>>>>;
        agentRole: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodEnum<["primary", "secondary", "tertiary"]>>>>;
    }, "strip", z.ZodTypeAny, {
        space: {
            path: {
                name: string;
                id: string;
            }[];
            id: string;
            picked: string[];
            branch?: string | undefined;
        } | null;
        epic: string | null;
        parts: {
            id: string;
            picked: boolean;
            heading: string;
            refs: string[];
            files?: string[] | undefined;
            documents?: string[] | undefined;
        }[];
        kehikko: {
            name: string;
            id: number;
            key?: string | undefined;
        } | null;
        projectId: string | null;
        projectPath: string | null;
        project: string | null;
        show: {
            id: string;
            subject: string;
            at?: string | undefined;
            by?: string | undefined;
        } | null;
        address: {
            url: string;
            intent: "show";
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            slot?: string | undefined;
            agent?: true | undefined;
        } | null;
        tracker: {
            at: string | null;
            refreshing: boolean;
            changedAt?: string | null | undefined;
        };
        theme: "light" | "dark";
        selection: string[];
        passage: {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        } | null;
        location: {
            path: string;
            intent: "show" | "comment";
            change: string;
            line: number;
            side: "new" | "old";
            at?: string | undefined;
            by?: string | undefined;
            commit?: string | undefined;
            endLine?: number | undefined;
        } | null;
        addresses: {
            url: string;
            intent: "show";
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            slot?: string | undefined;
            agent?: true | undefined;
        }[];
        pinned: boolean;
        prompt: string | null;
        filters: Record<string, string | string[]>;
        containers: {
            module: string;
            selected: boolean;
            showing: {
                refs: string[];
                documents: {
                    path: string;
                    to: number | null;
                    from: number | null;
                    page: number | null;
                    quoted: string;
                    section: {
                        title: string;
                        to: number | null;
                        from: number | null;
                    } | null;
                }[];
            };
            folded?: boolean | undefined;
        }[];
        dispositions: {
            value: "done" | "wont-do" | "duplicate" | "superseded";
            at: string | null;
            by: string | null;
            ref: string;
            note: string;
            target: string | null;
        }[];
        content: {
            at: string;
            epic: string | null;
            source: string;
        }[];
        agent?: {
            name: string;
            skillPrefix?: "/" | "$" | undefined;
        } | null | undefined;
        instance?: {
            space: string[];
            key: string;
            module: string;
        } | undefined;
        scope?: "epic" | "kehikko" | "part" | "project" | "machine" | undefined;
        appearance?: {
            background: "none" | "card";
        } | undefined;
        kept?: string | null | undefined;
        storage?: "tree" | null | undefined;
        agentRole?: "primary" | "secondary" | "tertiary" | null | undefined;
    }, {
        space?: {
            path: {
                id: string;
                name?: unknown;
            }[];
            id: string;
            picked?: string[] | undefined;
            branch?: unknown;
        } | null | undefined;
        epic?: string | null | undefined;
        parts?: {
            id: string;
            picked?: boolean | undefined;
            heading?: string | undefined;
            refs?: string[] | undefined;
            files?: string[] | undefined;
            documents?: string[] | undefined;
        }[] | undefined;
        kehikko?: {
            name: string;
            id: number;
            key?: string | undefined;
        } | null | undefined;
        projectId?: string | null | undefined;
        projectPath?: string | null | undefined;
        project?: string | null | undefined;
        show?: {
            id: string;
            subject: string;
            at?: string | undefined;
            by?: string | undefined;
        } | null | undefined;
        agent?: unknown;
        instance?: unknown;
        scope?: unknown;
        address?: {
            url: string;
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            intent?: unknown;
            slot?: unknown;
            agent?: true | undefined;
        } | null | undefined;
        tracker?: {
            at?: string | null | undefined;
            refreshing?: boolean | undefined;
            changedAt?: unknown;
        } | undefined;
        theme?: "light" | "dark" | undefined;
        appearance?: unknown;
        selection?: string[] | undefined;
        passage?: {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        } | null | undefined;
        location?: {
            path: string;
            change: string;
            line: number;
            side: "new" | "old";
            at?: string | undefined;
            by?: string | undefined;
            intent?: unknown;
            commit?: string | undefined;
            endLine?: number | undefined;
        } | null | undefined;
        addresses?: unknown;
        pinned?: boolean | undefined;
        prompt?: string | null | undefined;
        filters?: Record<string, string | string[]> | undefined;
        kept?: string | null | undefined;
        containers?: {
            module: string;
            selected?: boolean | undefined;
            folded?: boolean | undefined;
            showing?: {
                refs?: string[] | undefined;
                documents?: {
                    path: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                    page?: number | null | undefined;
                    quoted?: string | undefined;
                    section?: {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    } | null | undefined;
                }[] | undefined;
            } | undefined;
        }[] | undefined;
        dispositions?: {
            value: "done" | "wont-do" | "duplicate" | "superseded";
            ref: string;
            at?: string | null | undefined;
            by?: string | null | undefined;
            note?: string | undefined;
            target?: string | null | undefined;
        }[] | undefined;
        content?: {
            at: string;
            source: string;
            epic?: string | null | undefined;
        }[] | undefined;
        storage?: unknown;
        agentRole?: unknown;
    }>;
    /**
     * Whatever this module last asked the host to keep for it (`state.set`), verbatim and opaque. This
     * module's alone, which is why it is not in the context. `null` when the host keeps nothing for it.
     */
    state: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    /**
     * 1.4.0. The methods this host will answer for THIS module: spoken by the protocol, kept by the
     * host and granted by the manifest's `declares.uses`. Absent from a host before 1.4.0, which is
     * "unknown", not "none": ask and be refused, as before. An empty list is a host that answers
     * nothing for this module. Order carries no meaning; names are not checked against `METHODS`.
     *
     * FROZEN since 2.118.0: a host says here only the names in `ANSWERS_METHODS`, and the rest in
     * `answersMore` (`splitAnswers`). A module before 2.118.0 refuses the whole greeting over a 65th name.
     */
    answers: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    /**
     * 2.118.0. The methods newer than 2.117.0 this host answers for this module, beside `answers`. Never
     * costs the greeting (`answersMoreSchema`). Absent: none. Read both with `readAnswers`.
     */
    answersMore: z.ZodEffects<z.ZodUnknown, string[] | undefined, unknown>;
    /**
     * 1.4.0. Whether this host draws the module's declared header (`kehikot.header`) in its own menus.
     * Absent from a host before 1.4.0: unknown. `false` is a host that does not, so the module keeps
     * its own control. See docs/header.md.
     */
    header: z.ZodOptional<z.ZodBoolean>;
    /**
     * 2.38.0. Whether this host draws the module's declared footer (`kehikot.footer`) as a row at the
     * bottom of its container. Absent from a host before 2.38.0: it does not, so a module keeps
     * drawing its own footer. See docs/footer.md.
     */
    footer: z.ZodOptional<z.ZodBoolean>;
    /**
     * 2.40.0. The acts this host carries out itself for a run, in the person's click (`RUN_CARRIES`:
     * `copy`, `open`). Absent from a host before 2.40.0, which carries out none: a module then does the
     * act in its own page, where it has the person's click. Names a host does not know are kept.
     */
    carries: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    /**
     * 2.46.0. The footer item kinds this host draws (`FOOTER_KINDS`), when it draws a footer at all.
     * Absent from a host before 2.46.0, which draws the 2.38.0 kinds (`FOOTER_KINDS_2_38`) and refuses
     * a footer naming any other: declare a field (`input`) only when this names it. `footerDraws` is
     * the rule. Names a host does not know are kept.
     */
    footerKinds: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    /**
     * 2.49.0. Whether this host wants to hear the person's presses inside the page (`kehikot.pointer`).
     * Absent from a host before 2.49.0: it does not, and nothing is sent. `connect` sends them for a
     * page by itself when this is `true`; a hand-rolled page may.
     */
    pointer: z.ZodOptional<z.ZodBoolean>;
    /**
     * 2.69.0. Whether this host draws a find bar for this module (`kehikot.find`). Absent from a host
     * before 2.69.0: it does not, so a page leaves ⌘F alone (a browser's own find may answer it).
     * `connect` catches ⌘F and ⌘G inside the page, and searches it, only when this is `true`.
     */
    find: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.hello";
    session: string;
    state: string | null;
    protocol: number;
    context: {
        space: {
            path: {
                name: string;
                id: string;
            }[];
            id: string;
            picked: string[];
            branch?: string | undefined;
        } | null;
        epic: string | null;
        parts: {
            id: string;
            picked: boolean;
            heading: string;
            refs: string[];
            files?: string[] | undefined;
            documents?: string[] | undefined;
        }[];
        kehikko: {
            name: string;
            id: number;
            key?: string | undefined;
        } | null;
        projectId: string | null;
        projectPath: string | null;
        project: string | null;
        show: {
            id: string;
            subject: string;
            at?: string | undefined;
            by?: string | undefined;
        } | null;
        address: {
            url: string;
            intent: "show";
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            slot?: string | undefined;
            agent?: true | undefined;
        } | null;
        tracker: {
            at: string | null;
            refreshing: boolean;
            changedAt?: string | null | undefined;
        };
        theme: "light" | "dark";
        selection: string[];
        passage: {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        } | null;
        location: {
            path: string;
            intent: "show" | "comment";
            change: string;
            line: number;
            side: "new" | "old";
            at?: string | undefined;
            by?: string | undefined;
            commit?: string | undefined;
            endLine?: number | undefined;
        } | null;
        addresses: {
            url: string;
            intent: "show";
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            slot?: string | undefined;
            agent?: true | undefined;
        }[];
        pinned: boolean;
        prompt: string | null;
        filters: Record<string, string | string[]>;
        containers: {
            module: string;
            selected: boolean;
            showing: {
                refs: string[];
                documents: {
                    path: string;
                    to: number | null;
                    from: number | null;
                    page: number | null;
                    quoted: string;
                    section: {
                        title: string;
                        to: number | null;
                        from: number | null;
                    } | null;
                }[];
            };
            folded?: boolean | undefined;
        }[];
        dispositions: {
            value: "done" | "wont-do" | "duplicate" | "superseded";
            at: string | null;
            by: string | null;
            ref: string;
            note: string;
            target: string | null;
        }[];
        content: {
            at: string;
            epic: string | null;
            source: string;
        }[];
        agent?: {
            name: string;
            skillPrefix?: "/" | "$" | undefined;
        } | null | undefined;
        instance?: {
            space: string[];
            key: string;
            module: string;
        } | undefined;
        scope?: "epic" | "kehikko" | "part" | "project" | "machine" | undefined;
        appearance?: {
            background: "none" | "card";
        } | undefined;
        kept?: string | null | undefined;
        storage?: "tree" | null | undefined;
        agentRole?: "primary" | "secondary" | "tertiary" | null | undefined;
    };
    find?: boolean | undefined;
    answers?: string[] | undefined;
    answersMore?: string[] | undefined;
    header?: boolean | undefined;
    footer?: boolean | undefined;
    carries?: string[] | undefined;
    footerKinds?: string[] | undefined;
    pointer?: boolean | undefined;
}, {
    type: "kehikot.hello";
    session: string;
    protocol: number;
    context: {
        space?: {
            path: {
                id: string;
                name?: unknown;
            }[];
            id: string;
            picked?: string[] | undefined;
            branch?: unknown;
        } | null | undefined;
        epic?: string | null | undefined;
        parts?: {
            id: string;
            picked?: boolean | undefined;
            heading?: string | undefined;
            refs?: string[] | undefined;
            files?: string[] | undefined;
            documents?: string[] | undefined;
        }[] | undefined;
        kehikko?: {
            name: string;
            id: number;
            key?: string | undefined;
        } | null | undefined;
        projectId?: string | null | undefined;
        projectPath?: string | null | undefined;
        project?: string | null | undefined;
        show?: {
            id: string;
            subject: string;
            at?: string | undefined;
            by?: string | undefined;
        } | null | undefined;
        agent?: unknown;
        instance?: unknown;
        scope?: unknown;
        address?: {
            url: string;
            at?: string | undefined;
            by?: string | undefined;
            title?: string | undefined;
            intent?: unknown;
            slot?: unknown;
            agent?: true | undefined;
        } | null | undefined;
        tracker?: {
            at?: string | null | undefined;
            refreshing?: boolean | undefined;
            changedAt?: unknown;
        } | undefined;
        theme?: "light" | "dark" | undefined;
        appearance?: unknown;
        selection?: string[] | undefined;
        passage?: {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        } | null | undefined;
        location?: {
            path: string;
            change: string;
            line: number;
            side: "new" | "old";
            at?: string | undefined;
            by?: string | undefined;
            intent?: unknown;
            commit?: string | undefined;
            endLine?: number | undefined;
        } | null | undefined;
        addresses?: unknown;
        pinned?: boolean | undefined;
        prompt?: string | null | undefined;
        filters?: Record<string, string | string[]> | undefined;
        kept?: string | null | undefined;
        containers?: {
            module: string;
            selected?: boolean | undefined;
            folded?: boolean | undefined;
            showing?: {
                refs?: string[] | undefined;
                documents?: {
                    path: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                    page?: number | null | undefined;
                    quoted?: string | undefined;
                    section?: {
                        title: string;
                        to?: number | null | undefined;
                        from?: number | null | undefined;
                    } | null | undefined;
                }[] | undefined;
            } | undefined;
        }[] | undefined;
        dispositions?: {
            value: "done" | "wont-do" | "duplicate" | "superseded";
            ref: string;
            at?: string | null | undefined;
            by?: string | null | undefined;
            note?: string | undefined;
            target?: string | null | undefined;
        }[] | undefined;
        content?: {
            at: string;
            source: string;
            epic?: string | null | undefined;
        }[] | undefined;
        storage?: unknown;
        agentRole?: unknown;
    };
    find?: boolean | undefined;
    answers?: string[] | undefined;
    state?: string | null | undefined;
    answersMore?: unknown;
    header?: boolean | undefined;
    footer?: boolean | undefined;
    carries?: string[] | undefined;
    footerKinds?: string[] | undefined;
    pointer?: boolean | undefined;
}>, z.ZodObject<{
    epic: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    scope: z.ZodCatch<z.ZodOptional<z.ZodEnum<["machine", "project", "epic", "part", "kehikko"]>>>;
    project: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    projectPath: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    projectId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    theme: z.ZodDefault<z.ZodEnum<["light", "dark"]>>;
    appearance: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        background: z.ZodCatch<z.ZodEnum<["card", "none"]>>;
    }, "strip", z.ZodTypeAny, {
        background: "none" | "card";
    }, {
        background?: unknown;
    }>>>;
    selection: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    passage: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodEffects<z.ZodObject<{
        path: z.ZodString;
        page: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
        from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
        to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
        quoted: z.ZodDefault<z.ZodString>;
        section: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodEffects<z.ZodObject<{
            title: z.ZodString;
            from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
        }, "strip", z.ZodTypeAny, {
            title: string;
            to: number | null;
            from: number | null;
        }, {
            title: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
        }>, {
            title: string;
            to: number | null;
            from: number | null;
        }, {
            title: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
        }>, {
            title: string;
            to: number | null;
            from: number | null;
        }, {
            title: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
        }>>>;
    }, "strip", z.ZodTypeAny, {
        path: string;
        to: number | null;
        from: number | null;
        page: number | null;
        quoted: string;
        section: {
            title: string;
            to: number | null;
            from: number | null;
        } | null;
    }, {
        path: string;
        to?: number | null | undefined;
        from?: number | null | undefined;
        page?: number | null | undefined;
        quoted?: string | undefined;
        section?: {
            title: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
        } | null | undefined;
    }>, {
        path: string;
        to: number | null;
        from: number | null;
        page: number | null;
        quoted: string;
        section: {
            title: string;
            to: number | null;
            from: number | null;
        } | null;
    }, {
        path: string;
        to?: number | null | undefined;
        from?: number | null | undefined;
        page?: number | null | undefined;
        quoted?: string | undefined;
        section?: {
            title: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
        } | null | undefined;
    }>, {
        path: string;
        to: number | null;
        from: number | null;
        page: number | null;
        quoted: string;
        section: {
            title: string;
            to: number | null;
            from: number | null;
        } | null;
    }, {
        path: string;
        to?: number | null | undefined;
        from?: number | null | undefined;
        page?: number | null | undefined;
        quoted?: string | undefined;
        section?: {
            title: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
        } | null | undefined;
    }>>>;
    location: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodObject<{
        intent: z.ZodCatch<z.ZodEnum<["show", "comment"]>>;
        by: z.ZodOptional<z.ZodString>;
        at: z.ZodOptional<z.ZodString>;
        change: z.ZodString;
        path: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
        line: z.ZodNumber;
        endLine: z.ZodOptional<z.ZodNumber>;
        side: z.ZodEnum<["new", "old"]>;
        commit: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        path: string;
        intent: "show" | "comment";
        change: string;
        line: number;
        side: "new" | "old";
        at?: string | undefined;
        by?: string | undefined;
        commit?: string | undefined;
        endLine?: number | undefined;
    }, {
        path: string;
        change: string;
        line: number;
        side: "new" | "old";
        at?: string | undefined;
        by?: string | undefined;
        intent?: unknown;
        commit?: string | undefined;
        endLine?: number | undefined;
    }>, {
        path: string;
        intent: "show" | "comment";
        change: string;
        line: number;
        side: "new" | "old";
        at?: string | undefined;
        by?: string | undefined;
        commit?: string | undefined;
        endLine?: number | undefined;
    }, {
        path: string;
        change: string;
        line: number;
        side: "new" | "old";
        at?: string | undefined;
        by?: string | undefined;
        intent?: unknown;
        commit?: string | undefined;
        endLine?: number | undefined;
    }>>>;
    address: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        url: z.ZodEffects<z.ZodString, string, string>;
        title: z.ZodOptional<z.ZodString>;
        intent: z.ZodCatch<z.ZodEnum<["show"]>>;
        slot: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        by: z.ZodOptional<z.ZodString>;
        agent: z.ZodOptional<z.ZodLiteral<true>>;
        at: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        url: string;
        intent: "show";
        at?: string | undefined;
        by?: string | undefined;
        title?: string | undefined;
        slot?: string | undefined;
        agent?: true | undefined;
    }, {
        url: string;
        at?: string | undefined;
        by?: string | undefined;
        title?: string | undefined;
        intent?: unknown;
        slot?: unknown;
        agent?: true | undefined;
    }>>>;
    addresses: z.ZodDefault<z.ZodCatch<z.ZodArray<z.ZodObject<{
        url: z.ZodEffects<z.ZodString, string, string>;
        title: z.ZodOptional<z.ZodString>;
        intent: z.ZodCatch<z.ZodEnum<["show"]>>;
        slot: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        by: z.ZodOptional<z.ZodString>;
        agent: z.ZodOptional<z.ZodLiteral<true>>;
        at: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        url: string;
        intent: "show";
        at?: string | undefined;
        by?: string | undefined;
        title?: string | undefined;
        slot?: string | undefined;
        agent?: true | undefined;
    }, {
        url: string;
        at?: string | undefined;
        by?: string | undefined;
        title?: string | undefined;
        intent?: unknown;
        slot?: unknown;
        agent?: true | undefined;
    }>, "many">>>;
    show: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        subject: z.ZodString;
        id: z.ZodString;
    } & {
        by: z.ZodOptional<z.ZodString>;
        at: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        subject: string;
        at?: string | undefined;
        by?: string | undefined;
    }, {
        id: string;
        subject: string;
        at?: string | undefined;
        by?: string | undefined;
    }>>>;
    pinned: z.ZodDefault<z.ZodBoolean>;
    prompt: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    kehikko: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        id: z.ZodNumber;
        name: z.ZodString;
        key: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        id: number;
        key?: string | undefined;
    }, {
        name: string;
        id: number;
        key?: string | undefined;
    }>>>;
    instance: z.ZodCatch<z.ZodOptional<z.ZodEffects<z.ZodObject<{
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
    }>>>;
    filters: z.ZodDefault<z.ZodEffects<z.ZodRecord<z.ZodEffects<z.ZodString, string, string>, z.ZodUnion<[z.ZodString, z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">, string[], string[]>]>>, Record<string, string | string[]>, Record<string, string | string[]>>>;
    kept: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    containers: z.ZodDefault<z.ZodArray<z.ZodObject<{
        module: z.ZodString;
        selected: z.ZodDefault<z.ZodBoolean>;
        folded: z.ZodOptional<z.ZodBoolean>;
        showing: z.ZodDefault<z.ZodObject<{
            refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
            documents: z.ZodDefault<z.ZodArray<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                path: z.ZodString;
                page: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                quoted: z.ZodDefault<z.ZodString>;
                section: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                    title: z.ZodString;
                    from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                    to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                }, "strip", z.ZodTypeAny, {
                    title: string;
                    to: number | null;
                    from: number | null;
                }, {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                }>, {
                    title: string;
                    to: number | null;
                    from: number | null;
                }, {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                }>, {
                    title: string;
                    to: number | null;
                    from: number | null;
                }, {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                }>>>;
            }, "strip", z.ZodTypeAny, {
                path: string;
                to: number | null;
                from: number | null;
                page: number | null;
                quoted: string;
                section: {
                    title: string;
                    to: number | null;
                    from: number | null;
                } | null;
            }, {
                path: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
                page?: number | null | undefined;
                quoted?: string | undefined;
                section?: {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                } | null | undefined;
            }>, {
                path: string;
                to: number | null;
                from: number | null;
                page: number | null;
                quoted: string;
                section: {
                    title: string;
                    to: number | null;
                    from: number | null;
                } | null;
            }, {
                path: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
                page?: number | null | undefined;
                quoted?: string | undefined;
                section?: {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                } | null | undefined;
            }>, {
                path: string;
                to: number | null;
                from: number | null;
                page: number | null;
                quoted: string;
                section: {
                    title: string;
                    to: number | null;
                    from: number | null;
                } | null;
            }, {
                path: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
                page?: number | null | undefined;
                quoted?: string | undefined;
                section?: {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                } | null | undefined;
            }>, "many">>;
        }, "strip", z.ZodTypeAny, {
            refs: string[];
            documents: {
                path: string;
                to: number | null;
                from: number | null;
                page: number | null;
                quoted: string;
                section: {
                    title: string;
                    to: number | null;
                    from: number | null;
                } | null;
            }[];
        }, {
            refs?: string[] | undefined;
            documents?: {
                path: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
                page?: number | null | undefined;
                quoted?: string | undefined;
                section?: {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                } | null | undefined;
            }[] | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        module: string;
        selected: boolean;
        showing: {
            refs: string[];
            documents: {
                path: string;
                to: number | null;
                from: number | null;
                page: number | null;
                quoted: string;
                section: {
                    title: string;
                    to: number | null;
                    from: number | null;
                } | null;
            }[];
        };
        folded?: boolean | undefined;
    }, {
        module: string;
        selected?: boolean | undefined;
        folded?: boolean | undefined;
        showing?: {
            refs?: string[] | undefined;
            documents?: {
                path: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
                page?: number | null | undefined;
                quoted?: string | undefined;
                section?: {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                } | null | undefined;
            }[] | undefined;
        } | undefined;
    }>, "many">>;
    dispositions: z.ZodDefault<z.ZodArray<z.ZodObject<{
        ref: z.ZodString;
        value: z.ZodEnum<["done", "wont-do", "duplicate", "superseded"]>;
        target: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        note: z.ZodDefault<z.ZodString>;
        by: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        value: "done" | "wont-do" | "duplicate" | "superseded";
        at: string | null;
        by: string | null;
        ref: string;
        note: string;
        target: string | null;
    }, {
        value: "done" | "wont-do" | "duplicate" | "superseded";
        ref: string;
        at?: string | null | undefined;
        by?: string | null | undefined;
        note?: string | undefined;
        target?: string | null | undefined;
    }>, "many">>;
    tracker: z.ZodDefault<z.ZodObject<{
        at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        refreshing: z.ZodDefault<z.ZodBoolean>;
        changedAt: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    }, "strip", z.ZodTypeAny, {
        at: string | null;
        refreshing: boolean;
        changedAt?: string | null | undefined;
    }, {
        at?: string | null | undefined;
        refreshing?: boolean | undefined;
        changedAt?: unknown;
    }>>;
    content: z.ZodDefault<z.ZodArray<z.ZodObject<{
        source: z.ZodString;
        epic: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        at: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        at: string;
        epic: string | null;
        source: string;
    }, {
        at: string;
        source: string;
        epic?: string | null | undefined;
    }>, "many">>;
    parts: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        heading: z.ZodDefault<z.ZodString>;
        refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        picked: z.ZodDefault<z.ZodBoolean>;
        files: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
        documents: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        picked: boolean;
        heading: string;
        refs: string[];
        files?: string[] | undefined;
        documents?: string[] | undefined;
    }, {
        id: string;
        picked?: boolean | undefined;
        heading?: string | undefined;
        refs?: string[] | undefined;
        files?: string[] | undefined;
        documents?: string[] | undefined;
    }>, "many">>;
    space: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodObject<{
        id: z.ZodString;
        path: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodCatch<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            id: string;
        }, {
            id: string;
            name?: unknown;
        }>, "many">;
        picked: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        path: {
            name: string;
            id: string;
        }[];
        id: string;
        picked: string[];
        branch?: string | undefined;
    }, {
        path: {
            id: string;
            name?: unknown;
        }[];
        id: string;
        picked?: string[] | undefined;
        branch?: unknown;
    }>, {
        path: {
            name: string;
            id: string;
        }[];
        id: string;
        picked: string[];
        branch?: string | undefined;
    }, {
        path: {
            id: string;
            name?: unknown;
        }[];
        id: string;
        picked?: string[] | undefined;
        branch?: unknown;
    }>>>;
    storage: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodEnum<["tree"]>>>>;
    agent: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodObject<{
        name: z.ZodString;
        skillPrefix: z.ZodCatch<z.ZodOptional<z.ZodEnum<["/", "$"]>>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        skillPrefix?: "/" | "$" | undefined;
    }, {
        name: string;
        skillPrefix?: unknown;
    }>>>>;
    agentRole: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodEnum<["primary", "secondary", "tertiary"]>>>>;
} & {
    type: z.ZodLiteral<"kehikot.context">;
    protocol: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.context";
    space: {
        path: {
            name: string;
            id: string;
        }[];
        id: string;
        picked: string[];
        branch?: string | undefined;
    } | null;
    epic: string | null;
    parts: {
        id: string;
        picked: boolean;
        heading: string;
        refs: string[];
        files?: string[] | undefined;
        documents?: string[] | undefined;
    }[];
    kehikko: {
        name: string;
        id: number;
        key?: string | undefined;
    } | null;
    projectId: string | null;
    projectPath: string | null;
    project: string | null;
    show: {
        id: string;
        subject: string;
        at?: string | undefined;
        by?: string | undefined;
    } | null;
    address: {
        url: string;
        intent: "show";
        at?: string | undefined;
        by?: string | undefined;
        title?: string | undefined;
        slot?: string | undefined;
        agent?: true | undefined;
    } | null;
    tracker: {
        at: string | null;
        refreshing: boolean;
        changedAt?: string | null | undefined;
    };
    theme: "light" | "dark";
    protocol: number;
    selection: string[];
    passage: {
        path: string;
        to: number | null;
        from: number | null;
        page: number | null;
        quoted: string;
        section: {
            title: string;
            to: number | null;
            from: number | null;
        } | null;
    } | null;
    location: {
        path: string;
        intent: "show" | "comment";
        change: string;
        line: number;
        side: "new" | "old";
        at?: string | undefined;
        by?: string | undefined;
        commit?: string | undefined;
        endLine?: number | undefined;
    } | null;
    addresses: {
        url: string;
        intent: "show";
        at?: string | undefined;
        by?: string | undefined;
        title?: string | undefined;
        slot?: string | undefined;
        agent?: true | undefined;
    }[];
    pinned: boolean;
    prompt: string | null;
    filters: Record<string, string | string[]>;
    containers: {
        module: string;
        selected: boolean;
        showing: {
            refs: string[];
            documents: {
                path: string;
                to: number | null;
                from: number | null;
                page: number | null;
                quoted: string;
                section: {
                    title: string;
                    to: number | null;
                    from: number | null;
                } | null;
            }[];
        };
        folded?: boolean | undefined;
    }[];
    dispositions: {
        value: "done" | "wont-do" | "duplicate" | "superseded";
        at: string | null;
        by: string | null;
        ref: string;
        note: string;
        target: string | null;
    }[];
    content: {
        at: string;
        epic: string | null;
        source: string;
    }[];
    agent?: {
        name: string;
        skillPrefix?: "/" | "$" | undefined;
    } | null | undefined;
    instance?: {
        space: string[];
        key: string;
        module: string;
    } | undefined;
    scope?: "epic" | "kehikko" | "part" | "project" | "machine" | undefined;
    appearance?: {
        background: "none" | "card";
    } | undefined;
    kept?: string | null | undefined;
    storage?: "tree" | null | undefined;
    agentRole?: "primary" | "secondary" | "tertiary" | null | undefined;
}, {
    type: "kehikot.context";
    protocol: number;
    space?: {
        path: {
            id: string;
            name?: unknown;
        }[];
        id: string;
        picked?: string[] | undefined;
        branch?: unknown;
    } | null | undefined;
    epic?: string | null | undefined;
    parts?: {
        id: string;
        picked?: boolean | undefined;
        heading?: string | undefined;
        refs?: string[] | undefined;
        files?: string[] | undefined;
        documents?: string[] | undefined;
    }[] | undefined;
    kehikko?: {
        name: string;
        id: number;
        key?: string | undefined;
    } | null | undefined;
    projectId?: string | null | undefined;
    projectPath?: string | null | undefined;
    project?: string | null | undefined;
    show?: {
        id: string;
        subject: string;
        at?: string | undefined;
        by?: string | undefined;
    } | null | undefined;
    agent?: unknown;
    instance?: unknown;
    scope?: unknown;
    address?: {
        url: string;
        at?: string | undefined;
        by?: string | undefined;
        title?: string | undefined;
        intent?: unknown;
        slot?: unknown;
        agent?: true | undefined;
    } | null | undefined;
    tracker?: {
        at?: string | null | undefined;
        refreshing?: boolean | undefined;
        changedAt?: unknown;
    } | undefined;
    theme?: "light" | "dark" | undefined;
    appearance?: unknown;
    selection?: string[] | undefined;
    passage?: {
        path: string;
        to?: number | null | undefined;
        from?: number | null | undefined;
        page?: number | null | undefined;
        quoted?: string | undefined;
        section?: {
            title: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
        } | null | undefined;
    } | null | undefined;
    location?: {
        path: string;
        change: string;
        line: number;
        side: "new" | "old";
        at?: string | undefined;
        by?: string | undefined;
        intent?: unknown;
        commit?: string | undefined;
        endLine?: number | undefined;
    } | null | undefined;
    addresses?: unknown;
    pinned?: boolean | undefined;
    prompt?: string | null | undefined;
    filters?: Record<string, string | string[]> | undefined;
    kept?: string | null | undefined;
    containers?: {
        module: string;
        selected?: boolean | undefined;
        folded?: boolean | undefined;
        showing?: {
            refs?: string[] | undefined;
            documents?: {
                path: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
                page?: number | null | undefined;
                quoted?: string | undefined;
                section?: {
                    title: string;
                    to?: number | null | undefined;
                    from?: number | null | undefined;
                } | null | undefined;
            }[] | undefined;
        } | undefined;
    }[] | undefined;
    dispositions?: {
        value: "done" | "wont-do" | "duplicate" | "superseded";
        ref: string;
        at?: string | null | undefined;
        by?: string | null | undefined;
        note?: string | undefined;
        target?: string | null | undefined;
    }[] | undefined;
    content?: {
        at: string;
        source: string;
        epic?: string | null | undefined;
    }[] | undefined;
    storage?: unknown;
    agentRole?: unknown;
}>, z.ZodDiscriminatedUnion<"ok", [z.ZodObject<{
    type: z.ZodLiteral<"kehikot.response">;
    id: z.ZodString;
    ok: z.ZodLiteral<true>;
    /**
     * Whatever the method answers with, and deliberately untyped. See the note
     * at the top of `methods.ts`: a client that asserted a shape here would be
     * asserting something no host promised.
     */
    data: z.ZodUnknown;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.response";
    id: string;
    ok: true;
    data?: unknown;
}, {
    type: "kehikot.response";
    id: string;
    ok: true;
    data?: unknown;
}>, z.ZodObject<{
    declined: z.ZodCatch<z.ZodOptional<z.ZodEnum<["host-too-old"]>>>;
    since: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    type: z.ZodLiteral<"kehikot.response">;
    id: z.ZodString;
    ok: z.ZodLiteral<false>;
    reason: z.ZodEnum<["unknown-module", "unknown-method", "failed"]>;
    /** The sentence for the person. Bounded because a refusal quotes the module's own text back at it. */
    error: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.response";
    id: string;
    ok: false;
    reason: "failed" | "unknown-module" | "unknown-method";
    error: string;
    since?: string | undefined;
    declined?: "host-too-old" | undefined;
}, {
    type: "kehikot.response";
    id: string;
    ok: false;
    reason: "failed" | "unknown-module" | "unknown-method";
    since?: unknown;
    declined?: unknown;
    error?: string | undefined;
}>]>, z.ZodEffects<z.ZodObject<{
    type: z.ZodLiteral<"kehikot.goto">;
    id: z.ZodString;
    ref: z.ZodOptional<z.ZodString>;
    step: z.ZodOptional<z.ZodNumber>;
    epic: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.goto";
    id: string;
    epic?: string | undefined;
    ref?: string | undefined;
    step?: number | undefined;
}, {
    type: "kehikot.goto";
    id: string;
    epic?: string | undefined;
    ref?: string | undefined;
    step?: number | undefined;
}>, {
    type: "kehikot.goto";
    id: string;
    epic?: string | undefined;
    ref?: string | undefined;
    step?: number | undefined;
}, {
    type: "kehikot.goto";
    id: string;
    epic?: string | undefined;
    ref?: string | undefined;
    step?: number | undefined;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.event">;
    protocol: z.ZodNumber;
    /** The format, e.g. `kehikot.notifications@1`. Known to the host, or unsent. */
    extension: z.ZodString;
    /** Whatever that format says. Validated by the host before it left. */
    payload: z.ZodUnknown;
    /** The module that emitted it, named by the host from its own registry. */
    from: z.ZodString;
    /**
     * When the host accepted it, ISO 8601. A receiver ordering by arrival would
     * be ordering by its own scheduler instead.
     */
    at: z.ZodString;
    /**
     * The kehikko it happened on, or null. Compare with `context.kehikko` to tell near from far; a
     * receiver that KEEPS an event files it under the kehikko's `key` when there is one, not its `id`.
     */
    kehikko: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        id: z.ZodNumber;
        name: z.ZodString;
        key: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        id: number;
        key?: string | undefined;
    }, {
        name: string;
        id: number;
        key?: string | undefined;
    }>>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.event";
    at: string;
    kehikko: {
        name: string;
        id: number;
        key?: string | undefined;
    } | null;
    from: string;
    protocol: number;
    extension: string;
    payload?: unknown;
}, {
    type: "kehikot.event";
    at: string;
    from: string;
    protocol: number;
    extension: string;
    kehikko?: {
        name: string;
        id: number;
        key?: string | undefined;
    } | null | undefined;
    payload?: unknown;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.clear">;
    protocol: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.clear";
    protocol: number;
}, {
    type: "kehikot.clear";
    protocol: number;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.refresh">;
    protocol: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.refresh";
    protocol: number;
}, {
    type: "kehikot.refresh";
    protocol: number;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.press">;
    protocol: z.ZodNumber;
    id: z.ZodString;
    item: z.ZodString;
    value: z.ZodOptional<z.ZodUnion<[z.ZodEffects<z.ZodString, string, string>, z.ZodBoolean]>>;
    /**
     * 2.38.0. `footer` for an item of the module's footer; absent (or `header`) for one of its header,
     * as before. A module built before 2.38.0 strips it and judges the press against its header, where
     * a footer item is not, and answers "not taken": a host sends footer presses only to a module that
     * declared a footer, which an older one cannot have.
     */
    place: z.ZodOptional<z.ZodEnum<["header", "footer"]>>;
    /**
     * 2.40.0. What the host carried out itself, in the person's click, before sending this press: the
     * run's `copy` or its `open`. Absent when it did neither — a host before 2.40.0, a host that
     * could not (the clipboard refused), or a run that asks for neither.
     */
    carried: z.ZodOptional<z.ZodEnum<["copy", "open"]>>;
    /**
     * 2.46.0. The text submitted in a footer field (`kind: 'input'`): what the person typed when they
     * pressed Enter, whole, possibly empty. Only for a field; absent for every other press. A module
     * built before 2.46.0 strips it, and could not have declared a field.
     */
    text: z.ZodOptional<z.ZodString>;
    /**
     * 2.171.0. A one-time pass the host minted because the person pressed this run with their own click (never on an
     * agent's `press_item`): proof of their press for a third party, which asks the host at `PRESS_PASS_PATH`. See
     * `press-pass.ts`. Absent from an older host and on every press that is not the person's own run.
     */
    pass: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.press";
    id: string;
    item: string;
    protocol: number;
    value?: string | boolean | undefined;
    text?: string | undefined;
    place?: "header" | "footer" | undefined;
    pass?: string | undefined;
    carried?: "open" | "copy" | undefined;
}, {
    type: "kehikot.press";
    id: string;
    item: string;
    protocol: number;
    value?: string | boolean | undefined;
    text?: string | undefined;
    place?: "header" | "footer" | undefined;
    pass?: string | undefined;
    carried?: "open" | "copy" | undefined;
}>, z.ZodIntersection<z.ZodObject<{
    type: z.ZodLiteral<"kehikot.optionPress">;
    protocol: z.ZodNumber;
    id: z.ZodString;
    item: z.ZodEffects<z.ZodString, string, string>;
    pass: z.ZodString;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.optionPress";
    id: string;
    item: string;
    pass: string;
    protocol: number;
}, {
    type: "kehikot.optionPress";
    id: string;
    item: string;
    pass: string;
    protocol: number;
}>, z.ZodEffects<z.ZodObject<{
    value: z.ZodEffects<z.ZodString, string, string>;
    token: z.ZodEffects<z.ZodString, string, string>;
    optionAction: z.ZodEnum<["edit", "delete"]>;
    text: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    value: string;
    token: string;
    optionAction: "edit" | "delete";
    text?: string | undefined;
}, {
    value: string;
    token: string;
    optionAction: "edit" | "delete";
    text?: string | undefined;
}>, {
    value: string;
    token: string;
    optionAction: "edit" | "delete";
    text?: string | undefined;
}, {
    value: string;
    token: string;
    optionAction: "edit" | "delete";
    text?: string | undefined;
}>>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.opened">;
    protocol: z.ZodNumber;
    item: z.ZodString;
    /**
     * 2.120.0. The host's own token for this one press of Go to it, on an item that asks a question: the
     * page lands on the question and says so once with `kehikot.landed`, carrying it back. A reply without
     * the token the host sent, from another frame, for another item or after the host stopped waiting is
     * ignored. Absent: nothing is waited for (an older host, or an item that asks nothing). Dropped, not
     * fatal, when it does not parse; a module before 2.120.0 strips it.
     */
    go: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.opened";
    item: string;
    protocol: number;
    go?: string | undefined;
}, {
    type: "kehikot.opened";
    item: string;
    protocol: number;
    go?: unknown;
}>, z.ZodObject<{
    top: z.ZodNumber;
    bottom: z.ZodNumber;
    type: z.ZodLiteral<"kehikot.covered">;
    protocol: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.covered";
    protocol: number;
    top: number;
    bottom: number;
}, {
    type: "kehikot.covered";
    protocol: number;
    top: number;
    bottom: number;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.visible">;
    protocol: z.ZodNumber;
    visible: z.ZodBoolean;
    pass: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.visible";
    protocol: number;
    visible: boolean;
    pass?: string | undefined;
}, {
    type: "kehikot.visible";
    protocol: number;
    visible: boolean;
    pass?: unknown;
}>, z.ZodObject<{
    direction: z.ZodEnum<["first", "next", "prev", "close"]>;
    caseSensitive: z.ZodDefault<z.ZodBoolean>;
    wholeWord: z.ZodDefault<z.ZodBoolean>;
    type: z.ZodLiteral<"kehikot.find">;
    protocol: z.ZodNumber;
    id: z.ZodString;
    query: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.find";
    id: string;
    protocol: number;
    caseSensitive: boolean;
    wholeWord: boolean;
    query: string;
    direction: "next" | "first" | "prev" | "close";
}, {
    type: "kehikot.find";
    id: string;
    protocol: number;
    direction: "next" | "first" | "prev" | "close";
    caseSensitive?: boolean | undefined;
    wholeWord?: boolean | undefined;
    query?: string | undefined;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.inbox">;
    protocol: z.ZodNumber;
    kind: z.ZodEnum<["changed", "next"]>;
    rev: z.ZodNumber;
    next: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        module: z.ZodString;
        id: z.ZodString;
    } & {
        project: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        module: string;
        project?: number | undefined;
    }, {
        id: string;
        module: string;
        project?: number | undefined;
    }>>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.inbox";
    kind: "next" | "changed";
    rev: number;
    protocol: number;
    next?: {
        id: string;
        module: string;
        project?: number | undefined;
    } | null | undefined;
}, {
    type: "kehikot.inbox";
    kind: "next" | "changed";
    rev: number;
    protocol: number;
    next?: {
        id: string;
        module: string;
        project?: number | undefined;
    } | null | undefined;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.drop">;
    protocol: z.ZodNumber;
    file: z.ZodObject<{
        project: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
        path: z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>, string, string>;
        kind: z.ZodDefault<z.ZodEnum<["file", "folder"]>>;
    }, "strip", z.ZodTypeAny, {
        path: string;
        kind: "file" | "folder";
        project: string;
    }, {
        path: string;
        project: string;
        kind?: "file" | "folder" | undefined;
    }>;
    at: z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        x: number;
        y: number;
    }, {
        x: number;
        y: number;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.drop";
    at: {
        x: number;
        y: number;
    };
    file: {
        path: string;
        kind: "file" | "folder";
        project: string;
    };
    protocol: number;
}, {
    type: "kehikot.drop";
    at: {
        x: number;
        y: number;
    };
    file: {
        path: string;
        project: string;
        kind?: "file" | "folder" | undefined;
    };
    protocol: number;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.unsaved">;
    protocol: z.ZodNumber;
    id: z.ZodString;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.unsaved";
    id: string;
    protocol: number;
}, {
    type: "kehikot.unsaved";
    id: string;
    protocol: number;
}>]>;
export type HostMessage = z.infer<typeof hostMessageSchema>;
export declare const moduleMessageSchema: z.ZodUnion<[z.ZodObject<{
    type: z.ZodLiteral<"kehikot.ready">;
    id: z.ZodString;
    protocol: z.ZodDefault<z.ZodNumber>;
    /** The build that served this page, as printed into it. A host compares it with the server's now. */
    build: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        version: z.ZodString;
        commit: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        started: z.ZodString;
        protocol: z.ZodString;
        start: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        started: string;
        version: string;
        commit: string | null;
        protocol: string;
        start?: string | undefined;
    }, {
        started: string;
        version: string;
        protocol: string;
        start?: unknown;
        commit?: string | null | undefined;
    }>>>;
    /**
     * 2.70.0. "Keep your cover up until I say `kehikot.drawn`": the page is still reading what it shows,
     * and would otherwise draw a "Reading…" of its own. Absent or false: the page is ready now. A host
     * before 2.70.0 strips it and lifts its cover on this message, as before.
     */
    hold: z.ZodOptional<z.ZodBoolean>;
    /**
     * 2.84.0. What the held cover says while it is up: "Loading the journey…". Plain text, one line.
     * Absent: the host's own words ("Loading <module>…"). Out of shape: dropped, not the message.
     */
    label: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.ready";
    id: string;
    protocol: number;
    label?: string | undefined;
    build?: {
        started: string;
        version: string;
        commit: string | null;
        protocol: string;
        start?: string | undefined;
    } | undefined;
    hold?: boolean | undefined;
}, {
    type: "kehikot.ready";
    id: string;
    label?: unknown;
    build?: unknown;
    hold?: boolean | undefined;
    protocol?: number | undefined;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.request">;
    id: z.ZodString;
    /**
     * Bounded but not held to the list of known methods. A host may refuse one it does not have, with
     * `unknown-method`.
     */
    method: z.ZodString;
    params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, "strip", z.ZodTypeAny, {
    params: Record<string, unknown>;
    type: "kehikot.request";
    id: string;
    method: string;
}, {
    type: "kehikot.request";
    id: string;
    method: string;
    params?: Record<string, unknown> | undefined;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.resize">;
    height: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.resize";
    height: number;
}, {
    type: "kehikot.resize";
    height: number;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.went">;
    id: z.ZodString;
    found: z.ZodBoolean;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.went";
    id: string;
    why: string;
    found: boolean;
}, {
    type: "kehikot.went";
    id: string;
    found: boolean;
    why?: string | undefined;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.filters">;
    groups: z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodEffects<z.ZodObject<{
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        kind: z.ZodOptional<z.ZodEnum<["choice", "text", "toggles"]>>;
        options: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodEffects<z.ZodString, string, string>;
            label: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            id: string;
            label: string;
        }, {
            id: string;
            label: string;
        }>, "many">>;
        fallback: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    }, "strip", z.ZodTypeAny, {
        options: {
            id: string;
            label: string;
        }[];
        id: string;
        label: string;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }, {
        id: string;
        label: string;
        options?: {
            id: string;
            label: string;
        }[] | undefined;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }>, {
        options: {
            id: string;
            label: string;
        }[];
        id: string;
        label: string;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }, {
        id: string;
        label: string;
        options?: {
            id: string;
            label: string;
        }[] | undefined;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }>, {
        options: {
            id: string;
            label: string;
        }[];
        id: string;
        label: string;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }, {
        id: string;
        label: string;
        options?: {
            id: string;
            label: string;
        }[] | undefined;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }>, "many">, {
        options: {
            id: string;
            label: string;
        }[];
        id: string;
        label: string;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }[], {
        id: string;
        label: string;
        options?: {
            id: string;
            label: string;
        }[] | undefined;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }[]>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.filters";
    groups: {
        options: {
            id: string;
            label: string;
        }[];
        id: string;
        label: string;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }[];
}, {
    type: "kehikot.filters";
    groups: {
        id: string;
        label: string;
        options?: {
            id: string;
            label: string;
        }[] | undefined;
        kind?: "text" | "choice" | "toggles" | undefined;
        fallback?: string | undefined;
    }[];
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.clearable">;
    /** The words on the control, or `null` to take the control away. */
    label: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.clearable";
    label: string | null;
}, {
    type: "kehikot.clearable";
    label?: string | null | undefined;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.refreshable">;
    /** Whether there is anything to read again right now. `false` withdraws the control. */
    can: z.ZodDefault<z.ZodBoolean>;
    /** When this module's material was last read, as the MODULE knows it. */
    at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    /** Whether a read is in flight this second. */
    busy: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.refreshable";
    at: string | null;
    busy: boolean;
    can: boolean;
}, {
    type: "kehikot.refreshable";
    at?: string | null | undefined;
    busy?: boolean | undefined;
    can?: boolean | undefined;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.header">;
    items: z.ZodEffects<z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodDiscriminatedUnion<"kind", [z.ZodObject<{
        options: z.ZodArray<z.ZodEffects<z.ZodObject<{
            id: z.ZodEffects<z.ZodString, string, string>;
            label: z.ZodString;
            token: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            edit: z.ZodOptional<z.ZodObject<{
                text: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                text: string;
            }, {
                text: string;
            }>>;
            remove: z.ZodOptional<z.ZodObject<{
                confirm: z.ZodEffects<z.ZodString, string, string>;
            }, "strip", z.ZodTypeAny, {
                confirm: string;
            }, {
                confirm: string;
            }>>;
            group: z.ZodOptional<z.ZodString>;
            detail: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }>, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }>, "many">;
        value: z.ZodEffects<z.ZodString, string, string>;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
        shortcut: z.ZodOptional<z.ZodString>;
        group: z.ZodOptional<z.ZodString>;
        agents: z.ZodDefault<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"switch">;
    }, "strip", z.ZodTypeAny, {
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    }, {
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    }>, z.ZodObject<{
        checked: z.ZodBoolean;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
        shortcut: z.ZodOptional<z.ZodString>;
        group: z.ZodOptional<z.ZodString>;
        agents: z.ZodDefault<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"toggle">;
    }, "strip", z.ZodTypeAny, {
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    }, {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    }>, z.ZodObject<{
        options: z.ZodArray<z.ZodEffects<z.ZodObject<{
            id: z.ZodEffects<z.ZodString, string, string>;
            label: z.ZodString;
            token: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            edit: z.ZodOptional<z.ZodObject<{
                text: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                text: string;
            }, {
                text: string;
            }>>;
            remove: z.ZodOptional<z.ZodObject<{
                confirm: z.ZodEffects<z.ZodString, string, string>;
            }, "strip", z.ZodTypeAny, {
                confirm: string;
            }, {
                confirm: string;
            }>>;
            group: z.ZodOptional<z.ZodString>;
            detail: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }>, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }>, "many">;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
        shortcut: z.ZodOptional<z.ZodString>;
        group: z.ZodOptional<z.ZodString>;
        agents: z.ZodDefault<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"go">;
    }, "strip", z.ZodTypeAny, {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    }, {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    }>, z.ZodObject<{
        state: z.ZodDefault<z.ZodEnum<["idle", "busy", "failed"]>>;
        result: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        disabled: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        confirm: z.ZodDefault<z.ZodBoolean>;
        surface: z.ZodOptional<z.ZodEnum<["fullscreen"]>>;
        pinned: z.ZodOptional<z.ZodBoolean>;
        signal: z.ZodOptional<z.ZodObject<{
            words: z.ZodString;
            short: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            words: string;
            short: string;
        }, {
            words: string;
            short: string;
        }>>;
        copy: z.ZodOptional<z.ZodObject<{
            plain: z.ZodString;
            html: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            plain: string;
            html?: string | undefined;
        }, {
            plain: string;
            html?: string | undefined;
        }>>;
        open: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
        shortcut: z.ZodOptional<z.ZodString>;
        group: z.ZodOptional<z.ZodString>;
        agents: z.ZodDefault<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"run">;
    }, "strip", z.ZodTypeAny, {
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        surface?: "fullscreen" | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    }, {
        id: string;
        kind: "run";
        label: string;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        result?: string | null | undefined;
        surface?: "fullscreen" | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    }>]>, {
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        surface?: "fullscreen" | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    }, {
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        id: string;
        kind: "run";
        label: string;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        result?: string | null | undefined;
        surface?: "fullscreen" | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    }>, "many">, ({
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        surface?: "fullscreen" | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    })[], ({
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        id: string;
        kind: "run";
        label: string;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        result?: string | null | undefined;
        surface?: "fullscreen" | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    })[]>, ({
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        surface?: "fullscreen" | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    })[], ({
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        id: string;
        kind: "run";
        label: string;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        result?: string | null | undefined;
        surface?: "fullscreen" | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    })[]>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.header";
    items: ({
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
    } | {
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        surface?: "fullscreen" | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    })[];
}, {
    type: "kehikot.header";
    items: ({
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
    } | {
        id: string;
        kind: "run";
        label: string;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        pinned?: boolean | undefined;
        result?: string | null | undefined;
        surface?: "fullscreen" | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        signal?: {
            words: string;
            short: string;
        } | undefined;
    })[];
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.pressed">;
    id: z.ZodString;
    ok: z.ZodBoolean;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.pressed";
    id: string;
    why: string;
    ok: boolean;
}, {
    type: "kehikot.pressed";
    id: string;
    ok: boolean;
    why?: string | undefined;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.footer">;
    items: z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodDiscriminatedUnion<"kind", [z.ZodObject<{
        align: z.ZodDefault<z.ZodEnum<["start", "center", "end"]>>;
        optional: z.ZodDefault<z.ZodBoolean>;
        tooltip: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"text">;
        id: z.ZodEffects<z.ZodString, string, string>;
        text: z.ZodString;
        level: z.ZodDefault<z.ZodEnum<["normal", "warn", "critical"]>>;
    }, "strip", z.ZodTypeAny, {
        optional: boolean;
        id: string;
        kind: "text";
        text: string;
        level: "normal" | "warn" | "critical";
        align: "start" | "end" | "center";
        tooltip?: string | undefined;
    }, {
        id: string;
        kind: "text";
        text: string;
        optional?: boolean | undefined;
        level?: "normal" | "warn" | "critical" | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
    }>, z.ZodObject<{
        align: z.ZodDefault<z.ZodEnum<["start", "center", "end"]>>;
        optional: z.ZodDefault<z.ZodBoolean>;
        tooltip: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"meter">;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        value: z.ZodNumber;
        level: z.ZodDefault<z.ZodEnum<["normal", "warn", "critical"]>>;
        text: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        optional: boolean;
        value: number;
        id: string;
        kind: "meter";
        label: string;
        level: "normal" | "warn" | "critical";
        align: "start" | "end" | "center";
        text?: string | undefined;
        tooltip?: string | undefined;
    }, {
        value: number;
        id: string;
        kind: "meter";
        label: string;
        optional?: boolean | undefined;
        text?: string | undefined;
        level?: "normal" | "warn" | "critical" | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
    }>, z.ZodObject<{
        options: z.ZodArray<z.ZodEffects<z.ZodObject<{
            id: z.ZodEffects<z.ZodString, string, string>;
            label: z.ZodString;
            token: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            edit: z.ZodOptional<z.ZodObject<{
                text: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                text: string;
            }, {
                text: string;
            }>>;
            remove: z.ZodOptional<z.ZodObject<{
                confirm: z.ZodEffects<z.ZodString, string, string>;
            }, "strip", z.ZodTypeAny, {
                confirm: string;
            }, {
                confirm: string;
            }>>;
            group: z.ZodOptional<z.ZodString>;
            detail: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }>, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }>, "many">;
        value: z.ZodEffects<z.ZodString, string, string>;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
        shortcut: z.ZodOptional<z.ZodString>;
        group: z.ZodOptional<z.ZodString>;
        agents: z.ZodDefault<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"switch">;
    } & {
        align: z.ZodDefault<z.ZodEnum<["start", "center", "end"]>>;
        optional: z.ZodDefault<z.ZodBoolean>;
        tooltip: z.ZodOptional<z.ZodString>;
    } & {
        actsOn: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    } & {
        menu: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        optional: boolean;
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    }, {
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    }>, z.ZodObject<{
        checked: z.ZodBoolean;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
        shortcut: z.ZodOptional<z.ZodString>;
        group: z.ZodOptional<z.ZodString>;
        agents: z.ZodDefault<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"toggle">;
    } & {
        align: z.ZodDefault<z.ZodEnum<["start", "center", "end"]>>;
        optional: z.ZodDefault<z.ZodBoolean>;
        tooltip: z.ZodOptional<z.ZodString>;
    } & {
        actsOn: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    } & {
        menu: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        optional: boolean;
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    }, {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    }>, z.ZodObject<{
        options: z.ZodArray<z.ZodEffects<z.ZodObject<{
            id: z.ZodEffects<z.ZodString, string, string>;
            label: z.ZodString;
            token: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            edit: z.ZodOptional<z.ZodObject<{
                text: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                text: string;
            }, {
                text: string;
            }>>;
            remove: z.ZodOptional<z.ZodObject<{
                confirm: z.ZodEffects<z.ZodString, string, string>;
            }, "strip", z.ZodTypeAny, {
                confirm: string;
            }, {
                confirm: string;
            }>>;
            group: z.ZodOptional<z.ZodString>;
            detail: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }>, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }, {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }>, "many">;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
        shortcut: z.ZodOptional<z.ZodString>;
        group: z.ZodOptional<z.ZodString>;
        agents: z.ZodDefault<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"go">;
    } & {
        align: z.ZodDefault<z.ZodEnum<["start", "center", "end"]>>;
        optional: z.ZodDefault<z.ZodBoolean>;
        tooltip: z.ZodOptional<z.ZodString>;
    } & {
        actsOn: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    } & {
        menu: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        optional: boolean;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    }, {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    }>, z.ZodObject<Omit<{
        state: z.ZodDefault<z.ZodEnum<["idle", "busy", "failed"]>>;
        result: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        disabled: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        confirm: z.ZodDefault<z.ZodBoolean>;
        surface: z.ZodOptional<z.ZodEnum<["fullscreen"]>>;
        pinned: z.ZodOptional<z.ZodBoolean>;
        signal: z.ZodOptional<z.ZodObject<{
            words: z.ZodString;
            short: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            words: string;
            short: string;
        }, {
            words: string;
            short: string;
        }>>;
        copy: z.ZodOptional<z.ZodObject<{
            plain: z.ZodString;
            html: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            plain: string;
            html?: string | undefined;
        }, {
            plain: string;
            html?: string | undefined;
        }>>;
        open: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
        shortcut: z.ZodOptional<z.ZodString>;
        group: z.ZodOptional<z.ZodString>;
        agents: z.ZodDefault<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"run">;
    }, "pinned" | "surface" | "signal"> & {
        align: z.ZodDefault<z.ZodEnum<["start", "center", "end"]>>;
        optional: z.ZodDefault<z.ZodBoolean>;
        tooltip: z.ZodOptional<z.ZodString>;
    } & {
        actsOn: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    } & {
        menu: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        optional: boolean;
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    }, {
        id: string;
        kind: "run";
        label: string;
        optional?: boolean | undefined;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        result?: string | null | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    }>, z.ZodObject<{
        align: z.ZodDefault<z.ZodEnum<["start", "center", "end"]>>;
        optional: z.ZodDefault<z.ZodBoolean>;
        tooltip: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"input">;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        value: z.ZodDefault<z.ZodString>;
        placeholder: z.ZodOptional<z.ZodString>;
        grow: z.ZodDefault<z.ZodBoolean>;
        agents: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        optional: boolean;
        value: string;
        id: string;
        kind: "input";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        grow: boolean;
        tooltip?: string | undefined;
        placeholder?: string | undefined;
    }, {
        id: string;
        kind: "input";
        label: string;
        optional?: boolean | undefined;
        value?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        placeholder?: string | undefined;
        grow?: boolean | undefined;
    }>]>, {
        optional: boolean;
        id: string;
        kind: "text";
        text: string;
        level: "normal" | "warn" | "critical";
        align: "start" | "end" | "center";
        tooltip?: string | undefined;
    } | {
        optional: boolean;
        value: number;
        id: string;
        kind: "meter";
        label: string;
        level: "normal" | "warn" | "critical";
        align: "start" | "end" | "center";
        text?: string | undefined;
        tooltip?: string | undefined;
    } | {
        optional: boolean;
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        value: string;
        id: string;
        kind: "input";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        grow: boolean;
        tooltip?: string | undefined;
        placeholder?: string | undefined;
    }, {
        id: string;
        kind: "text";
        text: string;
        optional?: boolean | undefined;
        level?: "normal" | "warn" | "critical" | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
    } | {
        value: number;
        id: string;
        kind: "meter";
        label: string;
        optional?: boolean | undefined;
        text?: string | undefined;
        level?: "normal" | "warn" | "critical" | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
    } | {
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "run";
        label: string;
        optional?: boolean | undefined;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        result?: string | null | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "input";
        label: string;
        optional?: boolean | undefined;
        value?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        placeholder?: string | undefined;
        grow?: boolean | undefined;
    }>, "many">, ({
        optional: boolean;
        id: string;
        kind: "text";
        text: string;
        level: "normal" | "warn" | "critical";
        align: "start" | "end" | "center";
        tooltip?: string | undefined;
    } | {
        optional: boolean;
        value: number;
        id: string;
        kind: "meter";
        label: string;
        level: "normal" | "warn" | "critical";
        align: "start" | "end" | "center";
        text?: string | undefined;
        tooltip?: string | undefined;
    } | {
        optional: boolean;
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        value: string;
        id: string;
        kind: "input";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        grow: boolean;
        tooltip?: string | undefined;
        placeholder?: string | undefined;
    })[], ({
        id: string;
        kind: "text";
        text: string;
        optional?: boolean | undefined;
        level?: "normal" | "warn" | "critical" | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
    } | {
        value: number;
        id: string;
        kind: "meter";
        label: string;
        optional?: boolean | undefined;
        text?: string | undefined;
        level?: "normal" | "warn" | "critical" | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
    } | {
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "run";
        label: string;
        optional?: boolean | undefined;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        result?: string | null | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "input";
        label: string;
        optional?: boolean | undefined;
        value?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        placeholder?: string | undefined;
        grow?: boolean | undefined;
    })[]>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.footer";
    items: ({
        optional: boolean;
        id: string;
        kind: "text";
        text: string;
        level: "normal" | "warn" | "critical";
        align: "start" | "end" | "center";
        tooltip?: string | undefined;
    } | {
        optional: boolean;
        value: number;
        id: string;
        kind: "meter";
        label: string;
        level: "normal" | "warn" | "critical";
        align: "start" | "end" | "center";
        text?: string | undefined;
        tooltip?: string | undefined;
    } | {
        optional: boolean;
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        id: string;
        kind: "toggle";
        label: string;
        agents: boolean;
        checked: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        id: string;
        kind: "run";
        state: "idle" | "busy" | "failed";
        label: string;
        result: string | null;
        confirm: boolean;
        agents: boolean;
        disabled: string | null;
        align: "start" | "end" | "center";
        menu: boolean;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
    } | {
        optional: boolean;
        value: string;
        id: string;
        kind: "input";
        label: string;
        agents: boolean;
        align: "start" | "end" | "center";
        grow: boolean;
        tooltip?: string | undefined;
        placeholder?: string | undefined;
    })[];
}, {
    type: "kehikot.footer";
    items: ({
        id: string;
        kind: "text";
        text: string;
        optional?: boolean | undefined;
        level?: "normal" | "warn" | "critical" | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
    } | {
        value: number;
        id: string;
        kind: "meter";
        label: string;
        optional?: boolean | undefined;
        text?: string | undefined;
        level?: "normal" | "warn" | "critical" | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
    } | {
        value: string;
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "switch";
        label: string;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "toggle";
        label: string;
        checked: boolean;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        options: {
            id: string;
            label: string;
            remove?: {
                confirm: string;
            } | undefined;
            token?: string | undefined;
            detail?: string | undefined;
            group?: string | undefined;
            edit?: {
                text: string;
            } | undefined;
        }[];
        id: string;
        kind: "go";
        label: string;
        optional?: boolean | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "run";
        label: string;
        optional?: boolean | undefined;
        state?: "idle" | "busy" | "failed" | undefined;
        group?: string | undefined;
        tool?: string | undefined;
        icon?: string | undefined;
        open?: string | undefined;
        result?: string | null | undefined;
        confirm?: boolean | undefined;
        copy?: {
            plain: string;
            html?: string | undefined;
        } | undefined;
        shortcut?: string | undefined;
        agents?: boolean | undefined;
        disabled?: string | null | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        actsOn?: string | undefined;
        menu?: boolean | undefined;
    } | {
        id: string;
        kind: "input";
        label: string;
        optional?: boolean | undefined;
        value?: string | undefined;
        agents?: boolean | undefined;
        align?: "start" | "end" | "center" | undefined;
        tooltip?: string | undefined;
        placeholder?: string | undefined;
        grow?: boolean | undefined;
    })[];
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.pointer">;
    phase: z.ZodEnum<["down", "up", "cancel"]>;
    at: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.pointer";
    at: number;
    phase: "up" | "down" | "cancel";
}, {
    type: "kehikot.pointer";
    at: number;
    phase: "up" | "down" | "cancel";
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.page.error">;
    message: z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>;
    where: z.ZodDefault<z.ZodEffects<z.ZodString, string, string>>;
    stack: z.ZodDefault<z.ZodEffects<z.ZodString, string, string>>;
}, "strip", z.ZodTypeAny, {
    message: string;
    type: "kehikot.page.error";
    where: string;
    stack: string;
}, {
    message: string;
    type: "kehikot.page.error";
    where?: string | undefined;
    stack?: string | undefined;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.refused">;
    origin: z.ZodEffects<z.ZodString, string, string>;
    allowed: z.ZodDefault<z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">, string[], string[]>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.refused";
    origin: string;
    allowed: string[];
}, {
    type: "kehikot.refused";
    origin: string;
    allowed?: string[] | undefined;
}>, z.ZodEffects<z.ZodObject<{
    unsupported: z.ZodDefault<z.ZodBoolean>;
    total: z.ZodNumber;
    current: z.ZodNumber;
    type: z.ZodLiteral<"kehikot.find.result">;
    id: z.ZodString;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.find.result";
    id: string;
    total: number;
    unsupported: boolean;
    current: number;
}, {
    type: "kehikot.find.result";
    id: string;
    total: number;
    current: number;
    unsupported?: boolean | undefined;
}>, {
    type: "kehikot.find.result";
    id: string;
    total: number;
    unsupported: boolean;
    current: number;
}, {
    type: "kehikot.find.result";
    id: string;
    total: number;
    current: number;
    unsupported?: boolean | undefined;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.find.open">;
    query: z.ZodOptional<z.ZodString>;
    step: z.ZodOptional<z.ZodEnum<["next", "prev"]>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.find.open";
    step?: "next" | "prev" | undefined;
    query?: string | undefined;
}, {
    type: "kehikot.find.open";
    step?: "next" | "prev" | undefined;
    query?: string | undefined;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.drawn">;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.drawn";
}, {
    type: "kehikot.drawn";
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.loading">;
    label: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.loading";
    label?: string | undefined;
}, {
    type: "kehikot.loading";
    label?: unknown;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.drag">;
    phase: z.ZodEnum<["start", "end"]>;
    file: z.ZodObject<{
        project: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
        path: z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>, string, string>;
        kind: z.ZodDefault<z.ZodEnum<["file", "folder"]>>;
    }, "strip", z.ZodTypeAny, {
        path: string;
        kind: "file" | "folder";
        project: string;
    }, {
        path: string;
        project: string;
        kind?: "file" | "folder" | undefined;
    }>;
    at: z.ZodOptional<z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        x: number;
        y: number;
    }, {
        x: number;
        y: number;
    }>>;
    dropped: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.drag";
    file: {
        path: string;
        kind: "file" | "folder";
        project: string;
    };
    phase: "start" | "end";
    dropped: boolean;
    at?: {
        x: number;
        y: number;
    } | undefined;
}, {
    type: "kehikot.drag";
    file: {
        path: string;
        project: string;
        kind?: "file" | "folder" | undefined;
    };
    phase: "start" | "end";
    at?: {
        x: number;
        y: number;
    } | undefined;
    dropped?: boolean | undefined;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.landed">;
    protocol: z.ZodNumber;
    item: z.ZodString;
    go: z.ZodString;
    landed: z.ZodEnum<["question", "conversation", "none"]>;
    why: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.landed";
    item: string;
    go: string;
    protocol: number;
    landed: "question" | "conversation" | "none";
    why?: string | undefined;
}, {
    type: "kehikot.landed";
    item: string;
    go: string;
    protocol: number;
    landed: "question" | "conversation" | "none";
    why?: string | undefined;
}>, z.ZodObject<{
    type: z.ZodLiteral<"kehikot.unsaved.result">;
    id: z.ZodString;
    unsaved: z.ZodBoolean;
}, "strip", z.ZodTypeAny, {
    type: "kehikot.unsaved.result";
    id: string;
    unsaved: boolean;
}, {
    type: "kehikot.unsaved.result";
    id: string;
    unsaved: boolean;
}>]>;
export type ModuleMessage = z.infer<typeof moduleMessageSchema>;
export type WireMessage = HostMessage | ModuleMessage;
export type Hello = z.infer<typeof helloSchema>;
export type ContextMessage = z.infer<typeof contextMessageSchema>;
export type Response = z.infer<typeof responseSchema>;
export type Goto = z.infer<typeof gotoSchema>;
export type ModuleEvent = z.infer<typeof eventSchema>;
export type Ready = z.infer<typeof readySchema>;
export type Request = z.infer<typeof requestSchema>;
export type Resize = z.infer<typeof resizeSchema>;
export type Went = z.infer<typeof wentSchema>;
/**
 * Is this worth parsing at all? The cheap first filter: true when the value is an object whose
 * `type` starts `kehikot.`. Says nothing about validity or the sender.
 */
export declare function looksLikeWireMessage(value: unknown): value is {
    type: string;
};
