import { z } from './zod.js';
/**
 * 2.79.0. The person's Inbox, shown by a module's PAGE: the host keeps ONE record of what modules
 * need, are doing and have said (what `activity.set` reports), and a module that declares
 * `inbox:person` reads it and acts on it for the person — marks a thing seen, dismisses it,
 * forgets it from the log, answers its question, goes to it, or stops showing a module there.
 *
 * Every one of these is the PERSON's, and so a page's alone: a host answers them from a module's
 * frame and nowhere else — never from a module's server (none is in `SERVER_METHODS`, so
 * `serverAskSchema` refuses them), never from an agent's tool. A host holds every act but `seen`
 * to the person's fresh press inside the frame and declines it without one (`actNeedsPress`);
 * reading needs none.
 *
 * The record changes and the host says so with `kehikot.inbox` (`inboxMessageSchema`): `changed`
 * (read again; the `rev` is the record's), or `next` (the person asked for the next thing that
 * needs them, by the host's own shortcut: the page goes to it with `inbox.open`). A host sends it
 * only to a frame whose manifest declares `inbox:person`. Design notes: docs/inbox.md.
 */
/** The methods only a module's page may ask, and only for the person. None is a server method. */
export declare const PERSON_METHODS: readonly ["inbox.read", "inbox.log", "inbox.act", "inbox.answer", "inbox.say", "inbox.open", "inbox.use", "inbox.adoption", "inbox.adopt", "inbox.adoptWith", "inbox.untrack", "inbox.undo", "inbox.notices", "inbox.noticeAct", "inbox.noticeWrite", "inbox.noticeReply", "inbox.noticeUse", "inbox.adoptMany", "inbox.untrackMany"];
export type PersonMethod = (typeof PERSON_METHODS)[number];
/** The acts a host takes only on the person's fresh press in the frame (everything but reading and `seen`). */
export declare const PRESSED_METHODS: readonly PersonMethod[];
/** Whether an act is taken only on the person's fresh press: every one but `seen`. */
export declare const actNeedsPress: (method: string, params: unknown) => boolean;
/** One item named: the module that reported it and its id there. */
export declare const inboxKeySchema: z.ZodObject<{
    module: z.ZodString;
    id: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
    module: string;
}, {
    id: string;
    module: string;
}>;
export type InboxKey = z.infer<typeof inboxKeySchema>;
/**
 * 2.112.0. The item a host's Next goes to, as `inbox.read` and the `kehikot.inbox` `next` message name
 * it: an item's key and, when it is in another of the person's projects, that `project`, which the page
 * hands back in `inbox.open`. Absent: the project the frame stands in, as from a host before 2.112.0.
 * Not on `inboxKeySchema`, whose other users (`inbox.act`'s `keys`) say the project once beside them.
 * Like `inbox.open`'s own `project`, one that does not parse is not dropped: without it the key would
 * name a different item.
 */
export declare const inboxNextKeySchema: z.ZodObject<{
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
}>;
export type InboxNextKey = z.infer<typeof inboxNextKeySchema>;
/**
 * A question an item asks, as the person sees it: the text, the choices to press, and the answer
 * already sent (null while unanswered). Where the answer goes is the host's to know.
 *
 * The host’s own questions use this shape. Agent questions use asks.
 */
export declare const inboxQuestionSchema: z.ZodObject<{
    text: z.ZodString;
    choices: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    /** 2.212.0. Delivery of a saved step answer to an agent. Absent means unknown. */
    delivery: z.ZodCatch<z.ZodOptional<z.ZodEnum<["pending", "delivered"]>>>;
    answered: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    text: string;
    choices: string[];
    answered: string | null;
    delivery?: "pending" | "delivered" | undefined;
}, {
    text: string;
    choices?: string[] | undefined;
    delivery?: unknown;
    answered?: string | null | undefined;
}>;
export type InboxQuestion = z.infer<typeof inboxQuestionSchema>;
/**
 * 2.87.0. An item whose primary action is to take the person to its place (`inboxItemSchema.go`):
 * `label` is the button's words when the host has its own (text, never markup); absent, a page says
 * "Take me there". Taking it is `inbox.open`, as for any item.
 */
export declare const inboxGoSchema: z.ZodObject<{
    label: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    label?: string | undefined;
}, {
    label?: string | undefined;
}>;
export type InboxGo = z.infer<typeof inboxGoSchema>;
/** What a page says on an item's `go` button when the host gave no `label`. */
export declare const INBOX_GO_LABEL = "Take me there";
/**
 * A module's question. From 2.208.0 the host sets answerHere when the page may offer choices
 * and a free-text reply. Older hosts omit it. Keep Go to it available either way.
 */
export declare const inboxAsksSchema: z.ZodObject<{
    answerHere: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    choices: z.ZodCatch<z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">, string[], string[]>>>;
    text: z.ZodString;
    count: z.ZodCatch<z.ZodDefault<z.ZodNumber>>;
    answered: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    /**
     * The host's key for the conversation, the same on every item of it it lists (opaque: never shown,
     * never parsed). A page draws the items that share one as ONE row, with every question readable inside,
     * one Go to it and one Dismiss for them all. Absent: the item is its own row.
     */
    thread: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    text: string;
    count: number;
    thread?: string | undefined;
    choices?: string[] | undefined;
    answered?: string | undefined;
    answerHere?: boolean | undefined;
}, {
    text: string;
    thread?: unknown;
    choices?: unknown;
    answered?: unknown;
    answerHere?: unknown;
    count?: unknown;
}>;
export type InboxAsks = z.infer<typeof inboxAsksSchema>;
/** 2.120.0. The words on the button that takes the person to a question's conversation (`inbox.open`). */
export declare const INBOX_GO_TO_LABEL = "Go to it";
/**
 * 2.120.0–2.207.x. The sentence a host answers `inbox.answer` with for a question that is not its own, and a
 * page shows when a stale draft is refused: questions are answered where they were asked.
 */
export declare const INBOX_ANSWERED_THERE = "Questions are answered in their conversation. Press Go to it.";
/**
 * 2.112.0. An item's place in pieces, for a page that draws them: `space`, the path of the space it is
 * about, root first, by name (the steps every other path carries, `spacePathSchema`; a page draws the
 * names, or `spaceSaid`), and `kehikko`, the name of the kehikko it is about. Each is absent when the
 * item names none. Names only, and text: where the item goes is the host's to know (`inbox.open`).
 * Dropped, not fatal, each on its own, when it does not parse.
 */
export declare const inboxPlaceSchema: z.ZodObject<{
    /** 2.142.0: `[]` is Root, the project itself (a page says `ROOT_SPACE_NAME`); absent, the item names no space. */
    space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodCatch<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        id: string;
    }, {
        id: string;
        name?: unknown;
    }>, "many">>>;
    kehikko: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    space?: {
        name: string;
        id: string;
    }[] | undefined;
    kehikko?: string | undefined;
}, {
    space?: unknown;
    kehikko?: unknown;
}>;
export type InboxPlace = z.infer<typeof inboxPlaceSchema>;
/**
 * One open item of the record, in the words the host has for it. Every string is TEXT: a page never
 * renders one as markup or a link and never opens a URL from one.
 *
 * - `by`: who says it, the module's registered name (the host's word) with no words added: "Queue",
 *   not "Queue says". A page adds its own. (A host before 2.112.0 may end it with " says".) `label` and
 *   `detail` are the module's claim. `says` is the words of its declared event (2.31.0), when it is one.
 * - `icon` (2.112.0): the icon of the module that says it, spelled as in its manifest (`icon.ts`,
 *   `MODULE_ICONS`): a KEY, never a path or a URL. A page draws a key it does not know, or an absent
 *   one, as its own neutral icon, and fetches nothing for it.
 * - `where`: its place in words (parts · kehikko · epic), or the project's name for one about the
 *   whole project; `here` whether it belongs to the kehikko the frame is on (or names none and
 *   the host cannot tell), `project` whether it is about the whole project.
 * - `place` (2.112.0): the same place in pieces (`inboxPlaceSchema`). `where` is always said too; a page
 *   falls back to it when `place` is absent (an older host, or a place the host can say only in words).
 * - `entered`: when it entered its state, ms since the epoch. `seen`: a finished thing the person
 *   has been to. A dismissed item is not listed; a module the person stopped showing is not listed.
 * - `heard` (2.113.0): when the module that says it last reported its list for that project, ms since the
 *   epoch. Absent: the host does not say (an older host, or an item no module's report put there).
 * - `quiet` (2.113.0): `true` when the module that says it is not running or not answering now, so the
 *   item may be out of date. The item is NOT closed: a module's work can outlive its server. A page says
 *   it in words, never by colour alone ("last heard 14:05, not running"; "may be out of date" with no
 *   `heard`). Absent: nothing is known against the item — not a promise that its module is running.
 *   Neither field, present or absent, old or new, means the work ended: only the item's `state`, or its
 *   leaving the list, says that. Both are read, never written: no act and no tool sets them.
 * - `mutable`: whether a page may offer "Stop showing <by> here" (`inbox.use`): a module's items, never
 *   the host's own lists.
 * - `go` (2.87.0): the item's primary action is to take the person to its place — an agent's offer
 *   ("the failing test is in the auth epic, part 3"). A page draws it as a primary button, `label`
 *   when given (text), else its own words ("Take me there"), beside dismiss; pressing it is
 *   `inbox.open`, which goes there with a Go back mark and closes the offer. Absent: an ordinary item.
 */
