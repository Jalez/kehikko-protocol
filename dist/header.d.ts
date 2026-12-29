import { z } from './zod.js';
/** The id of a header item, or of one option of a switch or a go item. */
export declare const headerIdSchema: z.ZodEffects<z.ZodString, string, string>;
/** The words on an item or an option. Shared with the footer (2.38.0). */
export declare const headerLabelSchema: z.ZodString;
export declare const optionBindingSchema: z.ZodEffects<z.ZodObject<{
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
}>;
export type OptionBinding = z.infer<typeof optionBindingSchema>;
export declare const headerOptionSchema: z.ZodEffects<z.ZodObject<{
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
}>;
export type HeaderOption = z.infer<typeof headerOptionSchema>;
/** The four kinds of item. The kind decides which menu an item is drawn in; see `HEADER_MENUS`. */
export declare const HEADER_KINDS: readonly ["switch", "toggle", "go", "run"];
export type HeaderKind = (typeof HEADER_KINDS)[number];
/**
 * Where a host puts a module when a run is pressed (1.4.0). `fullscreen`: the host makes this
 * module's frame fill the screen from its own click handler, then sends the press. See docs/header.md.
 */
export declare const RUN_SURFACES: readonly ["fullscreen"];
export type RunSurface = (typeof RUN_SURFACES)[number];
/**
 * The icon names a module may count on a host drawing (1.6.0). A CLOSED vocabulary as a contract (a
 * host maps each to its icon set), not a refusal: `icon` stays any short string, a host may know
 * more, and a name it does not know draws the label's first letters. See docs/header.md.
 */
export declare const HEADER_ICONS: readonly ["check", "x", "chevron-left", "chevron-right", "pencil", "play", "stop", "refresh", "undo", "external", "activity"];
export type HeaderIcon = (typeof HEADER_ICONS)[number];
/**
 * 2.40.0. What a host can carry out ITSELF, inside the person's click on a run, because a press
 * relayed to the module's page carries no user activation: `copy` (write the clipboard) and `open`
 * (open a web page in the person's browser). The press is still sent to the module afterwards, with
 * `carried` naming what the host did. See docs/header.md, "Acts the host carries out".
 */