export declare const inboxItemSchema: z.ZodObject<{
    /** 2.209.0. Host-verified destination in this project for a separate inbox.say on the person's press.
     * Never derive it from asks.thread. Missing or invalid means no write action for this item. */
    writeTo: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        module: z.ZodString;
        session: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        module: string;
        session: string;
    }, {
        module: string;
        session: string;
    }>>>;
    /** 2.212.0. Offer Open review or Open task via inbox.open with target 'action'.
     * The host resolves the destination. Opening either destination leaves the requirement open. */
    action: z.ZodCatch<z.ZodOptional<z.ZodEnum<["review", "external"]>>>;
    module: z.ZodString;
    id: z.ZodString;
    by: z.ZodString;
    state: z.ZodEnum<["working", "attention", "done"]>;
    says: z.ZodOptional<z.ZodString>;
    label: z.ZodString;
    detail: z.ZodOptional<z.ZodString>;
    priority: z.ZodDefault<z.ZodEnum<["urgent", "normal", "low"]>>;
    /** 2.112.0. The icon of the module that says it, by key. Dropped, not fatal, when it does not parse. */
    icon: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    where: z.ZodDefault<z.ZodString>;
    /** 2.112.0. The place in pieces, beside `where`. Dropped, not fatal, when it does not parse. */
    place: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        /** 2.142.0: `[]` is Root, the project itself (a page says `ROOT_SPACE_NAME`); absent, the item names no space. */
        space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodCatch<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            id: string;
        }, {
            id: string;
            name?: unknown;
        }>, "many">>>;
        kehikko: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        space?: {
            name: string;
            id: string;
        }[] | undefined;
        kehikko?: string | undefined;
    }, {
        space?: unknown;
        kehikko?: unknown;
    }>>>;
    here: z.ZodDefault<z.ZodBoolean>;
    project: z.ZodDefault<z.ZodBoolean>;
    entered: z.ZodNumber;
    /** 2.113.0. When its module last reported, ms since the epoch. Dropped, not fatal, when it does not parse. */
    heard: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    /** 2.113.0. Its module is not running or not answering now; the item stays open. Dropped, not fatal, when it does not parse. */
    quiet: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
    seen: z.ZodDefault<z.ZodBoolean>;
    /** 2.120.0: the host's own questions only (`inboxQuestionSchema`). */
    question: z.ZodOptional<z.ZodObject<{
        text: z.ZodString;
        choices: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        /** 2.212.0. Delivery of a saved step answer to an agent. Absent means unknown. */
        delivery: z.ZodCatch<z.ZodOptional<z.ZodEnum<["pending", "delivered"]>>>;
        answered: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        text: string;
        choices: string[];
        answered: string | null;
        delivery?: "pending" | "delivered" | undefined;
    }, {
        text: string;
        choices?: string[] | undefined;
        delivery?: unknown;
        answered?: string | null | undefined;
    }>>;
    /**
     * 2.120.0. A module's question, with optional inline answers (`inboxAsksSchema`); the item's
     * primary action is then Go to it (`INBOX_GO_TO_LABEL`, `inbox.open`). Dropped, not fatal, when it
     * does not parse. A page before 2.120.0 strips it and shows the label.
     */
    asks: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        answerHere: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        choices: z.ZodCatch<z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">, string[], string[]>>>;
        text: z.ZodString;
        count: z.ZodCatch<z.ZodDefault<z.ZodNumber>>;
        answered: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        /**
         * The host's key for the conversation, the same on every item of it it lists (opaque: never shown,
         * never parsed). A page draws the items that share one as ONE row, with every question readable inside,
         * one Go to it and one Dismiss for them all. Absent: the item is its own row.
         */
        thread: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        text: string;
        count: number;
        thread?: string | undefined;
        choices?: string[] | undefined;
        answered?: string | undefined;
        answerHere?: boolean | undefined;
    }, {
        text: string;
        thread?: unknown;
        choices?: unknown;
        answered?: unknown;
        answerHere?: unknown;
        count?: unknown;
    }>>>;
    mutable: z.ZodDefault<z.ZodBoolean>;
    go: z.ZodOptional<z.ZodObject<{
        label: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        label?: string | undefined;
    }, {
        label?: string | undefined;
    }>>;
    /**
     * 2.88.0. A tracker item about a ref no epic of the project names: a page may offer to add it to an
     * epic (`inbox.adopt`, `inbox.adoptWith`) and to stop tracking it (`inbox.untrack`).
     */
    adoptable: z.ZodDefault<z.ZodBoolean>;
    /**
     * 2.88.0. What the person's last act on this item did, in one line ("Added to Auth · its Claude Code
     * conversation came along"), and whether `inbox.undo` takes it back. Text, like every string here.
     */
    after: z.ZodOptional<z.ZodObject<{
        said: z.ZodString;
        undo: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        said: string;
        undo: boolean;
    }, {
        said: string;
        undo?: boolean | undefined;
    }>>;
    /**
     * 2.114.0. This item is a notice whose author proposes to make it permanent, at the `rev` the item
     * says: a page offers Keep and Decline (`inbox.noticeAct`). The only notice that is an Inbox item, and
     * so the only one counted; it has no sound. Dropped, not fatal, when it does not parse.
     */
    notice: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        id: z.ZodNumber;
        rev: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        id: number;
        rev: number;
    }, {
        id: number;
        rev: number;
    }>>>;
}, "strip", z.ZodTypeAny, {
    id: string;
    by: string;
    module: string;
    project: boolean;
    state: "done" | "working" | "attention";
    label: string;
    priority: "urgent" | "normal" | "low";
    where: string;
    here: boolean;
    entered: number;
    seen: boolean;
    mutable: boolean;
    adoptable: boolean;
    says?: string | undefined;
    after?: {
        said: string;
        undo: boolean;
    } | undefined;
    question?: {
        text: string;
        choices: string[];
        answered: string | null;
        delivery?: "pending" | "delivered" | undefined;
    } | undefined;
    place?: {
        space?: {
            name: string;
            id: string;
        }[] | undefined;
        kehikko?: string | undefined;
    } | undefined;
    asks?: {
        text: string;
        count: number;
        thread?: string | undefined;
        choices?: string[] | undefined;
        answered?: string | undefined;
        answerHere?: boolean | undefined;
    } | undefined;
    detail?: string | undefined;
    action?: "review" | "external" | undefined;
    writeTo?: {
        module: string;
        session: string;
    } | undefined;
    icon?: string | undefined;
    heard?: number | undefined;
    quiet?: true | undefined;
    go?: {
        label?: string | undefined;
    } | undefined;
    notice?: {
        id: number;
        rev: number;
    } | undefined;
}, {
    id: string;
    by: string;
    module: string;
    state: "done" | "working" | "attention";
    label: string;
    entered: number;
    says?: string | undefined;
    after?: {
        said: string;
        undo?: boolean | undefined;
    } | undefined;
    question?: {
        text: string;
        choices?: string[] | undefined;
        delivery?: unknown;
        answered?: string | null | undefined;
    } | undefined;
    project?: boolean | undefined;
    place?: unknown;
    asks?: unknown;
    detail?: string | undefined;
    priority?: "urgent" | "normal" | "low" | undefined;
    action?: unknown;
    writeTo?: unknown;
    icon?: unknown;
    where?: string | undefined;
    here?: boolean | undefined;
    heard?: unknown;
    quiet?: unknown;
    seen?: boolean | undefined;
    mutable?: boolean | undefined;
    go?: {
        label?: string | undefined;
    } | undefined;
    adoptable?: boolean | undefined;
    notice?: unknown;
}>;
export type InboxItem = z.infer<typeof inboxItemSchema>;
/** How many items an answer carries at most, per project. */
export declare const INBOX_ITEMS_MAX = 500;
/**
 * `inbox.read`: the record of the project the frame stands in, and the other projects' live items.
 *
 * - `rev`: changes with every write; `kehikot.inbox` carries the newest.
 * - `items`: the open items, as above. `next`: what the host's Next goes to now, or null;
 *   with its `project` (2.112.0) when that is one of `elsewhere`.
 * - `elsewhere`: the person's other projects that hold live items, each with its own.
 * - `earlier`: how many closed items the log holds (`inbox.log`).
 * - `muted`: the modules the person stopped showing, by id and name, for the way back (`inbox.use`).
 */