export declare const RUN_CARRIES: readonly ["copy", "open"];
export type RunCarry = (typeof RUN_CARRIES)[number];
/** 2.40.0. A clipboard write: `plain` always, `html` beside it when the module has a richer form. Both are text to the host: written, never drawn. */
export declare const runCopySchema: z.ZodObject<{
    plain: z.ZodString;
    html: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    plain: string;
    html?: string | undefined;
}, {
    plain: string;
    html?: string | undefined;
}>;
export type RunCopy = z.infer<typeof runCopySchema>;
/** 2.40.0. Why an address is not one a host opens for a run, or null: `https:` only, a host name, no user name or password. */
export declare function runOpenRefusal(value: unknown): string | null;
/** 2.40.0. A web page a host opens in the person's browser for a run. */
export declare const runOpenSchema: z.ZodEffects<z.ZodString, string, string>;
/** A run is resting, in flight, or its last attempt failed. A host shows the last two on the menu's trigger. */
export declare const RUN_STATES: readonly ["idle", "busy", "failed"];
export type RunState = (typeof RUN_STATES)[number];
/** The four kinds' shapes, before the rules that span fields. Shared with the footer (2.38.0). */
export declare const HEADER_ITEM_SHAPES: {
    readonly switch: z.ZodObject<{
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
        /** Which option the module is on now. One of `options`. */
        value: z.ZodEffects<z.ZodString, string, string>;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        /** An icon by name (`file-text`). A host draws the ones it has; an unknown name draws none. */
        icon: z.ZodOptional<z.ZodString>;
        /** A hint shown beside the label (`⌘B`). The host binds no key from it: the module's page does. */
        shortcut: z.ZodOptional<z.ZodString>;
        /** A heading inside the item's menu. Items naming the same group are drawn together under it. */
        group: z.ZodOptional<z.ZodString>;
        /**
         * Whether an agent may press this through the host. False unless said: a module opts each item
         * in. Refused together with `tool`, and on a run that has `confirm`.
         */
        agents: z.ZodDefault<z.ZodBoolean>;
        /**
         * The tool at this module's own MCP door that does what this item does. An agent is sent there
         * instead of pressing: the host refuses the press and names the tool, so there is one way for a
         * program to do each thing. Refused together with `agents`.
         */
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
    }>;
    readonly toggle: z.ZodObject<{
        checked: z.ZodBoolean;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        /** An icon by name (`file-text`). A host draws the ones it has; an unknown name draws none. */
        icon: z.ZodOptional<z.ZodString>;
        /** A hint shown beside the label (`⌘B`). The host binds no key from it: the module's page does. */
        shortcut: z.ZodOptional<z.ZodString>;
        /** A heading inside the item's menu. Items naming the same group are drawn together under it. */
        group: z.ZodOptional<z.ZodString>;
        /**
         * Whether an agent may press this through the host. False unless said: a module opts each item
         * in. Refused together with `tool`, and on a run that has `confirm`.
         */
        agents: z.ZodDefault<z.ZodBoolean>;
        /**
         * The tool at this module's own MCP door that does what this item does. An agent is sent there
         * instead of pressing: the host refuses the press and names the tool, so there is one way for a
         * program to do each thing. Refused together with `agents`.
         */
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
    }>;
    readonly go: z.ZodObject<{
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
        /** An icon by name (`file-text`). A host draws the ones it has; an unknown name draws none. */
        icon: z.ZodOptional<z.ZodString>;
        /** A hint shown beside the label (`⌘B`). The host binds no key from it: the module's page does. */
        shortcut: z.ZodOptional<z.ZodString>;
        /** A heading inside the item's menu. Items naming the same group are drawn together under it. */
        group: z.ZodOptional<z.ZodString>;
        /**
         * Whether an agent may press this through the host. False unless said: a module opts each item
         * in. Refused together with `tool`, and on a run that has `confirm`.
         */
        agents: z.ZodDefault<z.ZodBoolean>;
        /**
         * The tool at this module's own MCP door that does what this item does. An agent is sent there
         * instead of pressing: the host refuses the press and names the tool, so there is one way for a
         * program to do each thing. Refused together with `agents`.
         */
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
    }>;
    readonly run: z.ZodObject<{
        state: z.ZodDefault<z.ZodEnum<["idle", "busy", "failed"]>>;
        /** What the last run came to, in a word or three, or null. Shown beside the label. */
        result: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        /** Why it cannot be run right now, as a sentence, or null when it can. A host draws it flat and says why. */
        disabled: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        /** Whether a press arms it and a second press runs it. The arm is the host's; the module adds none. */
        confirm: z.ZodDefault<z.ZodBoolean>;
        /**
         * 1.4.0. Where the press lands. A relayed press carries no user activation, so a module cannot
         * ask for full screen from `onPress`; the host can, from the person's click. Absent: the press
         * is only relayed. A host that does not know the field strips it and relays the press.
         */
        surface: z.ZodOptional<z.ZodEnum<["fullscreen"]>>;
        /**
         * 1.6.0. Draw this run as an icon button in the container header, left of the menus, as well
         * as in the Run menu. Only drawing changes: an agent presses by id as before. At most
         * `LIMITS.PINNED_MAX` are drawn (declaration order, see `pinnedRuns`). A host that does not
         * know the field strips it and keeps the item in the menu.
         */
        pinned: z.ZodOptional<z.ZodBoolean>;
        /**
         * 2.197.0. A run that is also a SIGNAL: something the person should see now. A host draws it in the
         * container's header row at every width and folded, as the run's icon and `words` (`2 others
         * working`) where the row has room and `short` (`2`) where it is narrow, ahead of the name; its
         * tooltip and accessible name are `label`; a press is a press of the run. At most one run of a
         * header has one (`signalRun`). A host before 2.197.0 strips it and draws the run as it is
         * (pinned, or in the Run menu). See docs/header.md.
         */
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
        /**
         * 2.40.0. Text the HOST writes to the clipboard from the person's click, before it sends the
         * press. A host before 2.40.0 strips it and only relays the press: look at `hello.carries`.
         */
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
        /** 2.40.0. A page the HOST opens in the person's browser from their click, before it sends the press. https only. */
        open: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        id: z.ZodEffects<z.ZodString, string, string>;
        label: z.ZodString;
        /** An icon by name (`file-text`). A host draws the ones it has; an unknown name draws none. */
        icon: z.ZodOptional<z.ZodString>;
        /** A hint shown beside the label (`⌘B`). The host binds no key from it: the module's page does. */
        shortcut: z.ZodOptional<z.ZodString>;
        /** A heading inside the item's menu. Items naming the same group are drawn together under it. */
        group: z.ZodOptional<z.ZodString>;
        /**
         * Whether an agent may press this through the host. False unless said: a module opts each item
         * in. Refused together with `tool`, and on a run that has `confirm`.
         */
        agents: z.ZodDefault<z.ZodBoolean>;
        /**
         * The tool at this module's own MCP door that does what this item does. An agent is sent there
         * instead of pressing: the host refuses the press and names the tool, so there is one way for a
         * program to do each thing. Refused together with `agents`.
         */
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
    }>;
};
/**
 * The rules that span an item's fields, for a header item and for a footer item of the same kinds
 * (2.38.0): option ids unique, a switch's value one of its options, `agents` not beside `tool`, and
 * not on a run that is confirmed.
 */