export declare const inboxReadResult: z.ZodObject<{
    rev: z.ZodNumber;
    items: z.ZodArray<z.ZodObject<{
        /** 2.209.0. Host-verified destination in this project for a separate inbox.say on the person's press.
         * Never derive it from asks.thread. Missing or invalid means no write action for this item. */
        writeTo: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            module: z.ZodString;
            session: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            module: string;
            session: string;
        }, {
            module: string;
            session: string;
        }>>>;
        /** 2.212.0. Offer Open review or Open task via inbox.open with target 'action'.
         * The host resolves the destination. Opening either destination leaves the requirement open. */
        action: z.ZodCatch<z.ZodOptional<z.ZodEnum<["review", "external"]>>>;
        module: z.ZodString;
        id: z.ZodString;
        by: z.ZodString;
        state: z.ZodEnum<["working", "attention", "done"]>;
        says: z.ZodOptional<z.ZodString>;
        label: z.ZodString;
        detail: z.ZodOptional<z.ZodString>;
        priority: z.ZodDefault<z.ZodEnum<["urgent", "normal", "low"]>>;
        /** 2.112.0. The icon of the module that says it, by key. Dropped, not fatal, when it does not parse. */
        icon: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        where: z.ZodDefault<z.ZodString>;
        /** 2.112.0. The place in pieces, beside `where`. Dropped, not fatal, when it does not parse. */
        place: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            /** 2.142.0: `[]` is Root, the project itself (a page says `ROOT_SPACE_NAME`); absent, the item names no space. */
            space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodCatch<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                name: string;
                id: string;
            }, {
                id: string;
                name?: unknown;
            }>, "many">>>;
            kehikko: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            space?: {
                name: string;
                id: string;
            }[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: unknown;
            kehikko?: unknown;
        }>>>;
        here: z.ZodDefault<z.ZodBoolean>;
        project: z.ZodDefault<z.ZodBoolean>;
        entered: z.ZodNumber;
        /** 2.113.0. When its module last reported, ms since the epoch. Dropped, not fatal, when it does not parse. */
        heard: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        /** 2.113.0. Its module is not running or not answering now; the item stays open. Dropped, not fatal, when it does not parse. */
        quiet: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
        seen: z.ZodDefault<z.ZodBoolean>;
        /** 2.120.0: the host's own questions only (`inboxQuestionSchema`). */
        question: z.ZodOptional<z.ZodObject<{
            text: z.ZodString;
            choices: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
            /** 2.212.0. Delivery of a saved step answer to an agent. Absent means unknown. */
            delivery: z.ZodCatch<z.ZodOptional<z.ZodEnum<["pending", "delivered"]>>>;
            answered: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            text: string;
            choices: string[];
            answered: string | null;
            delivery?: "pending" | "delivered" | undefined;
        }, {
            text: string;
            choices?: string[] | undefined;
            delivery?: unknown;
            answered?: string | null | undefined;
        }>>;
        /**
         * 2.120.0. A module's question, with optional inline answers (`inboxAsksSchema`); the item's
         * primary action is then Go to it (`INBOX_GO_TO_LABEL`, `inbox.open`). Dropped, not fatal, when it
         * does not parse. A page before 2.120.0 strips it and shows the label.
         */
        asks: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            answerHere: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
            choices: z.ZodCatch<z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">, string[], string[]>>>;
            text: z.ZodString;
            count: z.ZodCatch<z.ZodDefault<z.ZodNumber>>;
            answered: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            /**
             * The host's key for the conversation, the same on every item of it it lists (opaque: never shown,
             * never parsed). A page draws the items that share one as ONE row, with every question readable inside,
             * one Go to it and one Dismiss for them all. Absent: the item is its own row.
             */
            thread: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            text: string;
            count: number;
            thread?: string | undefined;
            choices?: string[] | undefined;
            answered?: string | undefined;
            answerHere?: boolean | undefined;
        }, {
            text: string;
            thread?: unknown;
            choices?: unknown;
            answered?: unknown;
            answerHere?: unknown;
            count?: unknown;
        }>>>;
        mutable: z.ZodDefault<z.ZodBoolean>;
        go: z.ZodOptional<z.ZodObject<{
            label: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            label?: string | undefined;
        }, {
            label?: string | undefined;
        }>>;
        /**
         * 2.88.0. A tracker item about a ref no epic of the project names: a page may offer to add it to an
         * epic (`inbox.adopt`, `inbox.adoptWith`) and to stop tracking it (`inbox.untrack`).
         */
        adoptable: z.ZodDefault<z.ZodBoolean>;
        /**
         * 2.88.0. What the person's last act on this item did, in one line ("Added to Auth · its Claude Code
         * conversation came along"), and whether `inbox.undo` takes it back. Text, like every string here.
         */
        after: z.ZodOptional<z.ZodObject<{
            said: z.ZodString;
            undo: z.ZodDefault<z.ZodBoolean>;
        }, "strip", z.ZodTypeAny, {
            said: string;
            undo: boolean;
        }, {
            said: string;
            undo?: boolean | undefined;
        }>>;
        /**
         * 2.114.0. This item is a notice whose author proposes to make it permanent, at the `rev` the item
         * says: a page offers Keep and Decline (`inbox.noticeAct`). The only notice that is an Inbox item, and
         * so the only one counted; it has no sound. Dropped, not fatal, when it does not parse.
         */
        notice: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            id: z.ZodNumber;
            rev: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            id: number;
            rev: number;
        }, {
            id: number;
            rev: number;
        }>>>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        by: string;
        module: string;
        project: boolean;
        state: "done" | "working" | "attention";
        label: string;
        priority: "urgent" | "normal" | "low";
        where: string;
        here: boolean;
        entered: number;
        seen: boolean;
        mutable: boolean;
        adoptable: boolean;
        says?: string | undefined;
        after?: {
            said: string;
            undo: boolean;
        } | undefined;
        question?: {
            text: string;
            choices: string[];
            answered: string | null;
            delivery?: "pending" | "delivered" | undefined;
        } | undefined;
        place?: {
            space?: {
                name: string;
                id: string;
            }[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
        asks?: {
            text: string;
            count: number;
            thread?: string | undefined;
            choices?: string[] | undefined;
            answered?: string | undefined;
            answerHere?: boolean | undefined;
        } | undefined;
        detail?: string | undefined;
        action?: "review" | "external" | undefined;
        writeTo?: {
            module: string;
            session: string;
        } | undefined;
        icon?: string | undefined;
        heard?: number | undefined;
        quiet?: true | undefined;
        go?: {
            label?: string | undefined;
        } | undefined;
        notice?: {
            id: number;
            rev: number;
        } | undefined;
    }, {
        id: string;
        by: string;
        module: string;
        state: "done" | "working" | "attention";
        label: string;
        entered: number;
        says?: string | undefined;
        after?: {
            said: string;
            undo?: boolean | undefined;
        } | undefined;
        question?: {
            text: string;
            choices?: string[] | undefined;
            delivery?: unknown;
            answered?: string | null | undefined;
        } | undefined;
        project?: boolean | undefined;
        place?: unknown;
        asks?: unknown;
        detail?: string | undefined;
        priority?: "urgent" | "normal" | "low" | undefined;
        action?: unknown;
        writeTo?: unknown;
        icon?: unknown;
        where?: string | undefined;
        here?: boolean | undefined;
        heard?: unknown;
        quiet?: unknown;
        seen?: boolean | undefined;
        mutable?: boolean | undefined;
        go?: {
            label?: string | undefined;
        } | undefined;
        adoptable?: boolean | undefined;
        notice?: unknown;
    }>, "many">;
    next: z.ZodDefault<z.ZodNullable<z.ZodObject<{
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
    elsewhere: z.ZodDefault<z.ZodArray<z.ZodObject<{
        project: z.ZodObject<{
            id: z.ZodNumber;
            name: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            name: string;
            id: number;
        }, {
            name: string;
            id: number;
        }>;
        items: z.ZodArray<z.ZodObject<{
            /** 2.209.0. Host-verified destination in this project for a separate inbox.say on the person's press.
             * Never derive it from asks.thread. Missing or invalid means no write action for this item. */
            writeTo: z.ZodCatch<z.ZodOptional<z.ZodObject<{
                module: z.ZodString;
                session: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                module: string;
                session: string;
            }, {
                module: string;
                session: string;
            }>>>;
            /** 2.212.0. Offer Open review or Open task via inbox.open with target 'action'.
             * The host resolves the destination. Opening either destination leaves the requirement open. */
            action: z.ZodCatch<z.ZodOptional<z.ZodEnum<["review", "external"]>>>;
            module: z.ZodString;
            id: z.ZodString;
            by: z.ZodString;
            state: z.ZodEnum<["working", "attention", "done"]>;
            says: z.ZodOptional<z.ZodString>;
            label: z.ZodString;
            detail: z.ZodOptional<z.ZodString>;
            priority: z.ZodDefault<z.ZodEnum<["urgent", "normal", "low"]>>;
            /** 2.112.0. The icon of the module that says it, by key. Dropped, not fatal, when it does not parse. */
            icon: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            where: z.ZodDefault<z.ZodString>;
            /** 2.112.0. The place in pieces, beside `where`. Dropped, not fatal, when it does not parse. */
            place: z.ZodCatch<z.ZodOptional<z.ZodObject<{
                /** 2.142.0: `[]` is Root, the project itself (a page says `ROOT_SPACE_NAME`); absent, the item names no space. */
                space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    name: z.ZodCatch<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    name: string;
                    id: string;
                }, {
                    id: string;
                    name?: unknown;
                }>, "many">>>;
                kehikko: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                space?: {
                    name: string;
                    id: string;
                }[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: unknown;
                kehikko?: unknown;
            }>>>;
            here: z.ZodDefault<z.ZodBoolean>;
            project: z.ZodDefault<z.ZodBoolean>;
            entered: z.ZodNumber;
            /** 2.113.0. When its module last reported, ms since the epoch. Dropped, not fatal, when it does not parse. */
            heard: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
            /** 2.113.0. Its module is not running or not answering now; the item stays open. Dropped, not fatal, when it does not parse. */
            quiet: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
            seen: z.ZodDefault<z.ZodBoolean>;
            /** 2.120.0: the host's own questions only (`inboxQuestionSchema`). */
            question: z.ZodOptional<z.ZodObject<{
                text: z.ZodString;
                choices: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
                /** 2.212.0. Delivery of a saved step answer to an agent. Absent means unknown. */
                delivery: z.ZodCatch<z.ZodOptional<z.ZodEnum<["pending", "delivered"]>>>;
                answered: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                text: string;
                choices: string[];
                answered: string | null;
                delivery?: "pending" | "delivered" | undefined;
            }, {
                text: string;
                choices?: string[] | undefined;
                delivery?: unknown;
                answered?: string | null | undefined;
            }>>;
            /**
             * 2.120.0. A module's question, with optional inline answers (`inboxAsksSchema`); the item's
             * primary action is then Go to it (`INBOX_GO_TO_LABEL`, `inbox.open`). Dropped, not fatal, when it
             * does not parse. A page before 2.120.0 strips it and shows the label.
             */
            asks: z.ZodCatch<z.ZodOptional<z.ZodObject<{
                answerHere: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
                choices: z.ZodCatch<z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">, string[], string[]>>>;
                text: z.ZodString;
                count: z.ZodCatch<z.ZodDefault<z.ZodNumber>>;
                answered: z.ZodCatch<z.ZodOptional<z.ZodString>>;
                /**
                 * The host's key for the conversation, the same on every item of it it lists (opaque: never shown,
                 * never parsed). A page draws the items that share one as ONE row, with every question readable inside,
                 * one Go to it and one Dismiss for them all. Absent: the item is its own row.
                 */
                thread: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                text: string;
                count: number;
                thread?: string | undefined;
                choices?: string[] | undefined;
                answered?: string | undefined;
                answerHere?: boolean | undefined;
            }, {
                text: string;
                thread?: unknown;
                choices?: unknown;
                answered?: unknown;
                answerHere?: unknown;
                count?: unknown;
            }>>>;
            mutable: z.ZodDefault<z.ZodBoolean>;
            go: z.ZodOptional<z.ZodObject<{
                label: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                label?: string | undefined;
            }, {
                label?: string | undefined;
            }>>;
            /**
             * 2.88.0. A tracker item about a ref no epic of the project names: a page may offer to add it to an
             * epic (`inbox.adopt`, `inbox.adoptWith`) and to stop tracking it (`inbox.untrack`).
             */
            adoptable: z.ZodDefault<z.ZodBoolean>;
            /**
             * 2.88.0. What the person's last act on this item did, in one line ("Added to Auth · its Claude Code
             * conversation came along"), and whether `inbox.undo` takes it back. Text, like every string here.
             */
            after: z.ZodOptional<z.ZodObject<{
                said: z.ZodString;
                undo: z.ZodDefault<z.ZodBoolean>;
            }, "strip", z.ZodTypeAny, {
                said: string;
                undo: boolean;
            }, {
                said: string;
                undo?: boolean | undefined;
            }>>;
            /**
             * 2.114.0. This item is a notice whose author proposes to make it permanent, at the `rev` the item
             * says: a page offers Keep and Decline (`inbox.noticeAct`). The only notice that is an Inbox item, and
             * so the only one counted; it has no sound. Dropped, not fatal, when it does not parse.
             */
            notice: z.ZodCatch<z.ZodOptional<z.ZodObject<{
                id: z.ZodNumber;
                rev: z.ZodNumber;
            }, "strip", z.ZodTypeAny, {
                id: number;
                rev: number;
            }, {
                id: number;
                rev: number;
            }>>>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            by: string;
            module: string;
            project: boolean;
            state: "done" | "working" | "attention";
            label: string;
            priority: "urgent" | "normal" | "low";
            where: string;
            here: boolean;
            entered: number;
            seen: boolean;
            mutable: boolean;
            adoptable: boolean;
            says?: string | undefined;
            after?: {
                said: string;
                undo: boolean;
            } | undefined;
            question?: {
                text: string;
                choices: string[];
                answered: string | null;
                delivery?: "pending" | "delivered" | undefined;
            } | undefined;
            place?: {
                space?: {
                    name: string;
                    id: string;
                }[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
            asks?: {
                text: string;
                count: number;
                thread?: string | undefined;
                choices?: string[] | undefined;
                answered?: string | undefined;
                answerHere?: boolean | undefined;
            } | undefined;
            detail?: string | undefined;
            action?: "review" | "external" | undefined;
            writeTo?: {
                module: string;
                session: string;
            } | undefined;
            icon?: string | undefined;
            heard?: number | undefined;
            quiet?: true | undefined;
            go?: {
                label?: string | undefined;
            } | undefined;
            notice?: {
                id: number;
                rev: number;
            } | undefined;
        }, {
            id: string;
            by: string;
            module: string;
            state: "done" | "working" | "attention";
            label: string;
            entered: number;
            says?: string | undefined;
            after?: {
                said: string;
                undo?: boolean | undefined;
            } | undefined;
            question?: {
                text: string;
                choices?: string[] | undefined;
                delivery?: unknown;
                answered?: string | null | undefined;
            } | undefined;
            project?: boolean | undefined;
            place?: unknown;
            asks?: unknown;
            detail?: string | undefined;
            priority?: "urgent" | "normal" | "low" | undefined;
            action?: unknown;
            writeTo?: unknown;
            icon?: unknown;
            where?: string | undefined;
            here?: boolean | undefined;
            heard?: unknown;
            quiet?: unknown;
            seen?: boolean | undefined;
            mutable?: boolean | undefined;
            go?: {
                label?: string | undefined;
            } | undefined;
            adoptable?: boolean | undefined;
            notice?: unknown;
        }>, "many">;
    }, "strip", z.ZodTypeAny, {
        project: {
            name: string;
            id: number;
        };
        items: {
            id: string;
            by: string;
            module: string;
            project: boolean;
            state: "done" | "working" | "attention";
            label: string;
            priority: "urgent" | "normal" | "low";
            where: string;
            here: boolean;
            entered: number;
            seen: boolean;
            mutable: boolean;
            adoptable: boolean;
            says?: string | undefined;
            after?: {
                said: string;
                undo: boolean;
            } | undefined;
            question?: {
                text: string;
                choices: string[];
                answered: string | null;
                delivery?: "pending" | "delivered" | undefined;
            } | undefined;
            place?: {
                space?: {
                    name: string;
                    id: string;
                }[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
            asks?: {
                text: string;
                count: number;
                thread?: string | undefined;
                choices?: string[] | undefined;
                answered?: string | undefined;
                answerHere?: boolean | undefined;
            } | undefined;
            detail?: string | undefined;
            action?: "review" | "external" | undefined;
            writeTo?: {
                module: string;
                session: string;
            } | undefined;
            icon?: string | undefined;
            heard?: number | undefined;
            quiet?: true | undefined;
            go?: {
                label?: string | undefined;
            } | undefined;
            notice?: {
                id: number;
                rev: number;
            } | undefined;
        }[];
    }, {
        project: {
            name: string;
            id: number;
        };
        items: {
            id: string;
            by: string;
            module: string;
            state: "done" | "working" | "attention";
            label: string;
            entered: number;
            says?: string | undefined;
            after?: {
                said: string;
                undo?: boolean | undefined;
            } | undefined;
            question?: {
                text: string;
                choices?: string[] | undefined;
                delivery?: unknown;
                answered?: string | null | undefined;
            } | undefined;
            project?: boolean | undefined;
            place?: unknown;
            asks?: unknown;
            detail?: string | undefined;
            priority?: "urgent" | "normal" | "low" | undefined;
            action?: unknown;
            writeTo?: unknown;
            icon?: unknown;
            where?: string | undefined;
            here?: boolean | undefined;
            heard?: unknown;
            quiet?: unknown;
            seen?: boolean | undefined;
            mutable?: boolean | undefined;
            go?: {
                label?: string | undefined;
            } | undefined;
            adoptable?: boolean | undefined;
            notice?: unknown;
        }[];
    }>, "many">>;
    earlier: z.ZodDefault<z.ZodNumber>;
    muted: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        name: string;
        id: string;
    }, {
        name: string;
        id: string;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    rev: number;
    items: {
        id: string;
        by: string;
        module: string;
        project: boolean;
        state: "done" | "working" | "attention";
        label: string;
        priority: "urgent" | "normal" | "low";
        where: string;
        here: boolean;
        entered: number;
        seen: boolean;
        mutable: boolean;
        adoptable: boolean;
        says?: string | undefined;
        after?: {
            said: string;
            undo: boolean;
        } | undefined;
        question?: {
            text: string;
            choices: string[];
            answered: string | null;
            delivery?: "pending" | "delivered" | undefined;
        } | undefined;
        place?: {
            space?: {
                name: string;
                id: string;
            }[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
        asks?: {
            text: string;
            count: number;
            thread?: string | undefined;
            choices?: string[] | undefined;
            answered?: string | undefined;
            answerHere?: boolean | undefined;
        } | undefined;
        detail?: string | undefined;
        action?: "review" | "external" | undefined;
        writeTo?: {
            module: string;
            session: string;
        } | undefined;
        icon?: string | undefined;
        heard?: number | undefined;
        quiet?: true | undefined;
        go?: {
            label?: string | undefined;
        } | undefined;
        notice?: {
            id: number;
            rev: number;
        } | undefined;
    }[];
    next: {
        id: string;
        module: string;
        project?: number | undefined;
    } | null;
    elsewhere: {
        project: {
            name: string;
            id: number;
        };
        items: {
            id: string;
            by: string;
            module: string;
            project: boolean;
            state: "done" | "working" | "attention";
            label: string;
            priority: "urgent" | "normal" | "low";
            where: string;
            here: boolean;
            entered: number;
            seen: boolean;
            mutable: boolean;
            adoptable: boolean;
            says?: string | undefined;
            after?: {
                said: string;
                undo: boolean;
            } | undefined;
            question?: {
                text: string;
                choices: string[];
                answered: string | null;
                delivery?: "pending" | "delivered" | undefined;
            } | undefined;
            place?: {
                space?: {
                    name: string;
                    id: string;
                }[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
            asks?: {
                text: string;
                count: number;
                thread?: string | undefined;
                choices?: string[] | undefined;
                answered?: string | undefined;
                answerHere?: boolean | undefined;
            } | undefined;
            detail?: string | undefined;
            action?: "review" | "external" | undefined;
            writeTo?: {
                module: string;
                session: string;
            } | undefined;
            icon?: string | undefined;
            heard?: number | undefined;
            quiet?: true | undefined;
            go?: {
                label?: string | undefined;
            } | undefined;
            notice?: {
                id: number;
                rev: number;
            } | undefined;
        }[];
    }[];
    earlier: number;
    muted: {
        name: string;
        id: string;
    }[];
}, {
    rev: number;
    items: {
        id: string;
        by: string;
        module: string;
        state: "done" | "working" | "attention";
        label: string;
        entered: number;
        says?: string | undefined;
        after?: {
            said: string;
            undo?: boolean | undefined;
        } | undefined;
        question?: {
            text: string;
            choices?: string[] | undefined;
            delivery?: unknown;
            answered?: string | null | undefined;
        } | undefined;
        project?: boolean | undefined;
        place?: unknown;
        asks?: unknown;
        detail?: string | undefined;
        priority?: "urgent" | "normal" | "low" | undefined;
        action?: unknown;
        writeTo?: unknown;
        icon?: unknown;
        where?: string | undefined;
        here?: boolean | undefined;
        heard?: unknown;
        quiet?: unknown;
        seen?: boolean | undefined;
        mutable?: boolean | undefined;
        go?: {
            label?: string | undefined;
        } | undefined;
        adoptable?: boolean | undefined;
        notice?: unknown;
    }[];
    next?: {
        id: string;
        module: string;
        project?: number | undefined;
    } | null | undefined;
    elsewhere?: {
        project: {
            name: string;
            id: number;
        };
        items: {
            id: string;
            by: string;
            module: string;
            state: "done" | "working" | "attention";
            label: string;
            entered: number;
            says?: string | undefined;
            after?: {
                said: string;
                undo?: boolean | undefined;
            } | undefined;
            question?: {
                text: string;
                choices?: string[] | undefined;
                delivery?: unknown;
                answered?: string | null | undefined;
            } | undefined;
            project?: boolean | undefined;
            place?: unknown;
            asks?: unknown;
            detail?: string | undefined;
            priority?: "urgent" | "normal" | "low" | undefined;
            action?: unknown;
            writeTo?: unknown;
            icon?: unknown;
            where?: string | undefined;
            here?: boolean | undefined;
            heard?: unknown;
            quiet?: unknown;
            seen?: boolean | undefined;
            mutable?: boolean | undefined;
            go?: {
                label?: string | undefined;
            } | undefined;
            adoptable?: boolean | undefined;
            notice?: unknown;
        }[];
    }[] | undefined;
    earlier?: number | undefined;
    muted?: {
        name: string;
        id: string;
    }[] | undefined;
}>;
export type InboxReadResult = z.infer<typeof inboxReadResult>;
/** Which items a log page or an act over many is about: this kehikko, or everywhere in the project. */
export declare const INBOX_SCOPES: readonly ["here", "everywhere"];
export type InboxScope = (typeof INBOX_SCOPES)[number];
export declare const inboxReadParams: z.ZodObject<{}, "strip", z.ZodTypeAny, {}, {}>;
/** `inbox.log`: Earlier, a page of it, newest first. */
export declare const inboxLogParams: z.ZodObject<{
    scope: z.ZodDefault<z.ZodEnum<["here", "everywhere"]>>;
    offset: z.ZodDefault<z.ZodNumber>;
    limit: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    offset: number;
    limit: number;
    scope: "here" | "everywhere";
}, {
    offset?: number | undefined;
    limit?: number | undefined;
    scope?: "here" | "everywhere" | undefined;
}>;
/**
 * One row of Earlier: what became of an item (`what`, in words) and when. `by` is as on an item: the
 * registered name, no words added. So are `place` and `icon` (2.113.0): the place in pieces beside
 * `where`, and the icon key of the module that said it. Absent: as from an older host, or a row the host
 * kept before it kept them; a page falls back to `where` and to its own neutral icon.
 */
export declare const inboxLogRowSchema: z.ZodObject<{
    key: z.ZodString;
    module: z.ZodString;
    id: z.ZodString;
    by: z.ZodString;
    label: z.ZodString;
    what: z.ZodString;
    where: z.ZodDefault<z.ZodString>;
    /** 2.113.0. The place in pieces, beside `where`. Dropped, not fatal, when it does not parse. */
    place: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        /** 2.142.0: `[]` is Root, the project itself (a page says `ROOT_SPACE_NAME`); absent, the item names no space. */
        space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodCatch<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            id: string;
        }, {
            id: string;
            name?: unknown;
        }>, "many">>>;
        kehikko: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        space?: {
            name: string;
            id: string;
        }[] | undefined;
        kehikko?: string | undefined;
    }, {
        space?: unknown;
        kehikko?: unknown;
    }>>>;
    /** 2.113.0. The icon of the module that said it, by key. Dropped, not fatal, when it does not parse. */
    icon: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    at: z.ZodNumber;
    priority: z.ZodDefault<z.ZodEnum<["urgent", "normal", "low"]>>;
}, "strip", z.ZodTypeAny, {
    at: number;
    id: string;
    key: string;
    by: string;
    module: string;
    label: string;
    priority: "urgent" | "normal" | "low";
    where: string;
    what: string;
    place?: {
        space?: {
            name: string;
            id: string;
        }[] | undefined;
        kehikko?: string | undefined;
    } | undefined;
    icon?: string | undefined;
}, {
    at: number;
    id: string;
    key: string;
    by: string;
    module: string;
    label: string;
    what: string;
    place?: unknown;
    priority?: "urgent" | "normal" | "low" | undefined;
    icon?: unknown;
    where?: string | undefined;
}>;
export type InboxLogRow = z.infer<typeof inboxLogRowSchema>;
export declare const inboxLogResult: z.ZodObject<{
    rows: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        module: z.ZodString;
        id: z.ZodString;
        by: z.ZodString;
        label: z.ZodString;
        what: z.ZodString;
        where: z.ZodDefault<z.ZodString>;
        /** 2.113.0. The place in pieces, beside `where`. Dropped, not fatal, when it does not parse. */
        place: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            /** 2.142.0: `[]` is Root, the project itself (a page says `ROOT_SPACE_NAME`); absent, the item names no space. */
            space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodCatch<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                name: string;
                id: string;
            }, {
                id: string;
                name?: unknown;
            }>, "many">>>;
            kehikko: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            space?: {
                name: string;
                id: string;
            }[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: unknown;
            kehikko?: unknown;
        }>>>;
        /** 2.113.0. The icon of the module that said it, by key. Dropped, not fatal, when it does not parse. */
        icon: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        at: z.ZodNumber;
        priority: z.ZodDefault<z.ZodEnum<["urgent", "normal", "low"]>>;
    }, "strip", z.ZodTypeAny, {
        at: number;
        id: string;
        key: string;
        by: string;
        module: string;
        label: string;
        priority: "urgent" | "normal" | "low";
        where: string;
        what: string;
        place?: {
            space?: {
                name: string;
                id: string;
            }[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
        icon?: string | undefined;
    }, {
        at: number;
        id: string;
        key: string;
        by: string;
        module: string;
        label: string;
        what: string;
        place?: unknown;
        priority?: "urgent" | "normal" | "low" | undefined;
        icon?: unknown;
        where?: string | undefined;
    }>, "many">;
    more: z.ZodBoolean;
    total: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    total: number;
    more: boolean;
    rows: {
        at: number;
        id: string;
        key: string;
        by: string;
        module: string;
        label: string;
        priority: "urgent" | "normal" | "low";
        where: string;
        what: string;
        place?: {
            space?: {
                name: string;
                id: string;
            }[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
        icon?: string | undefined;
    }[];
}, {
    total: number;
    more: boolean;
    rows: {
        at: number;
        id: string;
        key: string;
        by: string;
        module: string;
        label: string;
        what: string;
        place?: unknown;
        priority?: "urgent" | "normal" | "low" | undefined;
        icon?: unknown;
        where?: string | undefined;
    }[];
}>;
export type InboxLogResult = z.infer<typeof inboxLogResult>;
/**
 * `inbox.act`: the person's act on items. `seen` and `dismiss` name the items (`keys`); `forget`
 * names them, or with none forgets the whole log in `scope`; `seen-all` marks every finished thing
 * in `scope` seen. `project`: another project's items (`elsewhere`). Every act but `seen` only on
 * the person's fresh press.
 */
export declare const INBOX_ACTS: readonly ["seen", "dismiss", "forget", "seen-all"];
export type InboxAct = (typeof INBOX_ACTS)[number];
export declare const inboxActParams: z.ZodEffects<z.ZodObject<{
    do: z.ZodEnum<["seen", "dismiss", "forget", "seen-all"]>;
    keys: z.ZodOptional<z.ZodArray<z.ZodObject<{
        module: z.ZodString;
        id: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        module: string;
    }, {
        id: string;
        module: string;
    }>, "many">>;
    scope: z.ZodDefault<z.ZodEnum<["here", "everywhere"]>>;
    project: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    scope: "here" | "everywhere";
    do: "seen" | "dismiss" | "forget" | "seen-all";
    keys?: {
        id: string;
        module: string;
    }[] | undefined;
    project?: number | undefined;
}, {
    do: "seen" | "dismiss" | "forget" | "seen-all";
    keys?: {
        id: string;
        module: string;
    }[] | undefined;
    project?: number | undefined;
    scope?: "here" | "everywhere" | undefined;
}>, {
    scope: "here" | "everywhere";
    do: "seen" | "dismiss" | "forget" | "seen-all";
    keys?: {
        id: string;
        module: string;
    }[] | undefined;
    project?: number | undefined;
}, {
    do: "seen" | "dismiss" | "forget" | "seen-all";
    keys?: {
        id: string;
        module: string;
    }[] | undefined;
    project?: number | undefined;
    scope?: "here" | "everywhere" | undefined;
}>;
/**
 * What became of an act; all `ok: true`. `done`: taken, `changed` items moved. `declined`: not taken
 * (no fresh press, no such project), with the host's sentence.
 */
export declare const INBOX_OUTCOMES: readonly ["done", "declined"];
export declare const inboxActResult: z.ZodObject<{
    outcome: z.ZodEnum<["done", "declined"]>;
    changed: z.ZodDefault<z.ZodNumber>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "done" | "declined";
    changed: number;
}, {
    outcome: "done" | "declined";
    why?: string | undefined;
    changed?: number | undefined;
}>;
export type InboxActResult = z.infer<typeof inboxActResult>;
/**
 * `inbox.answer`: the person's answer to an item's question — one of its `choices`, or their own
 * words (`answer`) — sent as the person's message where the question came from. On their press only.
 *
 * From 2.208.0 also for agent questions with asks.answerHere. The host resolves the session and
 * replyTo, sends via Inbox and dismisses only on success. A decline leaves the draft available.
 */
export declare const inboxAnswerParams: z.ZodEffects<z.ZodObject<{
    module: z.ZodString;
    id: z.ZodString;
    choice: z.ZodOptional<z.ZodString>;
    answer: z.ZodOptional<z.ZodString>;
    project: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    id: string;
    module: string;
    answer?: string | undefined;
    project?: number | undefined;
    choice?: string | undefined;
}, {
    id: string;
    module: string;
    answer?: string | undefined;
    project?: number | undefined;
    choice?: string | undefined;
}>, {
    id: string;
    module: string;
    answer?: string | undefined;
    project?: number | undefined;
    choice?: string | undefined;
}, {
    id: string;
    module: string;
    answer?: string | undefined;
    project?: number | undefined;
    choice?: string | undefined;
}>;
/** `sent`: the question is answered. For a step this means saved, even while agent delivery is pending. `declined`: it did not, and why. */
export declare const inboxAnswerResult: z.ZodObject<{
    outcome: z.ZodEnum<["sent", "declined"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "sent" | "declined";
}, {
    outcome: "sent" | "declined";
    why?: string | undefined;
}>;
export type InboxAnswerResult = z.infer<typeof inboxAnswerResult>;
/** Write to a session on the person's press. The host supplies the sender. */
export declare const inboxSayParams: z.ZodObject<{
    to: z.ZodObject<{
        module: z.ZodString;
        session: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        module: string;
        session: string;
    }, {
        module: string;
        session: string;
    }>;
    body: z.ZodString;
    project: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    body: string;
    to: {
        module: string;
        session: string;
    };
    project?: number | undefined;
}, {
    body: string;
    to: {
        module: string;
        session: string;
    };
    project?: number | undefined;
}>;
export declare const inboxSayResult: z.ZodObject<{
    outcome: z.ZodEnum<["sent", "declined"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "sent" | "declined";
}, {
    outcome: "sent" | "declined";
    why?: string | undefined;
}>;
export type InboxSayResult = z.infer<typeof inboxSayResult>;
/**
 * `inbox.open`: go to where an item happened — its project, kehikko, epic and parts — as pressing it
 * in the host's own Inbox did; the module that reported it is told (`kehikot.opened`). A finished
 * item is marked seen. On the person's press only.
 *
 * 2.87.0: for an item with `go` (an agent's offer), the host goes there as an agent's `jump` would —
 * its kehikko, epic, parts and step — leaves a Go back mark that restores where the person was, and
 * closes the item: an offer is done once taken. `opened` once the view is on its way.
 *
 * 2.120.0: for an item that `asks` (Go to it), the module is asked to land on the question
 * (`kehikot.opened` with `go`, answered by `kehikot.landed`). Once it says it landed (or, from a module
 * that does not answer, after `LANDED_WAIT_MS`), the host clears every item of that conversation that was
 * open when the person pressed, as gone to; a newer one stays. Nothing is ever typed into it.
 */
export declare const inboxOpenParams: z.ZodObject<{
    module: z.ZodString;
    id: z.ZodString;
} & {
    project: z.ZodOptional<z.ZodNumber>;
    /** 2.212.0. Omit for the item's place. For 'action' recheck the current item and decline
     * if its action is unavailable. The page supplies neither a URL nor a space path. */
    target: z.ZodOptional<z.ZodLiteral<"action">>;
}, "strip", z.ZodTypeAny, {
    id: string;
    module: string;
    project?: number | undefined;
    target?: "action" | undefined;
}, {
    id: string;
    module: string;
    project?: number | undefined;
    target?: "action" | undefined;
}>;
/** `opened`: the host went there. `declined`: it would not now. `no-such-item`: nothing open by that key. */
export declare const inboxOpenResult: z.ZodObject<{
    outcome: z.ZodEnum<["opened", "declined", "no-such-item"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "opened" | "no-such-item";
}, {
    outcome: "declined" | "opened" | "no-such-item";
    why?: string | undefined;
}>;
export type InboxOpenResult = z.infer<typeof inboxOpenResult>;
/**
 * `inbox.use`: the person's "Use inbox" for one module — `false` stops showing its items (they are
 * still kept), `true` shows them again. Machine-wide. On the person's press only; never for the
 * host's own lists.
 */
export declare const inboxUseParams: z.ZodObject<{
    module: z.ZodString;
    use: z.ZodBoolean;
}, "strip", z.ZodTypeAny, {
    module: string;
    use: boolean;
}, {
    module: string;
    use: boolean;
}>;
export declare const inboxUseResult: z.ZodObject<{
    outcome: z.ZodEnum<["done", "declined"]>;
    changed: z.ZodDefault<z.ZodNumber>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "done" | "declined";
    changed: number;
}, {
    outcome: "done" | "declined";
    why?: string | undefined;
    changed?: number | undefined;
}>;
export type InboxUseResult = InboxActResult;
/**
 * Host → module (2.79.0), `kehikot.inbox`. `changed`: the record is not what the page last read —
 * read it again (`rev` is the newest). `next`: the person asked for the next thing that needs them
 * (the host keeps the shortcut); the page goes to `next` (`inbox.open`, with its `project` when it
 * has one, taken without a press in the frame for `INBOX_NEXT_MS`) and shows it, or, with `next: null`, says nothing needs them. Sent only
 * to a frame whose manifest declares `inbox:person`. No answer.
 */
export declare const INBOX_SIGNALS: readonly ["changed", "next"];
export type InboxSignal = (typeof INBOX_SIGNALS)[number];
/**
 * How long after a `next` it sent a host takes an `inbox.open` with no press in the frame, in ms: the
 * person's press was the host's shortcut, and the page is going where they asked.
 */
export declare const INBOX_NEXT_MS = 5000;
/**
 * 2.88.0. A tracker item that no epic names — the person is its author, assignee or reviewer, and it was
 * made somewhere else, by hand or by an agent outside Kehikot — can be ADOPTED into an epic, or no longer
 * tracked. Every act is the person's: page-only, on a fresh press, never a server's or an agent's.
 *
 * - `inbox.adoption`: what the page needs to offer it (a read, no press): the item, the project's epics
 *   with their parts and refs, the host's suggestion, the conversations that worked on it
 *   (`conversations.finder`, services.ts), the person's agent for Kehikot's own tasks, and an agent's
 *   proposal when one was made.
 * - `inbox.adopt`: write the ref into an epic (and parts) through the host's one writer of epics. The host
 *   then brings along, by itself, every conversation that CONFIDENTLY worked on it (`confidentMatch`) and
 *   belongs to no place yet, through the agent module that runs it; one that belongs to another place is
 *   never moved and is said in the result. The item is then an ordinary item of that epic.
 * - `inbox.adoptWith`: open the host's adoption dialog with the person's agent for Kehikot's own tasks,
 *   which starts a conversation fed the item and proposes an epic; the person confirms there.
 * - `inbox.untrack`: tell nothing more about this ref in this project.
 * - `inbox.undo`: take back the last adopt (the ref, and the conversations brought along) or untrack.
 */
/** One item named, as every adopting act names it. */
export declare const inboxItemKeyParams: z.ZodObject<{
    module: z.ZodString;
    id: z.ZodString;
    project: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    id: string;
    module: string;
    project?: number | undefined;
}, {
    id: string;
    module: string;
    project?: number | undefined;
}>;
/** `inbox.adoption`'s params: the item. */
export declare const inboxAdoptionParams: z.ZodObject<{
    module: z.ZodString;
    id: z.ZodString;
    project: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    id: string;
    module: string;
    project?: number | undefined;
}, {
    id: string;
    module: string;
    project?: number | undefined;
}>;
/**
 * A place a conversation is filed under: an epic (or none), its parts, a kehikko key (or none), the space.
 *
 * 2.133.0. A conversation belongs to the SPACE, not the kehikko (`instance.ts`): file it under
 * `placeInstanceKey(place, module)`, compare with `sameSpacePlace`. `kehikko` is deprecated for filing —
 * still read, still written by a host for a module that reads it, never part of where it is kept — so a
 * space that swaps its kehikko finds its conversations where they were.
 */
export declare const conversationPlaceSchema: z.ZodObject<{
    epic: z.ZodNullable<z.ZodString>;
    parts: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    /** Deprecated for filing (2.133.0): the kehikko the place was on when it was written. Read, never keyed by. */
    kehikko: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    /** 2.89.0. The space by ids, with the `epic` it is in; absent when the place says only epic and parts. */
    space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
}, "strip", z.ZodTypeAny, {
    epic: string | null;
    parts: string[];
    kehikko: string | null;
    space?: string[] | undefined;
}, {
    epic: string | null;
    space?: string[] | undefined;
    parts?: string[] | undefined;
    kehikko?: string | null | undefined;
}>;
export type ConversationPlace = z.infer<typeof conversationPlaceSchema>;
/**
 * How a conversation is known to have worked on an item, strongest first: it `created` the change, it
 * `pushed` its branch, it worked on that `branch`, it `mentioned` the ref, or it only worked in the same
 * `folder` (repository). Only the first three are confident enough to bring a conversation along without
 * asking (`CONFIDENT_MATCHES`).
 */
export declare const CONVERSATION_MATCHES: readonly ["created", "pushed", "branch", "mentioned", "folder"];
export type ConversationMatch = (typeof CONVERSATION_MATCHES)[number];
export declare const CONFIDENT_MATCHES: readonly ConversationMatch[];
/** Whether a match is confident enough for a host to bring the conversation along by itself. */
export declare const confidentMatch: (match: ConversationMatch) => boolean;
/** One conversation that worked on an item, as the page is shown it: its title and why it matched, never its content. */
export declare const adoptionConversationSchema: z.ZodObject<{
    /** The agent module that runs it (the provider `services.find` answered). */
    module: z.ZodString;
    /** The program's name in its own words (`Claude Code`), from the provider's descriptor. */
    program: z.ZodString;
    session: z.ZodString;
    title: z.ZodString;
    folder: z.ZodDefault<z.ZodString>;
    lastActive: z.ZodNumber;
    match: z.ZodEnum<["created", "pushed", "branch", "mentioned", "folder"]>;
    /** Why it matched, in words ("created !4721", "pushed branch feat/x", "worked in this repository"). */
    reason: z.ZodString;
    /** Where it is filed now, in words, when it belongs to a place; null when to none. */
    placed: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    /** Whether adopting brings it along by itself: confident, and filed under no place. */
    comes: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    title: string;
    folder: string;
    module: string;
    session: string;
    match: "branch" | "folder" | "created" | "pushed" | "mentioned";
    program: string;
    lastActive: number;
    reason: string;
    placed: string | null;
    comes: boolean;
}, {
    title: string;
    module: string;
    session: string;
    match: "branch" | "folder" | "created" | "pushed" | "mentioned";
    program: string;
    lastActive: number;
    reason: string;
    folder?: string | undefined;
    placed?: string | null | undefined;
    comes?: boolean | undefined;
}>;
export type AdoptionConversation = z.infer<typeof adoptionConversationSchema>;
/** `inbox.adoption`: everything a page needs to offer the item's adoption. */
export declare const inboxAdoptionResult: z.ZodObject<{
    outcome: z.ZodEnum<["ok", "no-such-item", "declined"]>;
    why: z.ZodDefault<z.ZodString>;
    item: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        ref: z.ZodString;
        title: z.ZodString;
        url: z.ZodString;
        repo: z.ZodString;
        host: z.ZodString;
        author: z.ZodOptional<z.ZodString>;
        branch: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        host: string;
        ref: string;
        title: string;
        url: string;
        repo: string;
        branch?: string | undefined;
        author?: string | undefined;
    }, {
        host: string;
        ref: string;
        title: string;
        url: string;
        repo: string;
        branch?: string | undefined;
        author?: string | undefined;
    }>>>;
    epics: z.ZodDefault<z.ZodArray<z.ZodObject<{
        epic: z.ZodString;
        title: z.ZodString;
        parts: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            name: string;
            id: string;
        }, {
            name: string;
            id: string;
        }>, "many">>;
        refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    }, "strip", z.ZodTypeAny, {
        epic: string;
        parts: {
            name: string;
            id: string;
        }[];
        refs: string[];
        title: string;
    }, {
        epic: string;
        title: string;
        parts?: {
            name: string;
            id: string;
        }[] | undefined;
        refs?: string[] | undefined;
    }>, "many">>;
    /**
     * The epic the host would suggest, and why ("the same repository as its other refs"); `sure` when it
     * is the only epic that matches, so a page may offer it as one press. Never adopted by itself.
     */
    suggested: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        epic: z.ZodString;
        parts: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        why: z.ZodString;
        sure: z.ZodBoolean;
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strip", z.ZodTypeAny, {
        why: string;
        epic: string;
        parts: string[];
        sure: boolean;
        space?: string[] | undefined;
    }, {
        why: string;
        epic: string;
        sure: boolean;
        space?: string[] | undefined;
        parts?: string[] | undefined;
    }>>>;
    /**
     * 2.89.0. The project's whole tree of spaces (`spaces.ts`), so a page can adopt into a space at any
     * depth. Absent from a host before 2.89.0: then `epics` and their `parts` are the two levels.
     */
    spaces: z.ZodOptional<z.ZodArray<z.ZodType<import("./spaces.js").SpaceNode, z.ZodTypeDef, unknown>, "many">>;
    conversations: z.ZodDefault<z.ZodArray<z.ZodObject<{
        /** The agent module that runs it (the provider `services.find` answered). */
        module: z.ZodString;
        /** The program's name in its own words (`Claude Code`), from the provider's descriptor. */
        program: z.ZodString;
        session: z.ZodString;
        title: z.ZodString;
        folder: z.ZodDefault<z.ZodString>;
        lastActive: z.ZodNumber;
        match: z.ZodEnum<["created", "pushed", "branch", "mentioned", "folder"]>;
        /** Why it matched, in words ("created !4721", "pushed branch feat/x", "worked in this repository"). */
        reason: z.ZodString;
        /** Where it is filed now, in words, when it belongs to a place; null when to none. */
        placed: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        /** Whether adopting brings it along by itself: confident, and filed under no place. */
        comes: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        title: string;
        folder: string;
        module: string;
        session: string;
        match: "branch" | "folder" | "created" | "pushed" | "mentioned";
        program: string;
        lastActive: number;
        reason: string;
        placed: string | null;
        comes: boolean;
    }, {
        title: string;
        module: string;
        session: string;
        match: "branch" | "folder" | "created" | "pushed" | "mentioned";
        program: string;
        lastActive: number;
        reason: string;
        folder?: string | undefined;
        placed?: string | null | undefined;
        comes?: boolean | undefined;
    }>, "many">>;
    /**
     * The agent that would do the task (`inbox.adoptWith`); null when none would. Since 2.91.0 a host
     * fills it from the kehikko the person is on: its primary agent, or its only agent module, when that
     * provides `agent.tasks`.
     */
    agent: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        module: z.ZodString;
        name: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
    }, {
        name: string;
        module: string;
    }>>>;
    /**
     * 2.91.0. With `agent` null: the agent modules on that kehikko that could do it, none of them primary.
     * Two or more: `inbox.adoptWith` asks the person which (and that one becomes the kehikko's primary
     * agent), so a page offers "Adopt with an agent…". Empty: no agent module there can — a page may say
     * that adding one would let it find the place. Absent from an older host: say nothing of it.
     */
    taskAgents: z.ZodOptional<z.ZodArray<z.ZodObject<{
        module: z.ZodString;
        name: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
    }, {
        name: string;
        module: string;
    }>, "many">>;
    /**
     * 2.91.0. With `agent` null and no `taskAgents`: the agent modules on that kehikko that do not provide
     * `agent.tasks` (an older version of them, or one that never will). A page offers "Update <name>…"
     * (`inbox.adoptWith`, which takes the person to it) rather than leaving only the picker.
     */
    agentsToUpdate: z.ZodOptional<z.ZodArray<z.ZodObject<{
        module: z.ZodString;
        name: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
    }, {
        name: string;
        module: string;
    }>, "many">>;
    /** An agent's proposal, when one was made for this item: what the dialog offers to confirm. */
    proposal: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        epic: z.ZodString;
        parts: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        conversations: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        why: z.ZodString;
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strip", z.ZodTypeAny, {
        why: string;
        epic: string;
        parts: string[];
        conversations: string[];
        space?: string[] | undefined;
    }, {
        why: string;
        epic: string;
        space?: string[] | undefined;
        parts?: string[] | undefined;
        conversations?: string[] | undefined;
    }>>>;
}, "strip", z.ZodTypeAny, {
    why: string;
    item: {
        host: string;
        ref: string;
        title: string;
        url: string;
        repo: string;
        branch?: string | undefined;
        author?: string | undefined;
    } | null;
    outcome: "declined" | "ok" | "no-such-item";
    agent: {
        name: string;
        module: string;
    } | null;
    epics: {
        epic: string;
        parts: {
            name: string;
            id: string;
        }[];
        refs: string[];
        title: string;
    }[];
    suggested: {
        why: string;
        epic: string;
        parts: string[];
        sure: boolean;
        space?: string[] | undefined;
    } | null;
    conversations: {
        title: string;
        folder: string;
        module: string;
        session: string;
        match: "branch" | "folder" | "created" | "pushed" | "mentioned";
        program: string;
        lastActive: number;
        reason: string;
        placed: string | null;
        comes: boolean;
    }[];
    proposal: {
        why: string;
        epic: string;
        parts: string[];
        conversations: string[];
        space?: string[] | undefined;
    } | null;
    spaces?: import("./spaces.js").SpaceNode[] | undefined;
    taskAgents?: {
        name: string;
        module: string;
    }[] | undefined;
    agentsToUpdate?: {
        name: string;
        module: string;
    }[] | undefined;
}, {
    outcome: "declined" | "ok" | "no-such-item";
    why?: string | undefined;
    spaces?: unknown[] | undefined;
    item?: {
        host: string;
        ref: string;
        title: string;
        url: string;
        repo: string;
        branch?: string | undefined;
        author?: string | undefined;
    } | null | undefined;
    agent?: {
        name: string;
        module: string;
    } | null | undefined;
    epics?: {
        epic: string;
        title: string;
        parts?: {
            name: string;
            id: string;
        }[] | undefined;
        refs?: string[] | undefined;
    }[] | undefined;
    suggested?: {
        why: string;
        epic: string;
        sure: boolean;
        space?: string[] | undefined;
        parts?: string[] | undefined;
    } | null | undefined;
    conversations?: {
        title: string;
        module: string;
        session: string;
        match: "branch" | "folder" | "created" | "pushed" | "mentioned";
        program: string;
        lastActive: number;
        reason: string;
        folder?: string | undefined;
        placed?: string | null | undefined;
        comes?: boolean | undefined;
    }[] | undefined;
    taskAgents?: {
        name: string;
        module: string;
    }[] | undefined;
    agentsToUpdate?: {
        name: string;
        module: string;
    }[] | undefined;
    proposal?: {
        why: string;
        epic: string;
        space?: string[] | undefined;
        parts?: string[] | undefined;
        conversations?: string[] | undefined;
    } | null | undefined;
}>;
export type InboxAdoptionResult = z.infer<typeof inboxAdoptionResult>;
/** `inbox.adopt`: the item, the epic and the parts to add its ref to. On the person's press only. */
export declare const inboxAdoptParams: z.ZodEffects<z.ZodObject<{
    module: z.ZodString;
    id: z.ZodString;
    project: z.ZodOptional<z.ZodNumber>;
} & {
    epic: z.ZodString;
    parts: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    /**
     * 2.89.0. The space to adopt into, by ids, with the `epic` it is in (its first id). A host before
     * 2.89.0 strips it and adopts into `epic` and `parts`, which a page fills by `epicPartsOf`.
     */
    space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
}, "strip", z.ZodTypeAny, {
    id: string;
    epic: string;
    parts: string[];
    module: string;
    space?: string[] | undefined;
    project?: number | undefined;
}, {
    id: string;
    epic: string;
    module: string;
    space?: string[] | undefined;
    parts?: string[] | undefined;
    project?: number | undefined;
}>, {
    id: string;
    epic: string;
    parts: string[];
    module: string;
    space?: string[] | undefined;
    project?: number | undefined;
}, {
    id: string;
    epic: string;
    module: string;
    space?: string[] | undefined;
    parts?: string[] | undefined;
    project?: number | undefined;
}>;
/** What became of one conversation when an item was adopted. */
export declare const ADOPT_BROUGHT: readonly ["brought", "elsewhere", "failed"];
export declare const inboxAdoptResult: z.ZodObject<{
    outcome: z.ZodEnum<["adopted", "declined", "no-such-item"]>;
    /** What it did, in one line: the item's `after`. */
    said: z.ZodDefault<z.ZodString>;
    brought: z.ZodDefault<z.ZodArray<z.ZodObject<{
        session: z.ZodString;
        title: z.ZodString;
        program: z.ZodString;
        outcome: z.ZodEnum<["brought", "elsewhere", "failed"]>;
        why: z.ZodDefault<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        why: string;
        title: string;
        session: string;
        outcome: "elsewhere" | "brought" | "failed";
        program: string;
    }, {
        title: string;
        session: string;
        outcome: "elsewhere" | "brought" | "failed";
        program: string;
        why?: string | undefined;
    }>, "many">>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "no-such-item" | "adopted";
    said: string;
    brought: {
        why: string;
        title: string;
        session: string;
        outcome: "elsewhere" | "brought" | "failed";
        program: string;
    }[];
}, {
    outcome: "declined" | "no-such-item" | "adopted";
    why?: string | undefined;
    said?: string | undefined;
    brought?: {
        title: string;
        session: string;
        outcome: "elsewhere" | "brought" | "failed";
        program: string;
        why?: string | undefined;
    }[] | undefined;
}>;
export type InboxAdoptResult = z.infer<typeof inboxAdoptResult>;
/** `inbox.adoptWith`: open the host's adoption dialog with the person's agent. On the person's press only. */
export declare const inboxAdoptWithParams: z.ZodObject<{
    module: z.ZodString;
    id: z.ZodString;
    project: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    id: string;
    module: string;
    project?: number | undefined;
}, {
    id: string;
    module: string;
    project?: number | undefined;
}>;
export declare const inboxAdoptWithResult: z.ZodObject<{
    outcome: z.ZodEnum<["opened", "no-agent", "declined", "no-such-item"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "opened" | "no-such-item" | "no-agent";
}, {
    outcome: "declined" | "opened" | "no-such-item" | "no-agent";
    why?: string | undefined;
}>;
export type InboxAdoptWithResult = z.infer<typeof inboxAdoptWithResult>;
/** `inbox.untrack`: tell nothing more about this item's ref in this project (undone in the host's settings, or `inbox.undo`). */
export declare const inboxUntrackParams: z.ZodObject<{
    module: z.ZodString;
    id: z.ZodString;
    project: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    id: string;
    module: string;
    project?: number | undefined;
}, {
    id: string;
    module: string;
    project?: number | undefined;
}>;
export declare const inboxUntrackResult: z.ZodObject<{
    outcome: z.ZodEnum<["done", "declined"]>;
    changed: z.ZodDefault<z.ZodNumber>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "done" | "declined";
    changed: number;
}, {
    outcome: "done" | "declined";
    why?: string | undefined;
    changed?: number | undefined;
}>;
/** `inbox.undo`: take back the last adopt or untrack of this item; of a batch act's item (2.172.0), the whole act. */
export declare const inboxUndoParams: z.ZodObject<{
    module: z.ZodString;
    id: z.ZodString;
    project: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    id: string;
    module: string;
    project?: number | undefined;
}, {
    id: string;
    module: string;
    project?: number | undefined;
}>;
export declare const inboxUndoResult: z.ZodObject<{
    outcome: z.ZodEnum<["done", "declined"]>;
    changed: z.ZodDefault<z.ZodNumber>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "done" | "declined";
    changed: number;
}, {
    outcome: "done" | "declined";
    why?: string | undefined;
    changed?: number | undefined;
}>;
/** `inbox.adoptMany`: the refs, and the space to file them in. On the person's press only. */
export declare const inboxAdoptManyParams: z.ZodEffects<z.ZodObject<{
    refs: z.ZodEffects<z.ZodArray<z.ZodString, "many">, string[], string[]>;
    epic: z.ZodString;
    parts: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    /** The space at any depth, by ids, with the `epic` it is in (its first id), as `inbox.adopt`'s. */
    space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    project: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    epic: string;
    parts: string[];
    refs: string[];
    space?: string[] | undefined;
    project?: number | undefined;
}, {
    epic: string;
    refs: string[];
    space?: string[] | undefined;
    parts?: string[] | undefined;
    project?: number | undefined;
}>, {
    epic: string;
    parts: string[];
    refs: string[];
    space?: string[] | undefined;
    project?: number | undefined;
}, {
    epic: string;
    refs: string[];
    space?: string[] | undefined;
    parts?: string[] | undefined;
    project?: number | undefined;
}>;
export type InboxAdoptManyParams = z.infer<typeof inboxAdoptManyParams>;
/** `inbox.untrackMany`: the refs to tell nothing more about. On the person's press only. */
export declare const inboxUntrackManyParams: z.ZodObject<{
    refs: z.ZodEffects<z.ZodArray<z.ZodString, "many">, string[], string[]>;
    project: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    refs: string[];
    project?: number | undefined;
}, {
    refs: string[];
    project?: number | undefined;
}>;
export type InboxUntrackManyParams = z.infer<typeof inboxUntrackManyParams>;
/** What a batch act did: one act, its Undo, and the refs it left. */
export declare const inboxBatchResult: z.ZodObject<{
    /** `done`: the act was taken (some refs may be in `left`); `declined`: nothing changed, `why` says why. */
    outcome: z.ZodEnum<["done", "declined"]>;
    /** How many refs it changed. */
    changed: z.ZodDefault<z.ZodNumber>;
    /** The Inbox item the act is: `inbox.undo` of it takes the whole act back. Null when nothing changed. */
    act: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        module: z.ZodString;
        id: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        module: string;
    }, {
        id: string;
        module: string;
    }>>>;
    /** What it did, in one line (the act's item says the same). */
    said: z.ZodDefault<z.ZodString>;
    /** The refs it did not act on, each with why. */
    left: z.ZodDefault<z.ZodArray<z.ZodObject<{
        ref: z.ZodString;
        why: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        why: string;
        ref: string;
    }, {
        why: string;
        ref: string;
    }>, "many">>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    act: {
        id: string;
        module: string;
    } | null;
    outcome: "done" | "declined";
    said: string;
    changed: number;
    left: {
        why: string;
        ref: string;
    }[];
}, {
    outcome: "done" | "declined";
    why?: string | undefined;
    act?: {
        id: string;
        module: string;
    } | null | undefined;
    said?: string | undefined;
    changed?: number | undefined;
    left?: {
        why: string;
        ref: string;
    }[] | undefined;
}>;
export type InboxBatchResult = z.infer<typeof inboxBatchResult>;
export declare const inboxAdoptManyResult: z.ZodObject<{
    /** `done`: the act was taken (some refs may be in `left`); `declined`: nothing changed, `why` says why. */
    outcome: z.ZodEnum<["done", "declined"]>;
    /** How many refs it changed. */
    changed: z.ZodDefault<z.ZodNumber>;
    /** The Inbox item the act is: `inbox.undo` of it takes the whole act back. Null when nothing changed. */
    act: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        module: z.ZodString;
        id: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        module: string;
    }, {
        id: string;
        module: string;
    }>>>;
    /** What it did, in one line (the act's item says the same). */
    said: z.ZodDefault<z.ZodString>;
    /** The refs it did not act on, each with why. */
    left: z.ZodDefault<z.ZodArray<z.ZodObject<{
        ref: z.ZodString;
        why: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        why: string;
        ref: string;
    }, {
        why: string;
        ref: string;
    }>, "many">>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    act: {
        id: string;
        module: string;
    } | null;
    outcome: "done" | "declined";
    said: string;
    changed: number;
    left: {
        why: string;
        ref: string;
    }[];
}, {
    outcome: "done" | "declined";
    why?: string | undefined;
    act?: {
        id: string;
        module: string;
    } | null | undefined;
    said?: string | undefined;
    changed?: number | undefined;
    left?: {
        why: string;
        ref: string;
    }[] | undefined;
}>;
export declare const inboxUntrackManyResult: z.ZodObject<{
    /** `done`: the act was taken (some refs may be in `left`); `declined`: nothing changed, `why` says why. */
    outcome: z.ZodEnum<["done", "declined"]>;
    /** How many refs it changed. */
    changed: z.ZodDefault<z.ZodNumber>;
    /** The Inbox item the act is: `inbox.undo` of it takes the whole act back. Null when nothing changed. */
    act: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        module: z.ZodString;
        id: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        module: string;
    }, {
        id: string;
        module: string;
    }>>>;
    /** What it did, in one line (the act's item says the same). */
    said: z.ZodDefault<z.ZodString>;
    /** The refs it did not act on, each with why. */
    left: z.ZodDefault<z.ZodArray<z.ZodObject<{
        ref: z.ZodString;
        why: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        why: string;
        ref: string;
    }, {
        why: string;
        ref: string;
    }>, "many">>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    act: {
        id: string;
        module: string;
    } | null;
    outcome: "done" | "declined";
    said: string;
    changed: number;
    left: {
        why: string;
        ref: string;
    }[];
}, {
    outcome: "done" | "declined";
    why?: string | undefined;
    act?: {
        id: string;
        module: string;
    } | null | undefined;
    said?: string | undefined;
    changed?: number | undefined;
    left?: {
        why: string;
        ref: string;
    }[] | undefined;
}>;
/**
 * 2.114.0. The project's notice board (`notices.ts`), as the Inbox's page shows it. Reading needs no
 * press; keeping, declining, ending, writing, replying and turning a module's notices off are the
 * person's alone, each on a fresh press. A notice is not an Inbox item: it makes no sound and is not
 * counted, but for a proposal to make one permanent (`inboxItemSchema.notice`). A host says
 * `kehikot.inbox` `changed` when the board changes too.
 */
export declare const inboxNoticesParams: z.ZodObject<{
    project: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    project?: number | undefined;
}, {
    project?: number | undefined;
}>;
/**
 * A notice as the page draws it: its fields, and the host's words about it. `here`: it is for the kehikko
 * or space the frame stands in (or the project). `place`, `icon`: its author's, as an Inbox item's.
 * `replies`: its session can be written to now (`inbox.noticeReply`).
 */
export declare const inboxNoticeSchema: z.ZodEffects<z.ZodObject<{
    id: z.ZodNumber;
    rev: z.ZodDefault<z.ZodNumber>;
    at: z.ZodString;
    until: z.ZodNullable<z.ZodString>;
    text: z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>;
    about: z.ZodCatch<z.ZodDefault<z.ZodObject<{
        paths: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
        refs: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
        branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
    }, "strip", z.ZodTypeAny, {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    }, {
        branch?: unknown;
        space?: unknown;
        refs?: unknown;
        paths?: unknown;
    }>>>;
    to: z.ZodEffects<z.ZodObject<{
        project: z.ZodOptional<z.ZodLiteral<true>>;
        place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
            epic: z.ZodOptional<z.ZodString>;
            parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodOptional<z.ZodString>;
            space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        }, "strip", z.ZodTypeAny, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>;
    from: z.ZodObject<{
        module: z.ZodString;
        name: z.ZodCatch<z.ZodString>;
        session: z.ZodNullable<z.ZodString>;
        place: z.ZodObject<{
            epic: z.ZodNullable<z.ZodString>;
            parts: z.ZodCatch<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodNullable<z.ZodString>;
            space: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>>;
        }, "strip", z.ZodTypeAny, {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        }, {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        }>;
        person: z.ZodCatch<z.ZodDefault<z.ZodBoolean>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
        person: boolean;
        session: string | null;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        };
    }, {
        module: string;
        session: string | null;
        place: {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        };
        name?: unknown;
        person?: unknown;
    }>;
    permanent: z.ZodDefault<z.ZodBoolean>;
    wants: z.ZodCatch<z.ZodOptional<z.ZodLiteral<"permanent">>>;
    stale: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
} & {
    here: z.ZodDefault<z.ZodBoolean>;
    place: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        /** 2.142.0: `[]` is Root, the project itself (a page says `ROOT_SPACE_NAME`); absent, the item names no space. */
        space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodCatch<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            id: string;
        }, {
            id: string;
            name?: unknown;
        }>, "many">>>;
        kehikko: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        space?: {
            name: string;
            id: string;
        }[] | undefined;
        kehikko?: string | undefined;
    }, {
        space?: unknown;
        kehikko?: unknown;
    }>>>;
    icon: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    replies: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    at: string;
    id: number;
    text: string;
    until: string | null;
    about: {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    };
    to: {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    };
    from: {
        name: string;
        module: string;
        person: boolean;
        session: string | null;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        };
    };
    here: boolean;
    rev: number;
    replies: boolean;
    permanent: boolean;
    place?: {
        space?: {
            name: string;
            id: string;
        }[] | undefined;
        kehikko?: string | undefined;
    } | undefined;
    icon?: string | undefined;
    wants?: "permanent" | undefined;
    stale?: true | undefined;
}, {
    at: string;
    id: number;
    text: string;
    until: string | null;
    to: {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    };
    from: {
        module: string;
        session: string | null;
        place: {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        };
        name?: unknown;
        person?: unknown;
    };
    about?: unknown;
    place?: unknown;
    icon?: unknown;
    here?: boolean | undefined;
    rev?: number | undefined;
    replies?: boolean | undefined;
    permanent?: boolean | undefined;
    wants?: unknown;
    stale?: unknown;
}>, {
    at: string;
    id: number;
    text: string;
    until: string | null;
    about: {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    };
    to: {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    };
    from: {
        name: string;
        module: string;
        person: boolean;
        session: string | null;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        };
    };
    here: boolean;
    rev: number;
    replies: boolean;
    permanent: boolean;
    place?: {
        space?: {
            name: string;
            id: string;
        }[] | undefined;
        kehikko?: string | undefined;
    } | undefined;
    icon?: string | undefined;
    wants?: "permanent" | undefined;
    stale?: true | undefined;
}, {
    at: string;
    id: number;
    text: string;
    until: string | null;
    to: {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    };
    from: {
        module: string;
        session: string | null;
        place: {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        };
        name?: unknown;
        person?: unknown;
    };
    about?: unknown;
    place?: unknown;
    icon?: unknown;
    here?: boolean | undefined;
    rev?: number | undefined;
    replies?: boolean | undefined;
    permanent?: boolean | undefined;
    wants?: unknown;
    stale?: unknown;
}>;
export type InboxNotice = z.infer<typeof inboxNoticeSchema>;
/** Two live sessions that share something, seen from outside both: `one` and the other (`with`). Facts, shown apart from the notices. */
export declare const inboxOverlapSchema: z.ZodObject<{
    kind: z.ZodEnum<["space", "folder", "branch", "ref"]>;
    at: z.ZodString;
    with: z.ZodObject<{
        module: z.ZodString;
        session: z.ZodString;
    } & {
        name: z.ZodCatch<z.ZodString>;
        place: z.ZodCatch<z.ZodDefault<z.ZodNullable<z.ZodObject<{
            epic: z.ZodNullable<z.ZodString>;
            parts: z.ZodCatch<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodNullable<z.ZodString>;
            space: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>>;
        }, "strip", z.ZodTypeAny, {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        }, {
            epic: string | null;
            kehikko: string | null;
            space?: unknown;
            parts?: unknown;
        }>>>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
        session: string;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        } | null;
    }, {
        module: string;
        session: string;
        name?: unknown;
        place?: unknown;
    }>;
} & {
    one: z.ZodObject<{
        module: z.ZodString;
        session: z.ZodString;
    } & {
        name: z.ZodCatch<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
        session: string;
    }, {
        module: string;
        session: string;
        name?: unknown;
    }>;
}, "strip", z.ZodTypeAny, {
    at: string;
    with: {
        name: string;
        module: string;
        session: string;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | null | undefined;
        } | null;
    };
    one: {
        name: string;
        module: string;
        session: string;
    };
    kind: "branch" | "space" | "ref" | "folder";
}, {
    at: string;
    with: {
        module: string;
        session: string;
        name?: unknown;
        place?: unknown;
    };
    one: {
        module: string;
        session: string;
        name?: unknown;
    };
    kind: "branch" | "space" | "ref" | "folder";
}>;
export type InboxOverlap = z.infer<typeof inboxOverlapSchema>;
/** How many notices and overlaps an answer carries at most. */
export declare const INBOX_NOTICES_MAX = 200;
/**
 * `inbox.notices`: `rev` the board's; `notices` every open one, in `noticeOrder`; `overlaps`; `off` the
 * modules whose notices the person turned off; `ended` how many ended in `NOTICE_LIMITS.ENDED_KEPT_MS`.
 */