export declare function checkPressable(item: {
    kind: string;
    agents?: boolean;
    tool?: string;
    confirm?: boolean;
    options?: readonly {
        id: string;
    }[];
    value?: string;
    copy?: unknown;
    open?: unknown;
    surface?: unknown;
    signal?: unknown;
}, ctx: z.RefinementCtx): void;
/**
 * One item of a module's header. `switch`: one of several views, with the one it is on. `toggle`:
 * on or off. `go`: a jump to one of several places, with nothing held afterwards. `run`: an act,
 * with whether it is in flight and what it last came to.
 */
export declare const headerItemSchema: z.ZodEffects<z.ZodDiscriminatedUnion<"kind", [z.ZodObject<{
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
    /** Which option the module is on now. One of `options`. */
    value: z.ZodEffects<z.ZodString, string, string>;
    id: z.ZodEffects<z.ZodString, string, string>;
    label: z.ZodString;
    /** An icon by name (`file-text`). A host draws the ones it has; an unknown name draws none. */
    icon: z.ZodOptional<z.ZodString>;
    /** A hint shown beside the label (`⌘B`). The host binds no key from it: the module's page does. */
    shortcut: z.ZodOptional<z.ZodString>;
    /** A heading inside the item's menu. Items naming the same group are drawn together under it. */
    group: z.ZodOptional<z.ZodString>;
    /**
     * Whether an agent may press this through the host. False unless said: a module opts each item
     * in. Refused together with `tool`, and on a run that has `confirm`.
     */
    agents: z.ZodDefault<z.ZodBoolean>;
    /**
     * The tool at this module's own MCP door that does what this item does. An agent is sent there
     * instead of pressing: the host refuses the press and names the tool, so there is one way for a
     * program to do each thing. Refused together with `agents`.
     */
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
    /** An icon by name (`file-text`). A host draws the ones it has; an unknown name draws none. */
    icon: z.ZodOptional<z.ZodString>;
    /** A hint shown beside the label (`⌘B`). The host binds no key from it: the module's page does. */
    shortcut: z.ZodOptional<z.ZodString>;
    /** A heading inside the item's menu. Items naming the same group are drawn together under it. */
    group: z.ZodOptional<z.ZodString>;
    /**
     * Whether an agent may press this through the host. False unless said: a module opts each item
     * in. Refused together with `tool`, and on a run that has `confirm`.
     */
    agents: z.ZodDefault<z.ZodBoolean>;
    /**
     * The tool at this module's own MCP door that does what this item does. An agent is sent there
     * instead of pressing: the host refuses the press and names the tool, so there is one way for a
     * program to do each thing. Refused together with `agents`.
     */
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
    /** An icon by name (`file-text`). A host draws the ones it has; an unknown name draws none. */
    icon: z.ZodOptional<z.ZodString>;
    /** A hint shown beside the label (`⌘B`). The host binds no key from it: the module's page does. */
    shortcut: z.ZodOptional<z.ZodString>;
    /** A heading inside the item's menu. Items naming the same group are drawn together under it. */
    group: z.ZodOptional<z.ZodString>;
    /**
     * Whether an agent may press this through the host. False unless said: a module opts each item
     * in. Refused together with `tool`, and on a run that has `confirm`.
     */
    agents: z.ZodDefault<z.ZodBoolean>;
    /**
     * The tool at this module's own MCP door that does what this item does. An agent is sent there
     * instead of pressing: the host refuses the press and names the tool, so there is one way for a
     * program to do each thing. Refused together with `agents`.
     */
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
    /** What the last run came to, in a word or three, or null. Shown beside the label. */
    result: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    /** Why it cannot be run right now, as a sentence, or null when it can. A host draws it flat and says why. */
    disabled: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    /** Whether a press arms it and a second press runs it. The arm is the host's; the module adds none. */
    confirm: z.ZodDefault<z.ZodBoolean>;
    /**
     * 1.4.0. Where the press lands. A relayed press carries no user activation, so a module cannot
     * ask for full screen from `onPress`; the host can, from the person's click. Absent: the press
     * is only relayed. A host that does not know the field strips it and relays the press.
     */
    surface: z.ZodOptional<z.ZodEnum<["fullscreen"]>>;
    /**
     * 1.6.0. Draw this run as an icon button in the container header, left of the menus, as well
     * as in the Run menu. Only drawing changes: an agent presses by id as before. At most
     * `LIMITS.PINNED_MAX` are drawn (declaration order, see `pinnedRuns`). A host that does not
     * know the field strips it and keeps the item in the menu.
     */
    pinned: z.ZodOptional<z.ZodBoolean>;
    /**
     * 2.197.0. A run that is also a SIGNAL: something the person should see now. A host draws it in the
     * container's header row at every width and folded, as the run's icon and `words` (`2 others
     * working`) where the row has room and `short` (`2`) where it is narrow, ahead of the name; its
     * tooltip and accessible name are `label`; a press is a press of the run. At most one run of a
     * header has one (`signalRun`). A host before 2.197.0 strips it and draws the run as it is
     * (pinned, or in the Run menu). See docs/header.md.
     */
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
    /**
     * 2.40.0. Text the HOST writes to the clipboard from the person's click, before it sends the
     * press. A host before 2.40.0 strips it and only relays the press: look at `hello.carries`.
     */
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
    /** 2.40.0. A page the HOST opens in the person's browser from their click, before it sends the press. https only. */
    open: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    id: z.ZodEffects<z.ZodString, string, string>;
    label: z.ZodString;
    /** An icon by name (`file-text`). A host draws the ones it has; an unknown name draws none. */
    icon: z.ZodOptional<z.ZodString>;
    /** A hint shown beside the label (`⌘B`). The host binds no key from it: the module's page does. */
    shortcut: z.ZodOptional<z.ZodString>;
    /** A heading inside the item's menu. Items naming the same group are drawn together under it. */
    group: z.ZodOptional<z.ZodString>;
    /**
     * Whether an agent may press this through the host. False unless said: a module opts each item
     * in. Refused together with `tool`, and on a run that has `confirm`.
     */
    agents: z.ZodDefault<z.ZodBoolean>;
    /**
     * The tool at this module's own MCP door that does what this item does. An agent is sent there
     * instead of pressing: the host refuses the press and names the tool, so there is one way for a
     * program to do each thing. Refused together with `agents`.
     */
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
}>;
export type HeaderItem = z.infer<typeof headerItemSchema>;
/** An item as a module writes it, before defaults are filled in. */
export type HeaderItemInput = z.input<typeof headerItemSchema>;
/** A module's whole header: every item, in the order the module wants them within each menu. Ids are unique. */
export declare const headerItemsSchema: z.ZodEffects<z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodDiscriminatedUnion<"kind", [z.ZodObject<{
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
    /** Which option the module is on now. One of `options`. */
    value: z.ZodEffects<z.ZodString, string, string>;
    id: z.ZodEffects<z.ZodString, string, string>;
    label: z.ZodString;
    /** An icon by name (`file-text`). A host draws the ones it has; an unknown name draws none. */
    icon: z.ZodOptional<z.ZodString>;
    /** A hint shown beside the label (`⌘B`). The host binds no key from it: the module's page does. */
    shortcut: z.ZodOptional<z.ZodString>;
    /** A heading inside the item's menu. Items naming the same group are drawn together under it. */
    group: z.ZodOptional<z.ZodString>;
    /**
     * Whether an agent may press this through the host. False unless said: a module opts each item
     * in. Refused together with `tool`, and on a run that has `confirm`.
     */
    agents: z.ZodDefault<z.ZodBoolean>;
    /**
     * The tool at this module's own MCP door that does what this item does. An agent is sent there
     * instead of pressing: the host refuses the press and names the tool, so there is one way for a
     * program to do each thing. Refused together with `agents`.
     */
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
    /** An icon by name (`file-text`). A host draws the ones it has; an unknown name draws none. */
    icon: z.ZodOptional<z.ZodString>;
    /** A hint shown beside the label (`⌘B`). The host binds no key from it: the module's page does. */
    shortcut: z.ZodOptional<z.ZodString>;
    /** A heading inside the item's menu. Items naming the same group are drawn together under it. */
    group: z.ZodOptional<z.ZodString>;
    /**
     * Whether an agent may press this through the host. False unless said: a module opts each item
     * in. Refused together with `tool`, and on a run that has `confirm`.
     */
    agents: z.ZodDefault<z.ZodBoolean>;
    /**
     * The tool at this module's own MCP door that does what this item does. An agent is sent there
     * instead of pressing: the host refuses the press and names the tool, so there is one way for a
     * program to do each thing. Refused together with `agents`.
     */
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
    /** An icon by name (`file-text`). A host draws the ones it has; an unknown name draws none. */
    icon: z.ZodOptional<z.ZodString>;
    /** A hint shown beside the label (`⌘B`). The host binds no key from it: the module's page does. */
    shortcut: z.ZodOptional<z.ZodString>;
    /** A heading inside the item's menu. Items naming the same group are drawn together under it. */
    group: z.ZodOptional<z.ZodString>;
    /**
     * Whether an agent may press this through the host. False unless said: a module opts each item
     * in. Refused together with `tool`, and on a run that has `confirm`.
     */
    agents: z.ZodDefault<z.ZodBoolean>;
    /**
     * The tool at this module's own MCP door that does what this item does. An agent is sent there
     * instead of pressing: the host refuses the press and names the tool, so there is one way for a
     * program to do each thing. Refused together with `agents`.
     */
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
    /** What the last run came to, in a word or three, or null. Shown beside the label. */
    result: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    /** Why it cannot be run right now, as a sentence, or null when it can. A host draws it flat and says why. */
    disabled: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    /** Whether a press arms it and a second press runs it. The arm is the host's; the module adds none. */
    confirm: z.ZodDefault<z.ZodBoolean>;
    /**
     * 1.4.0. Where the press lands. A relayed press carries no user activation, so a module cannot
     * ask for full screen from `onPress`; the host can, from the person's click. Absent: the press
     * is only relayed. A host that does not know the field strips it and relays the press.
     */
    surface: z.ZodOptional<z.ZodEnum<["fullscreen"]>>;
    /**
     * 1.6.0. Draw this run as an icon button in the container header, left of the menus, as well
     * as in the Run menu. Only drawing changes: an agent presses by id as before. At most
     * `LIMITS.PINNED_MAX` are drawn (declaration order, see `pinnedRuns`). A host that does not
     * know the field strips it and keeps the item in the menu.
     */
    pinned: z.ZodOptional<z.ZodBoolean>;
    /**
     * 2.197.0. A run that is also a SIGNAL: something the person should see now. A host draws it in the
     * container's header row at every width and folded, as the run's icon and `words` (`2 others
     * working`) where the row has room and `short` (`2`) where it is narrow, ahead of the name; its
     * tooltip and accessible name are `label`; a press is a press of the run. At most one run of a
     * header has one (`signalRun`). A host before 2.197.0 strips it and draws the run as it is
     * (pinned, or in the Run menu). See docs/header.md.
     */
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
    /**
     * 2.40.0. Text the HOST writes to the clipboard from the person's click, before it sends the
     * press. A host before 2.40.0 strips it and only relays the press: look at `hello.carries`.
     */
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
    /** 2.40.0. A page the HOST opens in the person's browser from their click, before it sends the press. https only. */
    open: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    id: z.ZodEffects<z.ZodString, string, string>;
    label: z.ZodString;
    /** An icon by name (`file-text`). A host draws the ones it has; an unknown name draws none. */
    icon: z.ZodOptional<z.ZodString>;
    /** A hint shown beside the label (`⌘B`). The host binds no key from it: the module's page does. */
    shortcut: z.ZodOptional<z.ZodString>;
    /** A heading inside the item's menu. Items naming the same group are drawn together under it. */
    group: z.ZodOptional<z.ZodString>;
    /**
     * Whether an agent may press this through the host. False unless said: a module opts each item
     * in. Refused together with `tool`, and on a run that has `confirm`.
     */
    agents: z.ZodDefault<z.ZodBoolean>;
    /**
     * The tool at this module's own MCP door that does what this item does. An agent is sent there
     * instead of pressing: the host refuses the press and names the tool, so there is one way for a
     * program to do each thing. Refused together with `agents`.
     */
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
/**
 * 2.197.0. The run a host draws as the header's signal: the run with a `signal`, or null. One at
 * most (`headerItemsSchema` refuses two); read leniently, the first.
 */
export declare function signalRun(items: readonly HeaderItem[]): Extract<HeaderItem, {
    kind: 'run';
}> | null;
/**
 * The runs a host draws as header buttons (1.6.0): those with `pinned: true`, in declaration order,
 * the first `LIMITS.PINNED_MAX` of them. The others stay in the Run menu only.
 */
export declare function pinnedRuns(items: readonly HeaderItem[]): HeaderItem[];
/**
 * 2.68.0. A switch's or go item's options as a host draws them: runs of neighbouring options that
 * name the same `group` (or none), in the order given, each run under its heading. An option without
 * a group after a grouped one starts a run with no heading, which a host sets apart with a rule. A
 * group named twice, apart, is two runs: the module's order wins over gathering.
 */
export declare function optionSections<O extends {
    group?: string;
}>(options: readonly O[]): {
    group: string | null;
    options: O[];
}[];
/**
 * Which menu each kind is drawn in. Fixed, so a module cannot scatter its items: switches and
 * toggles are View, jumps are Go, runs are Run. `frame` is the host's own menu and holds no item.
 */
export declare const HEADER_MENUS: {
    readonly switch: "view";
    readonly toggle: "view";
    readonly go: "go";
    readonly run: "run";
};
export type HeaderMenu = (typeof HEADER_MENUS)[HeaderKind];
/** The module menus, in the order a host draws them. */
export declare const HEADER_MENU_NAMES: readonly ["view", "go", "run"];
/** What a press carries beside the item: the option chosen (switch, go), the state wanted (toggle), or nothing (run). */
export declare const pressValueSchema: z.ZodUnion<[z.ZodEffects<z.ZodString, string, string>, z.ZodBoolean]>;
export type PressValue = z.infer<typeof pressValueSchema>;
/**
 * Why a press cannot be taken, as a sentence that names what exists, or `null` when it can. Pure,
 * and the same rule on both sides: a host asks it before sending (for an agent's press above all),
 * and `connect` asks it again on arrival, because the header may have been declared anew in between.
 */
export declare function pressRefusal(items: readonly HeaderItem[], press: {
    item: string;
    value?: PressValue;
    optionAction?: OptionBinding['optionAction'];
    token?: string;
    text?: string;
}): string | null;