export declare const inboxNoticesResult: z.ZodObject<{
    rev: z.ZodNumber;
    notices: z.ZodDefault<z.ZodArray<z.ZodEffects<z.ZodObject<{
        id: z.ZodNumber;
        rev: z.ZodDefault<z.ZodNumber>;
        at: z.ZodString;
        until: z.ZodNullable<z.ZodString>;
        text: z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>;
        about: z.ZodCatch<z.ZodDefault<z.ZodObject<{
            paths: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
            refs: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>>;
            branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
        }, "strip", z.ZodTypeAny, {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        }, {
            branch?: unknown;
            space?: unknown;
            refs?: unknown;
            paths?: unknown;
        }>>>;
        to: z.ZodEffects<z.ZodObject<{
            project: z.ZodOptional<z.ZodLiteral<true>>;
            place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                epic: z.ZodOptional<z.ZodString>;
                parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                kehikko: z.ZodOptional<z.ZodString>;
                space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            }, "strip", z.ZodTypeAny, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>>;
        }, "strip", z.ZodTypeAny, {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }, {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }>, {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }, {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }>;
        from: z.ZodObject<{
            module: z.ZodString;
            name: z.ZodCatch<z.ZodString>;
            session: z.ZodNullable<z.ZodString>;
            place: z.ZodObject<{
                epic: z.ZodNullable<z.ZodString>;
                parts: z.ZodCatch<z.ZodArray<z.ZodString, "many">>;
                kehikko: z.ZodNullable<z.ZodString>;
                space: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>>;
            }, "strip", z.ZodTypeAny, {
                epic: string | null;
                parts: string[];
                kehikko: string | null;
                space?: string[] | null | undefined;
            }, {
                epic: string | null;
                kehikko: string | null;
                space?: unknown;
                parts?: unknown;
            }>;
            person: z.ZodCatch<z.ZodDefault<z.ZodBoolean>>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            module: string;
            person: boolean;
            session: string | null;
            place: {
                epic: string | null;
                parts: string[];
                kehikko: string | null;
                space?: string[] | null | undefined;
            };
        }, {
            module: string;
            session: string | null;
            place: {
                epic: string | null;
                kehikko: string | null;
                space?: unknown;
                parts?: unknown;
            };
            name?: unknown;
            person?: unknown;
        }>;
        permanent: z.ZodDefault<z.ZodBoolean>;
        wants: z.ZodCatch<z.ZodOptional<z.ZodLiteral<"permanent">>>;
        stale: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
    } & {
        here: z.ZodDefault<z.ZodBoolean>;
        place: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            /** 2.142.0: `[]` is Root, the project itself (a page says `ROOT_SPACE_NAME`); absent, the item names no space. */
            space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodCatch<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                name: string;
                id: string;
            }, {
                id: string;
                name?: unknown;
            }>, "many">>>;
            kehikko: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            space?: {
                name: string;
                id: string;
            }[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: unknown;
            kehikko?: unknown;
        }>>>;
        icon: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        replies: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        at: string;
        id: number;
        text: string;
        until: string | null;
        about: {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        };
        to: {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        };
        from: {
            name: string;
            module: string;
            person: boolean;
            session: string | null;
            place: {
                epic: string | null;
                parts: string[];
                kehikko: string | null;
                space?: string[] | null | undefined;
            };
        };
        here: boolean;
        rev: number;
        replies: boolean;
        permanent: boolean;
        place?: {
            space?: {
                name: string;
                id: string;
            }[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
        icon?: string | undefined;
        wants?: "permanent" | undefined;
        stale?: true | undefined;
    }, {
        at: string;
        id: number;
        text: string;
        until: string | null;
        to: {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        };
        from: {
            module: string;
            session: string | null;
            place: {
                epic: string | null;
                kehikko: string | null;
                space?: unknown;
                parts?: unknown;
            };
            name?: unknown;
            person?: unknown;
        };
        about?: unknown;
        place?: unknown;
        icon?: unknown;
        here?: boolean | undefined;
        rev?: number | undefined;
        replies?: boolean | undefined;
        permanent?: boolean | undefined;
        wants?: unknown;
        stale?: unknown;
    }>, {
        at: string;
        id: number;
        text: string;
        until: string | null;
        about: {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        };
        to: {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        };
        from: {
            name: string;
            module: string;
            person: boolean;
            session: string | null;
            place: {
                epic: string | null;
                parts: string[];
                kehikko: string | null;
                space?: string[] | null | undefined;
            };
        };
        here: boolean;
        rev: number;
        replies: boolean;
        permanent: boolean;
        place?: {
            space?: {
                name: string;
                id: string;
            }[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
        icon?: string | undefined;
        wants?: "permanent" | undefined;
        stale?: true | undefined;
    }, {
        at: string;
        id: number;
        text: string;
        until: string | null;
        to: {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        };
        from: {
            module: string;
            session: string | null;
            place: {
                epic: string | null;
                kehikko: string | null;
                space?: unknown;
                parts?: unknown;
            };
            name?: unknown;
            person?: unknown;
        };
        about?: unknown;
        place?: unknown;
        icon?: unknown;
        here?: boolean | undefined;
        rev?: number | undefined;
        replies?: boolean | undefined;
        permanent?: boolean | undefined;
        wants?: unknown;
        stale?: unknown;
    }>, "many">>;
    overlaps: z.ZodDefault<z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<["space", "folder", "branch", "ref"]>;
        at: z.ZodString;
        with: z.ZodObject<{
            module: z.ZodString;
            session: z.ZodString;
        } & {
            name: z.ZodCatch<z.ZodString>;
            place: z.ZodCatch<z.ZodDefault<z.ZodNullable<z.ZodObject<{
                epic: z.ZodNullable<z.ZodString>;
                parts: z.ZodCatch<z.ZodArray<z.ZodString, "many">>;
                kehikko: z.ZodNullable<z.ZodString>;
                space: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>>;
            }, "strip", z.ZodTypeAny, {
                epic: string | null;
                parts: string[];
                kehikko: string | null;
                space?: string[] | null | undefined;
            }, {
                epic: string | null;
                kehikko: string | null;
                space?: unknown;
                parts?: unknown;
            }>>>>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            module: string;
            session: string;
            place: {
                epic: string | null;
                parts: string[];
                kehikko: string | null;
                space?: string[] | null | undefined;
            } | null;
        }, {
            module: string;
            session: string;
            name?: unknown;
            place?: unknown;
        }>;
    } & {
        one: z.ZodObject<{
            module: z.ZodString;
            session: z.ZodString;
        } & {
            name: z.ZodCatch<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            module: string;
            session: string;
        }, {
            module: string;
            session: string;
            name?: unknown;
        }>;
    }, "strip", z.ZodTypeAny, {
        at: string;
        with: {
            name: string;
            module: string;
            session: string;
            place: {
                epic: string | null;
                parts: string[];
                kehikko: string | null;
                space?: string[] | null | undefined;
            } | null;
        };
        one: {
            name: string;
            module: string;
            session: string;
        };
        kind: "branch" | "space" | "ref" | "folder";
    }, {
        at: string;
        with: {
            module: string;
            session: string;
            name?: unknown;
            place?: unknown;
        };
        one: {
            module: string;
            session: string;
            name?: unknown;
        };
        kind: "branch" | "space" | "ref" | "folder";
    }>, "many">>;
    off: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        name: string;
        id: string;
    }, {
        name: string;
        id: string;
    }>, "many">>;
    ended: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    ended: number;
    rev: number;
    notices: {
        at: string;
        id: number;
        text: string;
        until: string | null;
        about: {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        };
        to: {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        };
        from: {
            name: string;
            module: string;
            person: boolean;
            session: string | null;
            place: {
                epic: string | null;
                parts: string[];
                kehikko: string | null;
                space?: string[] | null | undefined;
            };
        };
        here: boolean;
        rev: number;
        replies: boolean;
        permanent: boolean;
        place?: {
            space?: {
                name: string;
                id: string;
            }[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
        icon?: string | undefined;
        wants?: "permanent" | undefined;
        stale?: true | undefined;
    }[];
    overlaps: {
        at: string;
        with: {
            name: string;
            module: string;
            session: string;
            place: {
                epic: string | null;
                parts: string[];
                kehikko: string | null;
                space?: string[] | null | undefined;
            } | null;
        };
        one: {
            name: string;
            module: string;
            session: string;
        };
        kind: "branch" | "space" | "ref" | "folder";
    }[];
    off: {
        name: string;
        id: string;
    }[];
}, {
    rev: number;
    ended?: number | undefined;
    notices?: {
        at: string;
        id: number;
        text: string;
        until: string | null;
        to: {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        };
        from: {
            module: string;
            session: string | null;
            place: {
                epic: string | null;
                kehikko: string | null;
                space?: unknown;
                parts?: unknown;
            };
            name?: unknown;
            person?: unknown;
        };
        about?: unknown;
        place?: unknown;
        icon?: unknown;
        here?: boolean | undefined;
        rev?: number | undefined;
        replies?: boolean | undefined;
        permanent?: boolean | undefined;
        wants?: unknown;
        stale?: unknown;
    }[] | undefined;
    overlaps?: {
        at: string;
        with: {
            module: string;
            session: string;
            name?: unknown;
            place?: unknown;
        };
        one: {
            module: string;
            session: string;
            name?: unknown;
        };
        kind: "branch" | "space" | "ref" | "folder";
    }[] | undefined;
    off?: {
        name: string;
        id: string;
    }[] | undefined;
}>;
export type InboxNoticesResult = z.infer<typeof inboxNoticesResult>;
/**
 * The person's act on one notice, on their press. `keep`: it is permanent from now on (proposed or not),
 * frozen as it reads. `decline`: the proposal is taken off; it stays temporary. `end`: it is taken down,
 * whoever posted it. `rev` is the one the page DREW: a host that holds another answers `changed` and does
 * nothing, so that what is kept is what the person read. `end` takes it as it is.
 */
export declare const INBOX_NOTICE_ACTS: readonly ["keep", "decline", "end"];
export type InboxNoticeAct = (typeof INBOX_NOTICE_ACTS)[number];
export declare const inboxNoticeActParams: z.ZodEffects<z.ZodObject<{
    do: z.ZodEnum<["keep", "decline", "end"]>;
    id: z.ZodNumber;
    rev: z.ZodOptional<z.ZodNumber>;
    project: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    id: number;
    do: "keep" | "decline" | "end";
    project?: number | undefined;
    rev?: number | undefined;
}, {
    id: number;
    do: "keep" | "decline" | "end";
    project?: number | undefined;
    rev?: number | undefined;
}>, {
    id: number;
    do: "keep" | "decline" | "end";
    project?: number | undefined;
    rev?: number | undefined;
}, {
    id: number;
    do: "keep" | "decline" | "end";
    project?: number | undefined;
    rev?: number | undefined;
}>;
export declare const inboxNoticeActResult: z.ZodObject<{
    outcome: z.ZodEnum<["done", "changed", "declined", "no-such-notice"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "done" | "declined" | "changed" | "no-such-notice";
}, {
    outcome: "done" | "declined" | "changed" | "no-such-notice";
    why?: string | undefined;
}>;
export type InboxNoticeActResult = z.infer<typeof inboxNoticeActResult>;
/**
 * A notice the PERSON writes (`from.person`), on their press: `permanent`, or for `minutes` (default as
 * any). With `id` and the `rev` drawn: change one they wrote, whole. Never another's: that is ended.
 */
export declare const inboxNoticeWriteParams: z.ZodEffects<z.ZodEffects<z.ZodObject<{
    text: z.ZodEffects<z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>, string, string>;
    about: z.ZodOptional<z.ZodObject<{
        paths: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
        refs: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
        branch: z.ZodOptional<z.ZodString>;
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strip", z.ZodTypeAny, {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    }, {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    }>>;
    to: z.ZodOptional<z.ZodEffects<z.ZodObject<{
        project: z.ZodOptional<z.ZodLiteral<true>>;
        place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
            epic: z.ZodOptional<z.ZodString>;
            parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodOptional<z.ZodString>;
            space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        }, "strip", z.ZodTypeAny, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }, {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }, {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    }>>;
    minutes: z.ZodOptional<z.ZodNumber>;
    permanent: z.ZodDefault<z.ZodBoolean>;
    id: z.ZodOptional<z.ZodNumber>;
    rev: z.ZodOptional<z.ZodNumber>;
    project: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    text: string;
    permanent: boolean;
    id?: number | undefined;
    about?: {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    } | undefined;
    to?: {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    } | undefined;
    project?: number | undefined;
    rev?: number | undefined;
    minutes?: number | undefined;
}, {
    text: string;
    id?: number | undefined;
    about?: {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    } | undefined;
    to?: {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    } | undefined;
    project?: number | undefined;
    rev?: number | undefined;
    permanent?: boolean | undefined;
    minutes?: number | undefined;
}>, {
    text: string;
    permanent: boolean;
    id?: number | undefined;
    about?: {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    } | undefined;
    to?: {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    } | undefined;
    project?: number | undefined;
    rev?: number | undefined;
    minutes?: number | undefined;
}, {
    text: string;
    id?: number | undefined;
    about?: {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    } | undefined;
    to?: {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    } | undefined;
    project?: number | undefined;
    rev?: number | undefined;
    permanent?: boolean | undefined;
    minutes?: number | undefined;
}>, {
    text: string;
    permanent: boolean;
    id?: number | undefined;
    about?: {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    } | undefined;
    to?: {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    } | undefined;
    project?: number | undefined;
    rev?: number | undefined;
    minutes?: number | undefined;
}, {
    text: string;
    id?: number | undefined;
    about?: {
        branch?: string | undefined;
        space?: string[] | undefined;
        refs?: string[] | undefined;
        paths?: string[] | undefined;
    } | undefined;
    to?: {
        project?: true | undefined;
        place?: {
            space?: string[] | undefined;
            epic?: string | undefined;
            parts?: string[] | undefined;
            kehikko?: string | undefined;
        } | undefined;
    } | undefined;
    project?: number | undefined;
    rev?: number | undefined;
    permanent?: boolean | undefined;
    minutes?: number | undefined;
}>;
export declare const inboxNoticeWriteResult: z.ZodObject<{
    outcome: z.ZodEnum<["posted", "changed", "declined", "no-such-notice"]>;
    id: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    id: number | null;
    why: string;
    outcome: "declined" | "changed" | "no-such-notice" | "posted";
}, {
    outcome: "declined" | "changed" | "no-such-notice" | "posted";
    id?: number | null | undefined;
    why?: string | undefined;
}>;
export type InboxNoticeWriteResult = z.infer<typeof inboxNoticeWriteResult>;
/**
 * The person's reply to a notice's author, on their press: sent to its session as the person's own
 * message (as `inbox.answer` is: `from.person`, by `INBOX_VIA`, `answers` the notice's text). Declined for
 * one with no session (a module's own, the person's) or one closed for good. The notice stays.
 */
export declare const inboxNoticeReplyParams: z.ZodObject<{
    id: z.ZodNumber;
    body: z.ZodString;
    project: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    id: number;
    body: string;
    project?: number | undefined;
}, {
    id: number;
    body: string;
    project?: number | undefined;
}>;
export declare const inboxNoticeReplyResult: z.ZodObject<{
    outcome: z.ZodEnum<["sent", "declined", "no-such-notice"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "sent" | "declined" | "no-such-notice";
}, {
    outcome: "sent" | "declined" | "no-such-notice";
    why?: string | undefined;
}>;
export type InboxNoticeReplyResult = z.infer<typeof inboxNoticeReplyResult>;
/**
 * The person's "notices" switch for one module, machine-wide, on their press. `use: false`: the host takes
 * no notice from it or its sessions, shows theirs to no session (they are still listed here, and end as
 * any), and hands its sessions no board. `true`: as before.
 */
export declare const inboxNoticeUseParams: z.ZodObject<{
    module: z.ZodString;
    use: z.ZodBoolean;
}, "strip", z.ZodTypeAny, {
    module: string;
    use: boolean;
}, {
    module: string;
    use: boolean;
}>;
export declare const inboxNoticeUseResult: z.ZodObject<{
    outcome: z.ZodEnum<["done", "declined"]>;
    changed: z.ZodDefault<z.ZodNumber>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "done" | "declined";
    changed: number;
}, {
    outcome: "done" | "declined";
    why?: string | undefined;
    changed?: number | undefined;
}>;
