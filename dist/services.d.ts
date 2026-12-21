import { z } from './zod.js';
import type { SpaceLike } from './spaces.js';
import { type ConversationPlace } from './inbox.js';
/**
 * 2.81.0. SERVICES: one module provides a service, others consume it, and neither names the other.
 *
 * - **The provider** says, at the top level of its manifest, which services it provides and, for each,
 *   a DESCRIPTOR in the shape that service's schema gives (`services: { 'work.queue': {...} }`). Its own
 *   program paths, tool names and words live only there.
 * - **The host** answers a consumer's `services.find { service }` (under `services:read`) with the
 *   modules that provide it and are in use, each with its descriptor, and whether it is placed on the
 *   kehikko asked about. It names no module of its own accord.
 * - **The consumer** reads a descriptor with the service's schema (`serviceDescriptor`), and with no
 *   provider, or none whose descriptor parses, does without. It never hard-codes the provider's id,
 *   name, program or tools.
 *
 * A new service is an entry in `SERVICES` with its schema: nothing else changes, in the host or in the
 * wire. A host carries a service it does not know as it came. Design notes: docs/services.md.
 */
/** A service's name: lowercase words joined by dots (`work.queue`). */
export declare const SERVICE_NAME: RegExp;
export declare const serviceName: z.ZodString;
/** The kinds of heavy work, each one word. A consumer classifies what it sees into one; a provider says which it takes. */
export declare const WORK_KINDS: readonly ["test", "typecheck", "build", "install"];
export type WorkKind = (typeof WORK_KINDS)[number];
/** Where the command goes in a run line. */
export declare const WORK_COMMAND = "{command}";
/** Where what a leased dev server is goes in a lease line, shell-quoted: optional (`{label}`). */
export declare const WORK_LABEL = "{label}";
/**
 * 2.171.0. Where how many ports one lease holds goes in a lease line (`{ports}`, a number from 1 to
 * `LEASE_PORTS_MOST`): a consumer that runs several processes for one thing (a try's processes) takes ONE lease with
 * all their ports. The command then has them all: `PORT` the first, `PORTS` every one, space-separated, in order, and
 * `PORT_1` … `PORT_<n>`. A line without it leases one port.
 */
export declare const WORK_PORTS = "{ports}";
/** 2.171.0. How many ports one lease may hold. */
export declare const LEASE_PORTS_MOST = 8;
/**
 * 2.171.0. Where a lease line says the lease is a person's own press (`{person}`), filled with the provider's flag
 * and the host's pass for that press (`press.pass`, `press-pass.ts`), or with nothing: a lease the person asked for (a
 * module's button they pressed) is shown as theirs and not held to the limit the provider keeps for agents. The
 * provider asks the host whether the pass is the person's (`vouchPressPass`) and refuses the flag without one: a
 * flag alone proves nothing.
 */
export declare const WORK_PERSON = "{person}";
/**
 * 2.171.0. A lease line with its places filled: the command and label shell-quoted by the caller (`quote`), the ports
 * as a number, and `{person}` as the provider's `personFlag` followed by the host's pass for the person's press, else
 * nothing. Pure.
 */
export declare function leaseLineFor(line: string, fill: {
    command: string;
    label: string;
    ports?: number;
    personPass?: string | null;
    personFlag?: string;
    quote: (word: string) => string;
}): string;
/**
 * 2.86.0. What a work queue wants handed to it, for one kind of work: a consumer that watches processes
 * flags a run of that kind started outside the queue only when the rule holds (`wantsQueued`).
 *
 * - `minCpu`: CPU, in percent of one core (so above 100 on several cores), the run has to use…
 * - `sustainedSeconds`: …for at least this long without dropping below it. A short spike is not flagged.
 * - `wholeSuiteOnly`: for tests, flag only a run of the whole suite — a test command with no file
 *   arguments, or only folders (`bun test`, `vitest run`, `bun test test/`), not `bun test a.test.ts`
 *   or one filtered by name (`wholeSuite`). Ignored for other kinds.
 *
 * A field left out takes its default (`WORK_WANT_DEFAULTS`).
 */
export declare const workWantSchema: z.ZodObject<{
    minCpu: z.ZodOptional<z.ZodNumber>;
    sustainedSeconds: z.ZodOptional<z.ZodNumber>;
    wholeSuiteOnly: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    minCpu?: number | undefined;
    sustainedSeconds?: number | undefined;
    wholeSuiteOnly?: boolean | undefined;
}, {
    minCpu?: number | undefined;
    sustainedSeconds?: number | undefined;
    wholeSuiteOnly?: boolean | undefined;
}>;
export type WorkWantRule = z.infer<typeof workWantSchema>;
/** What a field of a `wants` rule is when the provider leaves it out: 80% of a core for 20 s; tests only as whole suites. */
export declare const WORK_WANT_DEFAULTS: {
    readonly minCpu: 80;
    readonly sustainedSeconds: 20;
    readonly wholeSuiteOnly: true;
};
/** A rule with every field filled in. */
export interface WorkWant {
    minCpu: number;
    sustainedSeconds: number;
    wholeSuiteOnly: boolean;
}
/**
 * `work.queue`: a module that runs heavy work — test suites, typechecks, builds, big installs — in turn,
 * so that sessions on this computer do not collide.
 *
 * - `name`: what it is called where it is told about (`Queue`). A consumer says this, never its own word.
 * - `run`: for each kind of work it takes (`WORK_KINDS`), the shell line that hands it a command of that
 *   kind, `{command}` where the command goes, run from the folder the command was started in. A kind not
 *   listed is not taken.
 * - `cli`: its command-line program, as a path a shell can run, for a session whose tools are gone.
 * - `tool`: the MCP tool an agent calls instead of the shell, when it has one.
 * - `direct`: what in front of a command makes it run directly after all (`KEHIKOT_DIRECT=1`), for a
 *   guard's words.
 * - `marks`: text an ancestor's command line contains when a process is one of its own runs (its runner's
 *   wrapper line, its program's name), so a consumer that watches processes does not flag work in turn.
 * - `wants` (2.86.0): which work started outside it the provider wants handed to it, per kind of work
 *   (`workWantSchema`). A kind not listed is not wanted: a consumer does not flag it. With no `wants` at
 *   all, every kind in `run` is wanted under the defaults (`WORK_WANT_DEFAULTS`). Read it with
 *   `workWant` and judge a run with `wantsQueued`; never by your own numbers.
 * - `lease` (2.165.0): the shell line that runs a dev server in one of its leased slots (`leaseLine`): `{command}`
 *   where the command goes, `{label}` where what it is goes; the port is in `PORT`; ending the line releases
 *   the slot. With no `lease`, it leases nothing to a consumer. 2.171.0: `{ports}` (`WORK_PORTS`) where how many
 *   ports the one lease holds goes, and `{person}` (`WORK_PERSON`) where `personFlag` goes on a person's own press;
 *   fill it with `leaseLineFor`. A line without `{ports}` leases one port per line.
 * - `hold` (2.110.0): where the host asks it to hold an app restart behind the runs ahead of it
 *   (`workHoldParams`, POST, answered with `workHoldResult`). When the hold's turn comes it tells the host
 *   with `restart.release` `{ token, go: true }`, or `go: false` when the person cancelled it in the queue.
 *   With no `hold`, or no provider, the host restarts at once.
 */
export declare const workQueueSchema: z.ZodObject<{
    name: z.ZodEffects<z.ZodString, string, string>;
    run: z.ZodEffects<z.ZodObject<Record<"test" | "build" | "install" | "typecheck", z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>>>, "strip", z.ZodTypeAny, {
        test?: string | undefined;
        build?: string | undefined;
        install?: string | undefined;
        typecheck?: string | undefined;
    }, {
        test?: string | undefined;
        build?: string | undefined;
        install?: string | undefined;
        typecheck?: string | undefined;
    }>, {
        test?: string | undefined;
        build?: string | undefined;
        install?: string | undefined;
        typecheck?: string | undefined;
    }, {
        test?: string | undefined;
        build?: string | undefined;
        install?: string | undefined;
        typecheck?: string | undefined;
    }>;
    cli: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    tool: z.ZodOptional<z.ZodString>;
    direct: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    marks: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    wants: z.ZodOptional<z.ZodObject<Record<"test" | "build" | "install" | "typecheck", z.ZodOptional<z.ZodObject<{
        minCpu: z.ZodOptional<z.ZodNumber>;
        sustainedSeconds: z.ZodOptional<z.ZodNumber>;
        wholeSuiteOnly: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        minCpu?: number | undefined;
        sustainedSeconds?: number | undefined;
        wholeSuiteOnly?: boolean | undefined;
    }, {
        minCpu?: number | undefined;
        sustainedSeconds?: number | undefined;
        wholeSuiteOnly?: boolean | undefined;
    }>>>, "strip", z.ZodTypeAny, {
        test?: {
            minCpu?: number | undefined;
            sustainedSeconds?: number | undefined;
            wholeSuiteOnly?: boolean | undefined;
        } | undefined;
        build?: {
            minCpu?: number | undefined;
            sustainedSeconds?: number | undefined;
            wholeSuiteOnly?: boolean | undefined;
        } | undefined;
        install?: {
            minCpu?: number | undefined;
            sustainedSeconds?: number | undefined;
            wholeSuiteOnly?: boolean | undefined;
        } | undefined;
        typecheck?: {
            minCpu?: number | undefined;
            sustainedSeconds?: number | undefined;
            wholeSuiteOnly?: boolean | undefined;
        } | undefined;
    }, {
        test?: {
            minCpu?: number | undefined;
            sustainedSeconds?: number | undefined;
            wholeSuiteOnly?: boolean | undefined;
        } | undefined;
        build?: {
            minCpu?: number | undefined;
            sustainedSeconds?: number | undefined;
            wholeSuiteOnly?: boolean | undefined;
        } | undefined;
        install?: {
            minCpu?: number | undefined;
            sustainedSeconds?: number | undefined;
            wholeSuiteOnly?: boolean | undefined;
        } | undefined;
        typecheck?: {
            minCpu?: number | undefined;
            sustainedSeconds?: number | undefined;
            wholeSuiteOnly?: boolean | undefined;
        } | undefined;
    }>>;
    hold: z.ZodOptional<z.ZodLazy<z.ZodEffects<z.ZodString, string, string>>>;
    lease: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>>;
    /**
     * 2.171.0. With `{person}` in `lease`: what fills it on a person's own press (`--person`). Absent: the line has no
     * place for it, and every lease counts as an agent's.
     */
    personFlag: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    run: {
        test?: string | undefined;
        build?: string | undefined;
        install?: string | undefined;
        typecheck?: string | undefined;
    };
    marks: string[];
    tool?: string | undefined;
    wants?: {
        test?: {
            minCpu?: number | undefined;
            sustainedSeconds?: number | undefined;
            wholeSuiteOnly?: boolean | undefined;
        } | undefined;
        build?: {
            minCpu?: number | undefined;
            sustainedSeconds?: number | undefined;
            wholeSuiteOnly?: boolean | undefined;
        } | undefined;
        install?: {
            minCpu?: number | undefined;
            sustainedSeconds?: number | undefined;
            wholeSuiteOnly?: boolean | undefined;
        } | undefined;
        typecheck?: {
            minCpu?: number | undefined;
            sustainedSeconds?: number | undefined;
            wholeSuiteOnly?: boolean | undefined;
        } | undefined;
    } | undefined;
    cli?: string | undefined;
    direct?: string | undefined;
    hold?: string | undefined;
    lease?: string | undefined;
    personFlag?: string | undefined;
}, {
    name: string;
    run: {
        test?: string | undefined;
        build?: string | undefined;
        install?: string | undefined;
        typecheck?: string | undefined;
    };
    tool?: string | undefined;
    wants?: {
        test?: {
            minCpu?: number | undefined;
            sustainedSeconds?: number | undefined;
            wholeSuiteOnly?: boolean | undefined;
        } | undefined;
        build?: {
            minCpu?: number | undefined;
            sustainedSeconds?: number | undefined;
            wholeSuiteOnly?: boolean | undefined;
        } | undefined;
        install?: {
            minCpu?: number | undefined;
            sustainedSeconds?: number | undefined;
            wholeSuiteOnly?: boolean | undefined;
        } | undefined;
        typecheck?: {
            minCpu?: number | undefined;
            sustainedSeconds?: number | undefined;
            wholeSuiteOnly?: boolean | undefined;
        } | undefined;
    } | undefined;
    cli?: string | undefined;
    direct?: string | undefined;
    marks?: string[] | undefined;
    hold?: string | undefined;
    lease?: string | undefined;
    personFlag?: string | undefined;
}>;
export type WorkQueue = z.infer<typeof workQueueSchema>;
/** 2.110.0. The host's own word for one held restart: what `restart.release` gives back. */
export declare const restartToken: z.ZodString;
/**
 * 2.110.0. What the host POSTs to a work queue's `hold`: hold an app restart behind the runs ahead of
 * it. `reason` is why (an update or a plain restart, `RESTART_REASONS`' app ones), `label` what the queue
 * shows the person ("Restart Kehikot to update to 0.7.36"), `token` the host's word for this hold.
 */
export declare const workHoldParams: z.ZodObject<{
    token: z.ZodString;
    reason: z.ZodEnum<["app-update", "app-restart"]>;
    label: z.ZodString;
}, "strip", z.ZodTypeAny, {
    token: string;
    label: string;
    reason: "app-update" | "app-restart";
}, {
    token: string;
    label: string;
    reason: "app-update" | "app-restart";
}>;
export type WorkHoldParams = z.infer<typeof workHoldParams>;
/**
 * 2.110.0. A work queue's answer to a hold: `held` with how many runs are `ahead` of it, or not held
 * (nothing is running or waiting: the host restarts now) with `why` when it would not take it.
 */
export declare const workHoldResult: z.ZodObject<{
    held: z.ZodBoolean;
    ahead: z.ZodDefault<z.ZodNumber>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    held: boolean;
    ahead: number;
}, {
    held: boolean;
    why?: string | undefined;
    ahead?: number | undefined;
}>;
export type WorkHoldResult = z.infer<typeof workHoldResult>;
/**
 * 2.110.0. `restart.release`'s params, from the work queue's server: the restart held under `token` may
 * go now (`go: true`), or the person cancelled it in the queue (`go: false`).
 */
export declare const restartReleaseParams: z.ZodObject<{
    token: z.ZodString;
    go: z.ZodBoolean;
}, "strip", z.ZodTypeAny, {
    token: string;
    go: boolean;
}, {
    token: string;
    go: boolean;
}>;
export type RestartReleaseParams = z.infer<typeof restartReleaseParams>;
/** `restarting` or `cancelled` as asked; `unknown` when the host holds no restart under that token (it went another way). */
export declare const restartReleaseResult: z.ZodObject<{
    outcome: z.ZodEnum<["restarting", "cancelled", "unknown"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "unknown" | "restarting" | "cancelled";
}, {
    outcome: "unknown" | "restarting" | "cancelled";
    why?: string | undefined;
}>;
export type RestartReleaseResult = z.infer<typeof restartReleaseResult>;
/**
 * A tool on the provider's MCP door: the name only. A consumer reaches the door through the module id
 * `services.find` answered (`callServiceTool` behind `/serve`), and calls the tool by the name the
 * descriptor gives, with the arguments this file gives for that operation. It never spells the name.
 */
export declare const serviceTool: z.ZodString;
/** A route on the provider's own origin, `/api/…`: a path, never a URL, so it cannot point elsewhere. */
export declare const servicePath: z.ZodEffects<z.ZodString, string, string>;
/** Where the epic goes in a folder template (`document.proposals`'s `root`). */
export declare const SERVICE_EPIC = "{epic}";
/**
 * 2.136.0. Where the space's folder goes in a folder template: `.kehikot/spaces/<a>/…` (`spaceFolder`), so a
 * document kept in the tree says `{space}/modules/paper`. A template may name `{epic}`, `{space}` or both.
 */
export declare const SERVICE_SPACE = "{space}";
/**
 * `document.proposals` (2.83.0): a module that keeps a document per epic — its source files under one
 * folder — and takes edits to it only as PROPOSALS the person accepts or rejects.
 *
 * - `name`: what it is called where it is told about. Say this, never your own word for it.
 * - `root`: the document's folder for an epic, relative to the project, with `{epic}` where the epic
 *   goes (`documentRoot`). Files of the document are named relative to the PROJECT by `sections`, and
 *   relative to this folder by `source` and `propose`.
 * - `main`: the document's main file, relative to `root`.
 * - `tools`, each called with `{ project, epic }` and:
 *   - `sections`: nothing more. Answers JSON `[{ path, title, level, from, to }]`, `path` relative to
 *     the project, `from`/`to` the section's byte span.
 *   - `source`: `file?` (relative to `root`, default `main`). Answers the file's text exactly as on disk.
 *   - `propose`: `file?`, `find` (exact text, once in the file), `replace`, `why` (one sentence),
 *     `agent?` (the filer's name, the same on every call), `group?` (taken together, all or none).
 *     Answers a sentence; an error result when it was not filed.
 *   - `proposals`: nothing more. Answers one line per proposal not yet answered, then the latest
 *     answered ones with their outcome.
 */
export declare const documentProposalsSchema: z.ZodObject<{
    name: z.ZodEffects<z.ZodString, string, string>;
    root: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
    main: z.ZodEffects<z.ZodString, string, string>;
    tools: z.ZodObject<{
        sections: z.ZodString;
        source: z.ZodString;
        propose: z.ZodString;
        proposals: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        source: string;
        sections: string;
        propose: string;
        proposals: string;
    }, {
        source: string;
        sections: string;
        propose: string;
        proposals: string;
    }>;
}, "strip", z.ZodTypeAny, {
    name: string;
    main: string;
    root: string;
    tools: {
        source: string;
        sections: string;
        propose: string;
        proposals: string;
    };
}, {
    name: string;
    main: string;
    root: string;
    tools: {
        source: string;
        sections: string;
        propose: string;
        proposals: string;
    };
}>;
export type DocumentProposals = z.infer<typeof documentProposalsSchema>;
/**
 * `review.drafts` (2.83.0): a module that keeps the person's draft review of a pull or merge request,
 * and takes other modules' comments and a proposed review into it, beside the person's, never over.
 *
 * - `name`: what it is called where it is told about.
 * - `tools`, each called with `{ project, change }` (`change`: the pull or merge request's URL) and:
 *   - `comment`: `path`, `line`, `start_line?`, `side` (`LEFT` | `RIGHT`), `body`, `meta?` (`{ run, … }`:
 *     the run that raised it). Adds one comment to the draft.
 *   - `propose`: `run`, `summary`, `verdict` (`approve` | `comment` | `request-changes`), `door`
 *     (`one-way` | `two-way`), `uiux` (boolean), `pathToSuccess` (string[]). Proposes a review beside
 *     the person's.
 *   - `drop`: `run`. Drops that run's unsent comments, never the person's or a sent one.
 * - `send`: optional. A route on the provider's origin that sends a run's review without the person,
 *   `POST { project, change, run }`, taken only from another module's SERVER that proves who it is
 *   (`SERVICE_CALLER_HEADER` and `SERVICE_PASS_HEADER`, checked with `vouchCaller` behind `/serve`).
 *   No agent and no page can reach it. Answers 200 `{ ok: true, report }`, or a refusal with `error`.
 */
export declare const reviewDraftsSchema: z.ZodObject<{
    name: z.ZodEffects<z.ZodString, string, string>;
    tools: z.ZodObject<{
        comment: z.ZodString;
        propose: z.ZodString;
        drop: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        propose: string;
        comment: string;
        drop: string;
    }, {
        propose: string;
        comment: string;
        drop: string;
    }>;
    send: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    tools: {
        propose: string;
        comment: string;
        drop: string;
    };
    send?: string | undefined;
}, {
    name: string;
    tools: {
        propose: string;
        comment: string;
        drop: string;
    };
    send?: string | undefined;
}>;
export type ReviewDrafts = z.infer<typeof reviewDraftsSchema>;
/**
 * `checklist.holder` (2.83.0): a module that keeps the person's checklists, holds them against work
 * (a ref), and takes another module's answer to an item — never over the person's own tick.
 *
 * - `name`: what it is called where it is told about.
 * - `tools`, each called with `{ project }` and:
 *   - `list`: `checklist?`, `ref?`. With neither: one line per list, `  <id> — "<name>" (… held against
 *     <refs>)`. With `checklist`: that list, `"<name>" (<id>)` then `<n>. [<x|!|-| >] <item id> — <text>`;
 *     with `ref` too, as answered for that ref.
 *   - `create`: `name`, `agent`. Answers `"<name>" (<id>)`.
 *   - `add`: `checklist`, `text`, `agent`.
 *   - `hold`: `checklist`, `ref`, `agent`.
 *   - `check`: `checklist`, `item`, `ref`, `state` (`passed` | `failed` | `na`), `note`, `agent`.
 */
export declare const checklistHolderSchema: z.ZodObject<{
    name: z.ZodEffects<z.ZodString, string, string>;
    tools: z.ZodObject<{
        list: z.ZodString;
        create: z.ZodString;
        add: z.ZodString;
        hold: z.ZodString;
        check: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        add: string;
        create: string;
        list: string;
        hold: string;
        check: string;
    }, {
        add: string;
        create: string;
        list: string;
        hold: string;
        check: string;
    }>;
    /**
     * 2.85.0. `json`: its `list` tool also takes `format: 'json'` and then answers JSON instead of the
     * print — `{ lists: [{ id, name, held }] }` with no `checklist`, `{ id, name, held, items }` with one
     * (`checklistListsJson`, `checklistJson`; read with `checklistJsonIn`). Absent: the print only.
     */
    formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["json"]>, "many">>;
    /**
     * 2.190.0. The two routes another module's PAGE works the person's standing checklist through, for one
     * ref (`fetchService`). Absent: the holder has none, and a consumer shows nothing.
     *
     * - `read`: `GET <read>?project=<abs>&ref=<ref>&type=<issue|mr|pr>` answers `checklistForRef`. Read-only.
     * - `answer`: `POST` `checklistAnswerParams` answers `checklistForRef` as it is afterwards. The answer is
     *   recorded as the PERSON's, so a holder takes it only from another module's server (`vouchCaller`),
     *   never at its MCP door, and records which module it was pressed in from that proof: no field of the
     *   body says who answers. `vouchCaller` proves the module and not the person, so a consumer posts it
     *   only for a press on its own page (its ticket), and offers no tool that does.
     */
    forRef: z.ZodOptional<z.ZodObject<{
        read: z.ZodEffects<z.ZodString, string, string>;
        answer: z.ZodEffects<z.ZodString, string, string>;
        /** 2.213.0. Read-only host POST of checklistEvaluateParams returning checklistEvaluation. */
        evaluate: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    }, "strip", z.ZodTypeAny, {
        answer: string;
        read: string;
        evaluate?: string | undefined;
    }, {
        answer: string;
        read: string;
        evaluate?: string | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    tools: {
        add: string;
        create: string;
        list: string;
        hold: string;
        check: string;
    };
    formats?: "json"[] | undefined;
    forRef?: {
        answer: string;
        read: string;
        evaluate?: string | undefined;
    } | undefined;
}, {
    name: string;
    tools: {
        add: string;
        create: string;
        list: string;
        hold: string;
        check: string;
    };
    formats?: "json"[] | undefined;
    forRef?: {
        answer: string;
        read: string;
        evaluate?: string | undefined;
    } | undefined;
}>;
export type ChecklistHolder = z.infer<typeof checklistHolderSchema>;
/** What `format: 'json'` asks a `checklist.holder`'s `list` tool for (2.85.0). */
export declare const CHECKLIST_JSON = "json";
/** One item as `format: 'json'` answers it: `state` null when unanswered; `by` who answered and `byPerson` whether it was the person's own tick. */
export declare const checklistItemJson: z.ZodObject<{
    id: z.ZodString;
    text: z.ZodString;
    state: z.ZodNullable<z.ZodEnum<["passed", "failed", "na"]>>;
    byPerson: z.ZodDefault<z.ZodBoolean>;
    by: z.ZodOptional<z.ZodString>;
    note: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    id: string;
    text: string;
    state: "failed" | "passed" | "na" | null;
    byPerson: boolean;
    by?: string | undefined;
    note?: string | undefined;
}, {
    id: string;
    text: string;
    state: "failed" | "passed" | "na" | null;
    by?: string | undefined;
    note?: string | undefined;
    byPerson?: boolean | undefined;
}>;
export type ChecklistItemJson = z.infer<typeof checklistItemJson>;
/** One list with `checklist` (and its items as answered for `ref` when one was given). `held`: the refs it is held against. */
export declare const checklistJson: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    held: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    items: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        text: z.ZodString;
        state: z.ZodNullable<z.ZodEnum<["passed", "failed", "na"]>>;
        byPerson: z.ZodDefault<z.ZodBoolean>;
        by: z.ZodOptional<z.ZodString>;
        note: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        text: string;
        state: "failed" | "passed" | "na" | null;
        byPerson: boolean;
        by?: string | undefined;
        note?: string | undefined;
    }, {
        id: string;
        text: string;
        state: "failed" | "passed" | "na" | null;
        by?: string | undefined;
        note?: string | undefined;
        byPerson?: boolean | undefined;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    name: string;
    id: string;
    held: string[];
    items: {
        id: string;
        text: string;
        state: "failed" | "passed" | "na" | null;
        byPerson: boolean;
        by?: string | undefined;
        note?: string | undefined;
    }[];
}, {
    name: string;
    id: string;
    held?: string[] | undefined;
    items?: {
        id: string;
        text: string;
        state: "failed" | "passed" | "na" | null;
        by?: string | undefined;
        note?: string | undefined;
        byPerson?: boolean | undefined;
    }[] | undefined;
}>;
export type ChecklistJson = z.infer<typeof checklistJson>;
/** Every list, with no `checklist`. */
export declare const checklistListsJson: z.ZodObject<{
    lists: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        held: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        id: string;
        held: string[];
    }, {
        name: string;
        id: string;
        held?: string[] | undefined;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    lists: {
        name: string;
        id: string;
        held: string[];
    }[];
}, {
    lists: {
        name: string;
        id: string;
        held?: string[] | undefined;
    }[];
}>;
export type ChecklistListsJson = z.infer<typeof checklistListsJson>;
/** What a checklist line may be answered with (2.190.0). `working` and `blocked` are no answer yet, and said as what they are. */
export declare const CHECKLIST_STATES: readonly ["working", "passed", "failed", "na", "blocked"];
export type ChecklistState = (typeof CHECKLIST_STATES)[number];
/** The kinds of item a ref may be, as `checklist.holder`'s `forRef` routes are told (2.190.0). */
export declare const CHECKLIST_REF_TYPES: readonly ["issue", "mr", "pr"];
/**
 * What `forRef.read` answers (2.190.0): the ONE standing checklist the person chose for this ref's type,
 * each line as it stands for the ref. `standing` null: there is none, and `why` says so and how the person
 * makes or chooses one, in the holder's words. A consumer never offers a list of its own.
 */
export declare const checklistForRef: z.ZodObject<{
    ref: z.ZodString;
    standing: z.ZodNullable<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        items: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            text: z.ZodString;
            byPerson: z.ZodDefault<z.ZodBoolean>;
            by: z.ZodOptional<z.ZodString>;
            note: z.ZodOptional<z.ZodString>;
        } & {
            state: z.ZodNullable<z.ZodEnum<["working", "passed", "failed", "na", "blocked"]>>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            text: string;
            state: "working" | "failed" | "passed" | "na" | "blocked" | null;
            byPerson: boolean;
            by?: string | undefined;
            note?: string | undefined;
        }, {
            id: string;
            text: string;
            state: "working" | "failed" | "passed" | "na" | "blocked" | null;
            by?: string | undefined;
            note?: string | undefined;
            byPerson?: boolean | undefined;
        }>, "many">>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        id: string;
        items: {
            id: string;
            text: string;
            state: "working" | "failed" | "passed" | "na" | "blocked" | null;
            byPerson: boolean;
            by?: string | undefined;
            note?: string | undefined;
        }[];
    }, {
        name: string;
        id: string;
        items?: {
            id: string;
            text: string;
            state: "working" | "failed" | "passed" | "na" | "blocked" | null;
            by?: string | undefined;
            note?: string | undefined;
            byPerson?: boolean | undefined;
        }[] | undefined;
    }>>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    ref: string;
    standing: {
        name: string;
        id: string;
        items: {
            id: string;
            text: string;
            state: "working" | "failed" | "passed" | "na" | "blocked" | null;
            byPerson: boolean;
            by?: string | undefined;
            note?: string | undefined;
        }[];
    } | null;
}, {
    ref: string;
    standing: {
        name: string;
        id: string;
        items?: {
            id: string;
            text: string;
            state: "working" | "failed" | "passed" | "na" | "blocked" | null;
            by?: string | undefined;
            note?: string | undefined;
            byPerson?: boolean | undefined;
        }[] | undefined;
    } | null;
    why?: string | undefined;
}>;
export type ChecklistForRef = z.infer<typeof checklistForRef>;
/** What `forRef.answer` is posted (2.190.0): one line of one list for one ref. `state` null takes the answer back. */
export declare const checklistAnswerParams: z.ZodObject<{
    project: z.ZodString;
    ref: z.ZodString;
    type: z.ZodOptional<z.ZodEnum<["issue", "mr", "pr"]>>;
    checklist: z.ZodString;
    item: z.ZodString;
    state: z.ZodNullable<z.ZodEnum<["working", "passed", "failed", "na", "blocked"]>>;
    note: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    ref: string;
    item: string;
    project: string;
    state: "working" | "failed" | "passed" | "na" | "blocked" | null;
    checklist: string;
    type?: "issue" | "mr" | "pr" | undefined;
    note?: string | undefined;
}, {
    ref: string;
    item: string;
    project: string;
    state: "working" | "failed" | "passed" | "na" | "blocked" | null;
    checklist: string;
    type?: "issue" | "mr" | "pr" | undefined;
    note?: string | undefined;
}>;
export type ChecklistAnswerParams = z.infer<typeof checklistAnswerParams>;
/** Whether a holder's `list` answers JSON when asked (`formats` has `json`). */
export declare const holderTakesJson: (holder: Pick<ChecklistHolder, "formats">) => boolean;
/** A `format: 'json'` answer read with one of the two shapes; null when it is not JSON or does not parse. */
export declare function checklistJsonIn<T extends z.ZodTypeAny>(shape: T, text: string): z.infer<T> | null;
/**
 * `work.status` (2.83.0): a module that runs work per issue and says where each piece is.
 *
 * - `name`: what it is called where it is told about. A consumer says "<name>: <stage>".
 * - `jobs`: a route on its origin, `GET <jobs>?ref=<ref>&projectPath=<abs>`, answering `{ jobs }`
 *   (`workJobSchema` each) for that issue. Read-only, no ticket.
 */
export declare const workStatusSchema: z.ZodObject<{
    name: z.ZodEffects<z.ZodString, string, string>;
    jobs: z.ZodEffects<z.ZodString, string, string>;
}, "strip", z.ZodTypeAny, {
    name: string;
    jobs: string;
}, {
    name: string;
    jobs: string;
}>;
export type WorkStatus = z.infer<typeof workStatusSchema>;
/** One piece of work as `work.status` answers it: its id, the issue, its stage in the provider's words. */
export declare const workJobSchema: z.ZodObject<{
    id: z.ZodString;
    ref: z.ZodDefault<z.ZodCatch<z.ZodNullable<z.ZodString>>>;
    stage: z.ZodString;
    title: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    column: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    updatedAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    id: string;
    ref: string | null;
    stage: string;
    title?: string | undefined;
    column?: string | null | undefined;
    updatedAt?: string | undefined;
}, {
    id: string;
    stage: string;
    ref?: unknown;
    title?: unknown;
    column?: unknown;
    updatedAt?: unknown;
}>;
export type WorkJob = z.infer<typeof workJobSchema>;
/** The jobs in a `work.status` answer, each that parses; `[]` for anything else. */
export declare function workJobsIn(body: unknown): WorkJob[];
/** The kinds of diagram a `diagram.writer` may draw. */
export declare const DIAGRAM_KINDS: readonly ["sequence", "graph"];
/**
 * `diagram.writer` (2.83.0): a module an agent writes diagrams into, per epic, with one tool.
 *
 * - `name`: what it is called where it is told about.
 * - `tool`: the MCP tool an agent calls to write one (`{ project, epic, … }` as that tool says).
 * - `kinds`: the kinds it draws (`DIAGRAM_KINDS`).
 */
export declare const diagramWriterSchema: z.ZodObject<{
    name: z.ZodEffects<z.ZodString, string, string>;
    tool: z.ZodString;
    kinds: z.ZodArray<z.ZodEnum<["sequence", "graph"]>, "many">;
}, "strip", z.ZodTypeAny, {
    name: string;
    kinds: ("sequence" | "graph")[];
    tool: string;
}, {
    name: string;
    kinds: ("sequence" | "graph")[];
    tool: string;
}>;
export type DiagramWriter = z.infer<typeof diagramWriterSchema>;
/**
 * How a module's server proves who it is to another module's server it calls for a service: its id in
 * `SERVICE_CALLER_HEADER` and a pass it minted in `SERVICE_PASS_HEADER`. The called module asks the
 * caller at its REGISTERED origin (`SERVER_PASS_PATH`) whether it minted that pass — the same proof a
 * host takes (`server-ask.ts`) — so no secret is shared and no agent or page can pass for a module.
 */
export declare const SERVICE_CALLER_HEADER = "x-kehikot-caller";
export declare const SERVICE_PASS_HEADER = "x-kehikot-pass";
/**
 * `page.viewer` (2.85.0): a module that shows web pages on the kehikko, and opens an address an agent
 * hands it.
 *
 * - `name`: what it is called where it is told about. A consumer that would say "open it in the page
 *   viewer" says "open it in <name>", and with no provider says nothing of the kind.
 * - `tool`: the MCP tool on its door that opens an address, called with `{ url }` (an `http:` or
 *   `https:` address). A page opens one through the host's `address.open` instead; this is for an agent.
 */
export declare const pageViewerSchema: z.ZodObject<{
    name: z.ZodEffects<z.ZodString, string, string>;
    tool: z.ZodString;
}, "strip", z.ZodTypeAny, {
    name: string;
    tool: string;
}, {
    name: string;
    tool: string;
}>;
export type PageViewer = z.infer<typeof pageViewerSchema>;
/**
 * One tool a cue may call: the tool, what it shows, the arguments it takes and what each one is, and
 * the read-only tool that lists what can be cued (the values that hold), so a cue can be checked
 * before it is written. `stop`: calling the tool with no arguments takes down what the cues put up.
 */
export declare const cueTargetSchema: z.ZodObject<{
    tool: z.ZodString;
    says: z.ZodEffects<z.ZodString, string, string>;
    args: z.ZodDefault<z.ZodEffects<z.ZodRecord<z.ZodString, z.ZodEffects<z.ZodString, string, string>>, Record<string, string>, Record<string, string>>>;
    reader: z.ZodOptional<z.ZodString>;
    stop: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    says: string;
    tool: string;
    stop: boolean;
    args: Record<string, string>;
    reader?: string | undefined;
}, {
    says: string;
    tool: string;
    stop?: boolean | undefined;
    args?: Record<string, string> | undefined;
    reader?: string | undefined;
}>;
export type CueTarget = z.infer<typeof cueTargetSchema>;
/**
 * `cue.targets` (2.85.0): a module whose tools a narrated walk-through may cue, so that its page
 * shows what a line is about. A module that writes walk-throughs finds every provider placed on a
 * kehikko and tells its agent the cues each one takes, never naming one of its own accord.
 *
 * - `name`: what it is called where it is told about.
 * - `cues`: the tools that can be cued (`cueTargetSchema`), at least one, at most 8. A cue calls one as
 *   `<module id>.<tool>(<arg>=<value>, …)`, the module id being the one `services.find` answered.
 */
export declare const cueTargetsSchema: z.ZodObject<{
    name: z.ZodEffects<z.ZodString, string, string>;
    cues: z.ZodArray<z.ZodObject<{
        tool: z.ZodString;
        says: z.ZodEffects<z.ZodString, string, string>;
        args: z.ZodDefault<z.ZodEffects<z.ZodRecord<z.ZodString, z.ZodEffects<z.ZodString, string, string>>, Record<string, string>, Record<string, string>>>;
        reader: z.ZodOptional<z.ZodString>;
        stop: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        says: string;
        tool: string;
        stop: boolean;
        args: Record<string, string>;
        reader?: string | undefined;
    }, {
        says: string;
        tool: string;
        stop?: boolean | undefined;
        args?: Record<string, string> | undefined;
        reader?: string | undefined;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    name: string;
    cues: {
        says: string;
        tool: string;
        stop: boolean;
        args: Record<string, string>;
        reader?: string | undefined;
    }[];
}, {
    name: string;
    cues: {
        says: string;
        tool: string;
        stop?: boolean | undefined;
        args?: Record<string, string> | undefined;
        reader?: string | undefined;
    }[];
}>;
export type CueTargets = z.infer<typeof cueTargetsSchema>;
/** A folder's name directly under `.kehikot/`: one path segment. */
export declare const KEHIKOT_FOLDER: RegExp;
/**
 * One folder a module owns: its name directly under `.kehikot/`, what is in it in one line, and whether
 * it is DERIVED (a cache rebuilt from elsewhere, which a data history leaves out) rather than authored.
 */
export declare const ownedFolderSchema: z.ZodObject<{
    folder: z.ZodEffects<z.ZodString, string, string>;
    says: z.ZodEffects<z.ZodString, string, string>;
    derived: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    says: string;
    folder: string;
    derived: boolean;
}, {
    says: string;
    folder: string;
    derived?: boolean | undefined;
}>;
export type OwnedFolder = z.infer<typeof ownedFolderSchema>;
/**
 * `module.folders` (2.85.0): the folders a module owns under `<project>/.kehikot/`, each with what is
 * in it. The module is that folder's only writer. A module that shows or records the project's files
 * (an editor, a data history) reads every provider to say whose a file is and what it holds, instead of
 * a table of other modules' folders.
 *
 * - `name`: what the owner is called where it is told about ("This file belongs to <name>").
 * - `folders`: one to 8 (`ownedFolderSchema`).
 */
export declare const moduleFoldersSchema: z.ZodObject<{
    name: z.ZodEffects<z.ZodString, string, string>;
    folders: z.ZodArray<z.ZodObject<{
        folder: z.ZodEffects<z.ZodString, string, string>;
        says: z.ZodEffects<z.ZodString, string, string>;
        derived: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        says: string;
        folder: string;
        derived: boolean;
    }, {
        says: string;
        folder: string;
        derived?: boolean | undefined;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    name: string;
    folders: {
        says: string;
        folder: string;
        derived: boolean;
    }[];
}, {
    name: string;
    folders: {
        says: string;
        folder: string;
        derived?: boolean | undefined;
    }[];
}>;
export type ModuleFolders = z.infer<typeof moduleFoldersSchema>;
/** Each folder name with its owner and what it says, from `module.folders` providers; the first provider to claim a folder keeps it. */
export declare function foldersOwned(providers: readonly ServiceProvider[] | null | undefined): Map<string, {
    module: string;
    name: string;
    says: string;
    derived: boolean;
}>;
/**
 * The HOST calling a provider (2.88.0): `SERVICE_CALLER_HEADER` says `HOST_CALLER`, and
 * `SERVICE_PASS_HEADER` carries a pass the host minted. The provider confirms it by asking the host at
 * its own origins (`KEHIKOT_ORIGINS`), `GET <origin>HOST_PASS_PATH?pass=<pass>` → `{ ok, minted }`
 * (spent by the asking) — `vouchHost` behind `/serve`. No page, agent or other module can pass for it.
 */
export declare const HOST_CALLER = "kehikko";
export declare const HOST_PASS_PATH = "/host/server-pass";
/**
 * `conversations.finder` (2.88.0): an agent module that can say which of its CLI's conversations worked
 * on a ref, a branch or a folder, and file one of them under a place — what `/kehikot-here` does —
 * when the HOST asks. It looks only in what it already reads of its CLI's conversations (its session
 * listing, and transcripts only where it already reads them), never anywhere new.
 *
 * - `name`: the module, as it is told about. `program`: the CLI in its own words (`Claude Code`), which
 *   a host says of a conversation ("its Claude Code conversation came along").
 * - `find`: a route on its origin, `POST { project, refs, url?, branch?, repo? }`
 *   (`conversationsFindParams`), answering `conversationsFindResult`: candidates with title, folder,
 *   last active, how they matched (`ConversationMatch`) and why in words, where each is filed now, and
 *   whether it is running. Titles and reasons only: never a transcript's content.
 * - `bring`: a route on its origin, `POST { project, session, to, from }` (`conversationsBringParams`):
 *   file that conversation under `to` (null: under no place) ONLY if it is filed under `from` now (null:
 *   under none) — so a host never moves one from another place, and an undo never takes back a move
 *   somebody made since. Answers `conversationsBringResult`. A running conversation is not restarted:
 *   it gains the place now, and the module's guards and messaging the next time the module resumes it,
 *   or at once when the module already holds its terminal.
 *
 * Both routes answer only the host (`vouchHost`).
 */
export declare const conversationsFinderSchema: z.ZodObject<{
    name: z.ZodEffects<z.ZodString, string, string>;
    program: z.ZodEffects<z.ZodString, string, string>;
    find: z.ZodEffects<z.ZodString, string, string>;
    bring: z.ZodEffects<z.ZodString, string, string>;
}, "strip", z.ZodTypeAny, {
    find: string;
    name: string;
    program: string;
    bring: string;
}, {
    find: string;
    name: string;
    program: string;
    bring: string;
}>;
export type ConversationsFinder = z.infer<typeof conversationsFinderSchema>;
/** `find`'s body: the project folder, the ref's spellings, and what else is known of the change. */
export declare const conversationsFindParams: z.ZodObject<{
    project: z.ZodString;
    refs: z.ZodArray<z.ZodString, "many">;
    url: z.ZodOptional<z.ZodString>;
    branch: z.ZodOptional<z.ZodString>;
    repo: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    refs: string[];
    project: string;
    branch?: string | undefined;
    url?: string | undefined;
    repo?: string | undefined;
}, {
    refs: string[];
    project: string;
    branch?: string | undefined;
    url?: string | undefined;
    repo?: string | undefined;
}>;
export type ConversationsFindParams = z.infer<typeof conversationsFindParams>;
/** One candidate. `place` where it is filed now (null: none); `running` whether its CLI runs it now. */
export declare const conversationCandidateSchema: z.ZodObject<{
    session: z.ZodString;
    title: z.ZodCatch<z.ZodString>;
    folder: z.ZodCatch<z.ZodString>;
    lastActive: z.ZodCatch<z.ZodNumber>;
    match: z.ZodEnum<["created", "pushed", "branch", "mentioned", "folder"]>;
    reason: z.ZodCatch<z.ZodString>;
    place: z.ZodDefault<z.ZodCatch<z.ZodNullable<z.ZodObject<{
        epic: z.ZodNullable<z.ZodString>;
        parts: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        kehikko: z.ZodDefault<z.ZodNullable<z.ZodString>>;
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
    }>>>>;
    running: z.ZodDefault<z.ZodCatch<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    title: string;
    folder: string;
    session: string;
    place: {
        epic: string | null;
        parts: string[];
        kehikko: string | null;
        space?: string[] | undefined;
    } | null;
    match: "branch" | "folder" | "created" | "pushed" | "mentioned";
    lastActive: number;
    reason: string;
    running: boolean;
}, {
    session: string;
    match: "branch" | "folder" | "created" | "pushed" | "mentioned";
    title?: unknown;
    folder?: unknown;
    place?: unknown;
    lastActive?: unknown;
    reason?: unknown;
    running?: unknown;
}>;
export type ConversationCandidate = z.infer<typeof conversationCandidateSchema>;
export declare const conversationsFindResult: z.ZodObject<{
    conversations: z.ZodArray<z.ZodObject<{
        session: z.ZodString;
        title: z.ZodCatch<z.ZodString>;
        folder: z.ZodCatch<z.ZodString>;
        lastActive: z.ZodCatch<z.ZodNumber>;
        match: z.ZodEnum<["created", "pushed", "branch", "mentioned", "folder"]>;
        reason: z.ZodCatch<z.ZodString>;
        place: z.ZodDefault<z.ZodCatch<z.ZodNullable<z.ZodObject<{
            epic: z.ZodNullable<z.ZodString>;
            parts: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
            kehikko: z.ZodDefault<z.ZodNullable<z.ZodString>>;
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
        }>>>>;
        running: z.ZodDefault<z.ZodCatch<z.ZodBoolean>>;
    }, "strip", z.ZodTypeAny, {
        title: string;
        folder: string;
        session: string;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | undefined;
        } | null;
        match: "branch" | "folder" | "created" | "pushed" | "mentioned";
        lastActive: number;
        reason: string;
        running: boolean;
    }, {
        session: string;
        match: "branch" | "folder" | "created" | "pushed" | "mentioned";
        title?: unknown;
        folder?: unknown;
        place?: unknown;
        lastActive?: unknown;
        reason?: unknown;
        running?: unknown;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    conversations: {
        title: string;
        folder: string;
        session: string;
        place: {
            epic: string | null;
            parts: string[];
            kehikko: string | null;
            space?: string[] | undefined;
        } | null;
        match: "branch" | "folder" | "created" | "pushed" | "mentioned";
        lastActive: number;
        reason: string;
        running: boolean;
    }[];
}, {
    conversations: {
        session: string;
        match: "branch" | "folder" | "created" | "pushed" | "mentioned";
        title?: unknown;
        folder?: unknown;
        place?: unknown;
        lastActive?: unknown;
        reason?: unknown;
        running?: unknown;
    }[];
}>;
export type ConversationsFindResult = z.infer<typeof conversationsFindResult>;
/** The candidates in a `find` answer, each that parses, strongest match first then newest; `[]` for anything else. */
export declare function candidatesIn(body: unknown): ConversationCandidate[];
/** `bring`'s body: compare-and-set of one conversation's place. */
export declare const conversationsBringParams: z.ZodObject<{
    project: z.ZodString;
    session: z.ZodString;
    to: z.ZodNullable<z.ZodObject<{
        epic: z.ZodNullable<z.ZodString>;
        parts: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        kehikko: z.ZodDefault<z.ZodNullable<z.ZodString>>;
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
    }>>;
    from: z.ZodNullable<z.ZodObject<{
        epic: z.ZodNullable<z.ZodString>;
        parts: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        kehikko: z.ZodDefault<z.ZodNullable<z.ZodString>>;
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
    }>>;
}, "strip", z.ZodTypeAny, {
    to: {
        epic: string | null;
        parts: string[];
        kehikko: string | null;
        space?: string[] | undefined;
    } | null;
    session: string;
    project: string;
    from: {
        epic: string | null;
        parts: string[];
        kehikko: string | null;
        space?: string[] | undefined;
    } | null;
}, {
    to: {
        epic: string | null;
        space?: string[] | undefined;
        parts?: string[] | undefined;
        kehikko?: string | null | undefined;
    } | null;
    session: string;
    project: string;
    from: {
        epic: string | null;
        space?: string[] | undefined;
        parts?: string[] | undefined;
        kehikko?: string | null | undefined;
    } | null;
}>;
export type ConversationsBringParams = z.infer<typeof conversationsBringParams>;
/**
 * `brought`: it is filed under `to` now (`resumed` when the module holds its terminal and it gained the
 * place at once). `elsewhere`: it was not under `from`, so nothing changed; `place` is where it is.
 * `no-such-session`, `declined`: not done, and why.
 */
export declare const conversationsBringResult: z.ZodObject<{
    outcome: z.ZodEnum<["brought", "elsewhere", "no-such-session", "declined"]>;
    place: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        epic: z.ZodNullable<z.ZodString>;
        parts: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        kehikko: z.ZodDefault<z.ZodNullable<z.ZodString>>;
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
    }>>>;
    resumed: z.ZodDefault<z.ZodBoolean>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    place: {
        epic: string | null;
        parts: string[];
        kehikko: string | null;
        space?: string[] | undefined;
    } | null;
    outcome: "declined" | "elsewhere" | "brought" | "no-such-session";
    resumed: boolean;
}, {
    outcome: "declined" | "elsewhere" | "brought" | "no-such-session";
    why?: string | undefined;
    place?: {
        epic: string | null;
        space?: string[] | undefined;
        parts?: string[] | undefined;
        kehikko?: string | null | undefined;
    } | null | undefined;
    resumed?: boolean | undefined;
}>;
export type ConversationsBringResult = z.infer<typeof conversationsBringResult>;
/**
 * Whether two places are the same place (parts in any order, and the same kehikko); null is no place.
 * 2.133.0: what a conversation is filed under is its space — `sameSpacePlace` (`instance.ts`) — and this,
 * which also compares the deprecated `kehikko`, stays for what it always answered.
 */
export declare function sameConversationPlace(a: ConversationPlace | null | undefined, b: ConversationPlace | null | undefined): boolean;
/**
 * 2.116.0. Who asked for a call the host relays (`services.call`, `service-calls.ts`): the module, and the
 * conversation it asked for, when a module's server did for one. With no `session`, the person pressed for it
 * in that module's page. The HOST writes it; a provider may record it and shows it as data. It allows nothing.
 */
export declare const serviceAskerSchema: z.ZodObject<{
    module: z.ZodString;
    session: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    module: string;
    session?: string | undefined;
}, {
    module: string;
    session?: unknown;
}>;
export type ServiceAsker = z.infer<typeof serviceAskerSchema>;
/** Where `session` goes in an `agent.tasks` view. */
export declare const SERVICE_SESSION = "{session}";
/**
 * `agent.tasks` (2.88.0): an agent module that starts a NEW conversation for one of Kehikot's own tasks,
 * fed a brief on launch, filed under a place like any conversation it starts, and kept in its records.
 *
 * - `name`, `program`: as `conversations.finder`'s.
 * - `start`: a route on its origin, `POST { project, brief, place, title }` (`agentTaskStartParams`),
 *   answering `agentTaskStartResult` with the new conversation's id. Only the host (`vouchHost`).
 * - `view`: the module's page showing that one conversation, `/app?…{session}…`, which a host frames in
 *   its own dialog while the task runs.
 * - `takes` (2.117.0): which of the request's later fields the module acts on, each one word. `folder` is the
 *   one there is (`TASK_TAKES`); words of a later version are kept. A host sends `folder` and `branch` to a
 *   module that says `folder` and to no other (`taskTaken`), which would run the task in the project folder.
 *   `prepare` (2.126.0): it holds a conversation to reading, and says how in `reads`; a host never sends a start that
 *   only reads to a module that does not (`prepareRefused`).
 *
 * ## `start` answers at once (2.99.0)
 *
 * `start` ANSWERS within `AGENT_TASK_ANSWER_MS` (1 s), whatever its program takes to boot. It checks
 * what it can check at once (the caller, the body, the project, that its program is installed), and
 * then either declines in words or ACCEPTS: `{ outcome: 'started', session, pending: true }`, where
 * `session` is the conversation's id when the module chooses it up front, or a handle of the module's
 * own that its `view`, `conversations.finder`'s `bring` and its records follow to the conversation once
 * the program has said its id. Everything slow — spawning the program, waiting for it to boot, attaching
 * a background session, writing its config, asking the host for its doors, gathering skills — happens
 * AFTER the answer. What became of it is reported to the host with `tasks.report` (`tasksReportParams`):
 * `started` with the conversation's id, or `failed` with why, which the host puts in the person's Inbox
 * in words, naming the module and the task.
 *
 * A module that does it all before answering (as every module did before 2.99.0) was held to the host's
 * wait and lost to it: the person was told the agent did not answer while the conversation started
 * anyway, unseen. The shared conformance (`expectAgentConformance`, `tasks`) starts a task with a
 * program that takes 20 s to boot and fails a module that does not answer within the second.
 */
export declare const agentTasksSchema: z.ZodObject<{
    name: z.ZodEffects<z.ZodString, string, string>;
    program: z.ZodEffects<z.ZodString, string, string>;
    start: z.ZodEffects<z.ZodString, string, string>;
    view: z.ZodEffects<z.ZodString, string, string>;
    /** 2.117.0. What of a start it acts on, beside the rest. A list that does not parse is dropped: it takes nothing more. */
    takes: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
    /**
     * 2.122.0. A route on its origin, `POST { project, session, why }` (`agentTaskStopParams`): stop the run of a task
     * it started, answering `agentTaskStopResult`. Only the host (`vouchHost`). Optional: a module that says none
     * cannot be asked, and a host says "<Name> can't stop a run yet" and holds the run apart instead. A `stop` that
     * does not parse is none.
     */
    stop: z.ZodCatch<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>;
    /**
     * 2.126.0. How its program is held to READING in a conversation started with `prepare: true`, in one sentence for the
     * person ("Claude Code runs in plan mode: it reads and proposes, and edits nothing."). A module that says `prepare`
     * in `takes` says this too; without it, it takes no `prepare` (`tasksPrepare`). A sentence that does not parse is none.
     */
    reads: z.ZodCatch<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    start: string;
    program: string;
    view: string;
    reads?: string | undefined;
    stop?: string | undefined;
    takes?: string[] | undefined;
}, {
    name: string;
    start: string;
    program: string;
    view: string;
    reads?: unknown;
    stop?: unknown;
    takes?: unknown;
}>;
export type AgentTasks = z.infer<typeof agentTasksSchema>;
/**
 * 2.122.0. What `stop` is asked: the project, the session `start` answered (or the conversation's own id, once
 * `tasks.report` said it), and why, in a sentence for the module's log and the conversation. From the host only.
 */
export declare const agentTaskStopParams: z.ZodObject<{
    project: z.ZodString;
    session: z.ZodString;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    session: string;
    project: string;
}, {
    session: string;
    project: string;
    why?: string | undefined;
}>;
export type AgentTaskStopParams = z.infer<typeof agentTaskStopParams>;
/**
 * 2.122.0. `stop`'s answer: `stopped` (its program no longer runs that task's turn; stopping a stopped run says
 * this too), `gone` (it started no such task, or has forgotten it), `cannot` (it cannot stop this run: `why` says
 * so in words, and the host withholds the run's delivery and door calls itself).
 */
export declare const AGENT_TASK_STOP_OUTCOMES: readonly ["stopped", "gone", "cannot"];
export declare const agentTaskStopResult: z.ZodObject<{
    outcome: z.ZodEnum<["stopped", "gone", "cannot"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "stopped" | "gone" | "cannot";
}, {
    outcome: "stopped" | "gone" | "cannot";
    why?: string | undefined;
}>;
export type AgentTaskStopResult = z.infer<typeof agentTaskStopResult>;
/** 2.122.0. The route a module stops its tasks' runs at, or null when it says none. */
export declare const tasksStop: (tasks: Pick<AgentTasks, "stop"> | null | undefined) => string | null;
/** The longest brief a task is started with. */
export declare const AGENT_TASK_BRIEF_MAX = 32000;
/**
 * 2.117.0. The step of a plan a task is for: the module that publishes the plan, the epic, the step's id. The
 * HOST writes it, from what the module publishes. Data to record and to show; it allows nothing.
 */
export declare const taskStepSchema: z.ZodObject<{
    module: z.ZodString;
    epic: z.ZodString;
    id: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
    epic: string;
    module: string;
}, {
    id: string;
    epic: string;
    module: string;
}>;
export type TaskStep = z.infer<typeof taskStepSchema>;
/**
 * 2.117.0. The folder a task runs in, as the host sends it: its real path, absolute, at most `LIMITS.PATH`, no `..`, nothing
 * that is not seen. Whether it is one is `taskFolder`'s to say (`/serve`): a spelling says nothing.
 */
export declare const taskFolderSchema: z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>, string, string>;
/** 2.117.0. The branch checked out in that folder, as the host made it: one line, never read as an option. */
export declare const taskBranchSchema: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
/**
 * 2.126.0. The draft a `prepare` conversation was started for: the module whose draft it is (the HOST writes it, the
 * module that asked), the draft's own id in that module, and the epic when the draft is of an existing one's next
 * steps. Data to record and to show; what makes a door tool act on it is the host's record (`DoorPlace.draft`).
 */
export declare const DRAFT_ID: RegExp;
export declare const taskDraftSchema: z.ZodObject<{
    module: z.ZodString;
    id: z.ZodString;
    epic: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    id: string;
    epic: string | null;
    module: string;
}, {
    id: string;
    module: string;
    epic?: string | null | undefined;
}>;
export type TaskDraft = z.infer<typeof taskDraftSchema>;
/**
 * What `start` is asked. `prepare` (2.126.0): a conversation that only READS — see `PREPARE_SAYS` and docs/services.md,
 * "Preparing". Only from a host, only to a module whose descriptor `takes` it and says how (`tasksPrepare`); never read
 * leniently: `prepare` that is not `true` declines the start, so a conversation is never started writing because the
 * word was misspelled. `folder` (2.117.0): where the program runs, and runs again whenever the conversation
 * is resumed, instead of in `project`, which stays the project its place, its records and its doors are of.
 * Only from a host, only to a module whose descriptor `takes` it. Never read leniently: a `folder` that does
 * not fit, like one `taskFolder` refuses, DECLINES the start. A task never starts in the project folder
 * because the folder it was sent to was no good.
 */
export declare const agentTaskStartParams: z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
    project: z.ZodString;
    brief: z.ZodString;
    place: z.ZodNullable<z.ZodObject<{
        epic: z.ZodNullable<z.ZodString>;
        parts: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        kehikko: z.ZodDefault<z.ZodNullable<z.ZodString>>;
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
    }>>;
    title: z.ZodEffects<z.ZodString, string, string>;
    /** 2.116.0. The module the host relays this for; absent when the host asks of its own accord, or is older. */
    asker: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        module: z.ZodString;
        session: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        module: string;
        session?: string | undefined;
    }, {
        module: string;
        session?: unknown;
    }>>>;
    /** 2.117.0. The step it is for; absent when it is for none, or the host is older. 2.138.0: the older spelling of `space`, still sent beside it. */
    step: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        module: z.ZodString;
        epic: z.ZodString;
        id: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        epic: string;
        module: string;
    }, {
        id: string;
        epic: string;
        module: string;
    }>>>;
    /**
     * 2.138.0. The space the work is in (`[]` is Root), as the HOST decided it: the space a start named, or the space a
     * step's start made. Data to record and to show; `folder` is that space's worktree. Absent from an older host.
     */
    space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
    folder: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>, string, string>>;
    branch: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>>;
    /** 2.126.0. A conversation that only reads: it may read the project, and never writes a file, runs a command that changes anything, or calls a tool that changes anything. */
    prepare: z.ZodOptional<z.ZodLiteral<true>>;
    /** 2.126.0. The draft it prepares, written by the host; only with `prepare`. */
    draft: z.ZodOptional<z.ZodObject<{
        module: z.ZodString;
        id: z.ZodString;
        epic: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        epic: string | null;
        module: string;
    }, {
        id: string;
        module: string;
        epic?: string | null | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    title: string;
    project: string;
    place: {
        epic: string | null;
        parts: string[];
        kehikko: string | null;
        space?: string[] | undefined;
    } | null;
    brief: string;
    branch?: string | undefined;
    space?: string[] | undefined;
    folder?: string | undefined;
    step?: {
        id: string;
        epic: string;
        module: string;
    } | undefined;
    asker?: {
        module: string;
        session?: string | undefined;
    } | undefined;
    prepare?: true | undefined;
    draft?: {
        id: string;
        epic: string | null;
        module: string;
    } | undefined;
}, {
    title: string;
    project: string;
    place: {
        epic: string | null;
        space?: string[] | undefined;
        parts?: string[] | undefined;
        kehikko?: string | null | undefined;
    } | null;
    brief: string;
    branch?: string | undefined;
    space?: unknown;
    folder?: string | undefined;
    step?: unknown;
    asker?: unknown;
    prepare?: true | undefined;
    draft?: {
        id: string;
        module: string;
        epic?: string | null | undefined;
    } | undefined;
}>, {
    title: string;
    project: string;
    place: {
        epic: string | null;
        parts: string[];
        kehikko: string | null;
        space?: string[] | undefined;
    } | null;
    brief: string;
    branch?: string | undefined;
    space?: string[] | undefined;
    folder?: string | undefined;
    step?: {
        id: string;
        epic: string;
        module: string;
    } | undefined;
    asker?: {
        module: string;
        session?: string | undefined;
    } | undefined;
    prepare?: true | undefined;
    draft?: {
        id: string;
        epic: string | null;
        module: string;
    } | undefined;
}, {
    title: string;
    project: string;
    place: {
        epic: string | null;
        space?: string[] | undefined;
        parts?: string[] | undefined;
        kehikko?: string | null | undefined;
    } | null;
    brief: string;
    branch?: string | undefined;
    space?: unknown;
    folder?: string | undefined;
    step?: unknown;
    asker?: unknown;
    prepare?: true | undefined;
    draft?: {
        id: string;
        module: string;
        epic?: string | null | undefined;
    } | undefined;
}>, {
    title: string;
    project: string;
    place: {
        epic: string | null;
        parts: string[];
        kehikko: string | null;
        space?: string[] | undefined;
    } | null;
    brief: string;
    branch?: string | undefined;
    space?: string[] | undefined;
    folder?: string | undefined;
    step?: {
        id: string;
        epic: string;
        module: string;
    } | undefined;
    asker?: {
        module: string;
        session?: string | undefined;
    } | undefined;
    prepare?: true | undefined;
    draft?: {
        id: string;
        epic: string | null;
        module: string;
    } | undefined;
}, {
    title: string;
    project: string;
    place: {
        epic: string | null;
        space?: string[] | undefined;
        parts?: string[] | undefined;
        kehikko?: string | null | undefined;
    } | null;
    brief: string;
    branch?: string | undefined;
    space?: unknown;
    folder?: string | undefined;
    step?: unknown;
    asker?: unknown;
    prepare?: true | undefined;
    draft?: {
        id: string;
        module: string;
        epic?: string | null | undefined;
    } | undefined;
}>, {
    title: string;
    project: string;
    place: {
        epic: string | null;
        parts: string[];
        kehikko: string | null;
        space?: string[] | undefined;
    } | null;
    brief: string;
    branch?: string | undefined;
    space?: string[] | undefined;
    folder?: string | undefined;
    step?: {
        id: string;
        epic: string;
        module: string;
    } | undefined;
    asker?: {
        module: string;
        session?: string | undefined;
    } | undefined;
    prepare?: true | undefined;
    draft?: {
        id: string;
        epic: string | null;
        module: string;
    } | undefined;
}, {
    title: string;
    project: string;
    place: {
        epic: string | null;
        space?: string[] | undefined;
        parts?: string[] | undefined;
        kehikko?: string | null | undefined;
    } | null;
    brief: string;
    branch?: string | undefined;
    space?: unknown;
    folder?: string | undefined;
    step?: unknown;
    asker?: unknown;
    prepare?: true | undefined;
    draft?: {
        id: string;
        module: string;
        epic?: string | null | undefined;
    } | undefined;
}>;
export type AgentTaskStartParams = z.infer<typeof agentTaskStartParams>;
/** 2.117.0. What `takes` may say, and the fields of a start that a module saying it is sent. `prepare` 2.126.0. */
export declare const TASK_TAKES: {
    readonly folder: readonly ["folder", "branch"];
    readonly prepare: readonly ["prepare", "draft"];
};
export type TaskTakes = keyof typeof TASK_TAKES;
/** 2.117.0. Whether a module that starts tasks acts on this of a start (`takes`). `prepare` (2.126.0) also needs the sentence saying how (`reads`). */
export declare const tasksTake: (tasks: Pick<AgentTasks, "takes" | "reads"> | null | undefined, what: TaskTakes) => boolean;
/** 2.126.0. How a module holds a conversation to reading, in its own sentence; null when it takes no `prepare`. */
export declare const tasksPrepare: (tasks: Pick<AgentTasks, "takes" | "reads"> | null | undefined) => string | null;
/** 2.117.0. A start as THIS module is sent it: without the fields it did not say it takes, whatever they hold. For whoever sends one. */
export declare function taskTaken(request: Record<string, unknown>, takes: readonly string[] | null | undefined): Record<string, unknown>;
/**
 * 2.126.0. Why a start may NOT be sent to this module at all, or null. A start with `prepare` goes only to a module that
 * takes it (`tasksTake`): `taskTaken` would leave the word out, and a module that never heard of it would start a
 * conversation that writes — the one thing the person did not ask for. Whoever sends a start asks this first, and says
 * the answer instead of sending. Pure.
 */
export declare function prepareRefused(request: Record<string, unknown>, tasks: Pick<AgentTasks, 'takes' | 'reads'> | null | undefined, name: string): string | null;
/**
 * 2.126.0. The words of preparing, one wording for every module and host.
 *
 * - `brief`: what a `prepare` conversation is told FIRST, before the brief, by the module that starts it. Words are not
 *   what holds it — its program's own setting is (`reads`) — but the agent should know why a write is refused.
 * - `cannot`: a host's answer when the agent in use takes no `prepare`; nothing is started.
 * - `door`: a door tool that changes something, called by a `prepare` conversation (`preparingRefuses`).
 */
export declare const PREPARE_SAYS: {
    readonly brief: "This conversation only reads. Read the project as much as you need, and change nothing: write no file, run no command that changes anything, call no tool that changes anything. What you prepare goes where the brief says, through the tool it names, and the person decides.";
    readonly cannot: (name: string) => string;
    readonly door: "This conversation only reads, and this tool changes something, so nothing was done. Say what you would change in what you prepare instead.";
};
/**
 * `start`'s answer. `started` with `pending: true` (2.99.0) is an acceptance: the module has the task and
 * is starting its conversation, and says what became of it with `tasks.report`. `started` without it is a
 * conversation already running (a module built before 2.99.0). A host before 2.99.0 drops `pending` and
 * reads the acceptance as `started`, which is what the person sees either way: the agent has it.
 */
export declare const agentTaskStartResult: z.ZodObject<{
    outcome: z.ZodEnum<["started", "declined"]>;
    session: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    why: z.ZodDefault<z.ZodString>;
    /** 2.99.0. Accepted, still starting: the outcome comes later, as `tasks.report`. */
    pending: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    why: string;
    session: string | null;
    outcome: "declined" | "started";
    pending: boolean;
}, {
    outcome: "declined" | "started";
    why?: string | undefined;
    session?: string | null | undefined;
    pending?: boolean | undefined;
}>;
export type AgentTaskStartResult = z.infer<typeof agentTaskStartResult>;
/** 2.99.0. How long `agent.tasks`' `start` may take to answer: it accepts first and starts after. */
export declare const AGENT_TASK_ANSWER_MS = 1000;
/**
 * 2.99.0. `tasks.report`'s params, from an agent module's server: what became of a task its `start`
 * accepted (`pending: true`). `session` is what `start` answered; `conversation` the conversation's own id
 * once known (`started`); `why` a sentence for the person (`failed`), in the module's words. The host
 * answers only for a task it started with that module, and puts a failure in the person's Inbox.
 */
export declare const tasksReportParams: z.ZodObject<{
    session: z.ZodString;
    outcome: z.ZodEnum<["started", "failed"]>;
    conversation: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    why: z.ZodDefault<z.ZodString>;
    /** 2.117.0. The step it was started for, as the start said it. A hint only: the host knows what it started, and goes by that. */
    step: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        module: z.ZodString;
        epic: z.ZodString;
        id: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        epic: string;
        module: string;
    }, {
        id: string;
        epic: string;
        module: string;
    }>>>;
}, "strip", z.ZodTypeAny, {
    why: string;
    session: string;
    outcome: "failed" | "started";
    conversation: string | null;
    step?: {
        id: string;
        epic: string;
        module: string;
    } | undefined;
}, {
    session: string;
    outcome: "failed" | "started";
    why?: string | undefined;
    step?: unknown;
    conversation?: string | null | undefined;
}>;
export type TasksReportParams = z.infer<typeof tasksReportParams>;
/** `told`: the host took it; `unknown`: it started no such task with this module (or forgot it). */
export declare const tasksReportResult: z.ZodObject<{
    outcome: z.ZodEnum<["told", "unknown"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "unknown" | "told";
}, {
    outcome: "unknown" | "told";
    why?: string | undefined;
}>;
export type TasksReportResult = z.infer<typeof tasksReportResult>;
/** An `agent.tasks` view with the conversation in it. */
export declare function agentTaskView(tasks: Pick<AgentTasks, 'view'>, session: string): string;
/** A program's command, as a shell runs it: lowercase, one word (`claude`). */
export declare const AGENT_CLI: RegExp;
/**
 * `agent.setup` (2.91.0): an agent module whose program can be set up, user-wide, to use every
 * module's MCP tools and skills in conversations started OUTSIDE Kehikot too. The module owns the
 * person's choice — its own `machine` settings (`agentSetupSettings`, keys in `AGENT_SETUP_KEYS`),
 * shown in its settings and in a host's Settings like any other — and a host that keeps that
 * program's user-wide configuration in step reads the choice at the module's settings door
 * (`settings.get`, no project) and acts on it (`agentSetupChoice`).
 *
 * - `name`: the module's name where it is told about.
 * - `program`: the program a person reads it sets up ("Claude Code"): the one place a host says it.
 * - `cli`: the program's command (`AGENT_CLI`): which of a host's ways of writing a program's
 *   configuration applies. A host with none for that command sets nothing up for it, and says so.
 */
export declare const agentSetupSchema: z.ZodObject<{
    name: z.ZodEffects<z.ZodString, string, string>;
    program: z.ZodEffects<z.ZodString, string, string>;
    cli: z.ZodString;
}, "strip", z.ZodTypeAny, {
    name: string;
    program: string;
    cli: string;
}, {
    name: string;
    program: string;
    cli: string;
}>;
export type AgentSetup = z.infer<typeof agentSetupSchema>;
/**
 * `agent.delivery` (2.96.0): an agent module that hands messages to the conversations it holds.
 * Messaging itself is the HOST's: `send_message` and `read_messages` are on the kehikko door, for every
 * agent conversation whatever program it runs in, and the host keeps every message. What only the
 * module can do is bring a message to its program's conversation — type it into an idle session, say
 * it in its notes — and say how a conversation started elsewhere is placed.
 *
 * - `name`, `program`: as `agent.tasks`'s.
 * - `deliver`: a route on its origin, `POST { project }` (`agentDeliverParams`): messages changed in
 *   that project; hand any that wait to the conversations this module holds there, now. The module
 *   asks the host what each of its sessions may read (`messages.read`, under its own pass and the
 *   session's token), so the route grants nothing and reveals nothing: anyone may knock. Answers
 *   `agentDeliverResult`. The host knocks after a message is kept, at most once a second per project.
 *   Since 2.162.0 a knock names the sessions it is for (`sessions`), so a module asks about those alone.
 * - `adopt`: one sentence for a conversation the host does not know, saying how it is placed with
 *   this module (`Type /kehikot-here in it.`). A host says it after `In <program>:` (`adoptWays`).
 */
export declare const agentDeliverySchema: z.ZodObject<{
    name: z.ZodEffects<z.ZodString, string, string>;
    program: z.ZodEffects<z.ZodString, string, string>;
    deliver: z.ZodEffects<z.ZodString, string, string>;
    adopt: z.ZodEffects<z.ZodString, string, string>;
}, "strip", z.ZodTypeAny, {
    name: string;
    program: string;
    deliver: string;
    adopt: string;
}, {
    name: string;
    program: string;
    deliver: string;
    adopt: string;
}>;
export type AgentDelivery = z.infer<typeof agentDeliverySchema>;
/** What the host posts to `agent.delivery`'s `deliver`. */
export declare const agentDeliverParams: z.ZodObject<{
    project: z.ZodString;
    /** 2.114.0. The project's notice board changed (`notices.read`): what a live session is handed at its next hook may be old. Never a reason to type into or wake one. */
    notices: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    /**
     * 2.162.0. The only sessions of this module a message was kept for, by the id the host names them by in a message's
     * `to.session.session` (`knockNames`). Absent: any of them may have news (a message to a place, to a module, or a
     * host older than 2.162.0); `[]`: none (a knock about the notice board alone). The module asks about these alone.
     */
    sessions: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
}, "strip", z.ZodTypeAny, {
    project: string;
    notices?: boolean | undefined;
    sessions?: string[] | undefined;
}, {
    project: string;
    notices?: unknown;
    sessions?: unknown;
}>;
export type AgentDeliverParams = z.infer<typeof agentDeliverParams>;
/**
 * What a module answers at `deliver`: `delivered` (how many conversations it handed messages to now),
 * `none` (none of its conversations there had any waiting, or none is idle), `later` (it cannot now:
 * it is starting; it will on its own next look).
 */
export declare const agentDeliverResult: z.ZodObject<{
    outcome: z.ZodEnum<["delivered", "none", "later"]>;
    delivered: z.ZodDefault<z.ZodNumber>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "delivered" | "none" | "later";
    delivered: number;
}, {
    outcome: "delivered" | "none" | "later";
    why?: string | undefined;
    delivered?: number | undefined;
}>;
export type AgentDeliverResult = z.infer<typeof agentDeliverResult>;
/** How each provider of `agent.delivery` says a conversation is placed, as one sentence each: for `notPlacedText`. */
export declare function adoptWays(deliveries: readonly Pick<AgentDelivery, 'program' | 'adopt'>[]): string[];
/**
 * 2.127.0. `checkouts.keeper`: the ONE module that removes worktrees Kehikot made (`checkouts.ts`). It holds every
 * guard — merged (`mergedCheckout`), nothing uncommitted or untracked, nothing unpushed, no program inside, not
 * locked — and removes only a worktree the host lists (`checkouts.list`); any other it lists and never touches.
 *
 * - `name`: what it is called where it is told about.
 * - `remove`: a route on its origin. The host posts `checkoutRemoveParams` as its own (`vouchHost` behind
 *   `/serve`), only on the person's press, and the keeper answers `checkoutRemoveResult`. No page, agent or other
 *   module can reach it.
 * - `sizes`: a route on its origin. Another module's server posts `checkoutSizesParams` (`vouchCaller`) and is
 *   answered `checkoutSizesResult`: what each worktree of the project takes. Read-only.
 *
 * With no keeper, nothing is removed: the host says so and keeps the folder.
 */
export declare const checkoutsKeeperSchema: z.ZodObject<{
    name: z.ZodEffects<z.ZodString, string, string>;
    remove: z.ZodEffects<z.ZodString, string, string>;
    sizes: z.ZodEffects<z.ZodString, string, string>;
}, "strip", z.ZodTypeAny, {
    name: string;
    remove: string;
    sizes: string;
}, {
    name: string;
    remove: string;
    sizes: string;
}>;
export type CheckoutsKeeper = z.infer<typeof checkoutsKeeperSchema>;
/**
 * 2.123.0. `steps.brief`: a module that publishes a plan (`steps.json`) says what an agent asked to do ONE of its
 * steps is told — a title and a brief built from the plan alone, the same its own Start sends. A host asks it before
 * it starts a step by itself (a space's own orchestrating), so what runs is the plan's own words, never a brief the
 * host made up. A host asks only the module that publishes the step's plan.
 *
 * - `brief`: a route on the module's origin. The host posts `{ project, epic, step }` (`stepsBriefParams`) and the
 *   module answers `stepsBriefResult`. Only the host is answered (`vouchHost` behind `/serve`), and only for a project
 *   the host vouches for; it reads, and writes nothing.
 */
export declare const stepsBriefSchema: z.ZodObject<{
    brief: z.ZodEffects<z.ZodString, string, string>;
}, "strip", z.ZodTypeAny, {
    brief: string;
}, {
    brief: string;
}>;
export type StepsBrief = z.infer<typeof stepsBriefSchema>;
/** 2.123.0. The longest brief `steps.brief` answers: what the host relays to `agent.tasks` (`AGENT_TASK_CALL_BRIEF_MAX`). */
export declare const STEPS_BRIEF_MAX = 8000;
/** 2.123.0. What the host posts to `steps.brief`'s `brief`: the project's folder, the epic, the step's id in its plan. */
export declare const stepsBriefParams: z.ZodObject<{
    project: z.ZodString;
    epic: z.ZodString;
    step: z.ZodString;
}, "strip", z.ZodTypeAny, {
    epic: string;
    step: string;
    project: string;
}, {
    epic: string;
    step: string;
    project: string;
}>;
export type StepsBriefParams = z.infer<typeof stepsBriefParams>;
/** 2.123.0. The module's answer: the start's title, and the brief an agent is fed. */
export declare const stepsBriefResult: z.ZodObject<{
    title: z.ZodString;
    brief: z.ZodString;
}, "strip", z.ZodTypeAny, {
    title: string;
    brief: string;
}, {
    title: string;
    brief: string;
}>;
export type StepsBriefResult = z.infer<typeof stepsBriefResult>;
/**
 * 2.138.0. `changes.takeBack`: a module that adds `changed` rows with a `takeBack { op }` (`record.add`) takes one back
 * when the person presses Take back. `takeBack`: a route on its origin. The HOST posts `takeBackParams` (`{ project,
 * space, op, row }`), as the person, vouched as its own, and only for a row this module added; the module answers
 * `takeBackResult` (`space-loop.ts`), refusing in words when something now depends on the change.
 */
export declare const takeBackServiceSchema: z.ZodObject<{
    takeBack: z.ZodEffects<z.ZodString, string, string>;
}, "strip", z.ZodTypeAny, {
    takeBack: string;
}, {
    takeBack: string;
}>;
export type TakeBackService = z.infer<typeof takeBackServiceSchema>;
/**
 * Every service this protocol gives a descriptor's shape to, with what it means. Grows by an entry.
 * Names a module may say but this package does not know are carried as they came (`servicesSchema`).
 */
export declare const SERVICES: {
    readonly 'work.queue': {
        readonly says: "Runs heavy work — test suites, typechecks, builds, big installs — in turn, so sessions on this computer do not collide.";
        readonly schema: z.ZodObject<{
            name: z.ZodEffects<z.ZodString, string, string>;
            run: z.ZodEffects<z.ZodObject<Record<"test" | "build" | "install" | "typecheck", z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>>>, "strip", z.ZodTypeAny, {
                test?: string | undefined;
                build?: string | undefined;
                install?: string | undefined;
                typecheck?: string | undefined;
            }, {
                test?: string | undefined;
                build?: string | undefined;
                install?: string | undefined;
                typecheck?: string | undefined;
            }>, {
                test?: string | undefined;
                build?: string | undefined;
                install?: string | undefined;
                typecheck?: string | undefined;
            }, {
                test?: string | undefined;
                build?: string | undefined;
                install?: string | undefined;
                typecheck?: string | undefined;
            }>;
            cli: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            tool: z.ZodOptional<z.ZodString>;
            direct: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            marks: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
            wants: z.ZodOptional<z.ZodObject<Record<"test" | "build" | "install" | "typecheck", z.ZodOptional<z.ZodObject<{
                minCpu: z.ZodOptional<z.ZodNumber>;
                sustainedSeconds: z.ZodOptional<z.ZodNumber>;
                wholeSuiteOnly: z.ZodOptional<z.ZodBoolean>;
            }, "strip", z.ZodTypeAny, {
                minCpu?: number | undefined;
                sustainedSeconds?: number | undefined;
                wholeSuiteOnly?: boolean | undefined;
            }, {
                minCpu?: number | undefined;
                sustainedSeconds?: number | undefined;
                wholeSuiteOnly?: boolean | undefined;
            }>>>, "strip", z.ZodTypeAny, {
                test?: {
                    minCpu?: number | undefined;
                    sustainedSeconds?: number | undefined;
                    wholeSuiteOnly?: boolean | undefined;
                } | undefined;
                build?: {
                    minCpu?: number | undefined;
                    sustainedSeconds?: number | undefined;
                    wholeSuiteOnly?: boolean | undefined;
                } | undefined;
                install?: {
                    minCpu?: number | undefined;
                    sustainedSeconds?: number | undefined;
                    wholeSuiteOnly?: boolean | undefined;
                } | undefined;
                typecheck?: {
                    minCpu?: number | undefined;
                    sustainedSeconds?: number | undefined;
                    wholeSuiteOnly?: boolean | undefined;
                } | undefined;
            }, {
                test?: {
                    minCpu?: number | undefined;
                    sustainedSeconds?: number | undefined;
                    wholeSuiteOnly?: boolean | undefined;
                } | undefined;
                build?: {
                    minCpu?: number | undefined;
                    sustainedSeconds?: number | undefined;
                    wholeSuiteOnly?: boolean | undefined;
                } | undefined;
                install?: {
                    minCpu?: number | undefined;
                    sustainedSeconds?: number | undefined;
                    wholeSuiteOnly?: boolean | undefined;
                } | undefined;
                typecheck?: {
                    minCpu?: number | undefined;
                    sustainedSeconds?: number | undefined;
                    wholeSuiteOnly?: boolean | undefined;
                } | undefined;
            }>>;
            hold: z.ZodOptional<z.ZodLazy<z.ZodEffects<z.ZodString, string, string>>>;
            lease: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>>;
            /**
             * 2.171.0. With `{person}` in `lease`: what fills it on a person's own press (`--person`). Absent: the line has no
             * place for it, and every lease counts as an agent's.
             */
            personFlag: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            run: {
                test?: string | undefined;
                build?: string | undefined;
                install?: string | undefined;
                typecheck?: string | undefined;
            };
            marks: string[];
            tool?: string | undefined;
            wants?: {
                test?: {
                    minCpu?: number | undefined;
                    sustainedSeconds?: number | undefined;
                    wholeSuiteOnly?: boolean | undefined;
                } | undefined;
                build?: {
                    minCpu?: number | undefined;
                    sustainedSeconds?: number | undefined;
                    wholeSuiteOnly?: boolean | undefined;
                } | undefined;
                install?: {
                    minCpu?: number | undefined;
                    sustainedSeconds?: number | undefined;
                    wholeSuiteOnly?: boolean | undefined;
                } | undefined;
                typecheck?: {
                    minCpu?: number | undefined;
                    sustainedSeconds?: number | undefined;
                    wholeSuiteOnly?: boolean | undefined;
                } | undefined;
            } | undefined;
            cli?: string | undefined;
            direct?: string | undefined;
            hold?: string | undefined;
            lease?: string | undefined;
            personFlag?: string | undefined;
        }, {
            name: string;
            run: {
                test?: string | undefined;
                build?: string | undefined;
                install?: string | undefined;
                typecheck?: string | undefined;
            };
            tool?: string | undefined;
            wants?: {
                test?: {
                    minCpu?: number | undefined;
                    sustainedSeconds?: number | undefined;
                    wholeSuiteOnly?: boolean | undefined;
                } | undefined;
                build?: {
                    minCpu?: number | undefined;
                    sustainedSeconds?: number | undefined;
                    wholeSuiteOnly?: boolean | undefined;
                } | undefined;
                install?: {
                    minCpu?: number | undefined;
                    sustainedSeconds?: number | undefined;
                    wholeSuiteOnly?: boolean | undefined;
                } | undefined;
                typecheck?: {
                    minCpu?: number | undefined;
                    sustainedSeconds?: number | undefined;
                    wholeSuiteOnly?: boolean | undefined;
                } | undefined;
            } | undefined;
            cli?: string | undefined;
            direct?: string | undefined;
            marks?: string[] | undefined;
            hold?: string | undefined;
            lease?: string | undefined;
            personFlag?: string | undefined;
        }>;
    };
    readonly 'document.proposals': {
        readonly says: "Keeps a document per epic and takes edits to it only as proposals the person accepts or rejects.";
        readonly schema: z.ZodObject<{
            name: z.ZodEffects<z.ZodString, string, string>;
            root: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
            main: z.ZodEffects<z.ZodString, string, string>;
            tools: z.ZodObject<{
                sections: z.ZodString;
                source: z.ZodString;
                propose: z.ZodString;
                proposals: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                source: string;
                sections: string;
                propose: string;
                proposals: string;
            }, {
                source: string;
                sections: string;
                propose: string;
                proposals: string;
            }>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            main: string;
            root: string;
            tools: {
                source: string;
                sections: string;
                propose: string;
                proposals: string;
            };
        }, {
            name: string;
            main: string;
            root: string;
            tools: {
                source: string;
                sections: string;
                propose: string;
                proposals: string;
            };
        }>;
    };
    readonly 'review.drafts': {
        readonly says: "Keeps the person's draft review of a pull or merge request, and takes comments and a proposed review into it beside theirs.";
        readonly schema: z.ZodObject<{
            name: z.ZodEffects<z.ZodString, string, string>;
            tools: z.ZodObject<{
                comment: z.ZodString;
                propose: z.ZodString;
                drop: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                propose: string;
                comment: string;
                drop: string;
            }, {
                propose: string;
                comment: string;
                drop: string;
            }>;
            send: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            tools: {
                propose: string;
                comment: string;
                drop: string;
            };
            send?: string | undefined;
        }, {
            name: string;
            tools: {
                propose: string;
                comment: string;
                drop: string;
            };
            send?: string | undefined;
        }>;
    };
    readonly 'checklist.holder': {
        readonly says: "Keeps the person's checklists, holds them against work, and takes another module's answer to an item.";
        readonly schema: z.ZodObject<{
            name: z.ZodEffects<z.ZodString, string, string>;
            tools: z.ZodObject<{
                list: z.ZodString;
                create: z.ZodString;
                add: z.ZodString;
                hold: z.ZodString;
                check: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                add: string;
                create: string;
                list: string;
                hold: string;
                check: string;
            }, {
                add: string;
                create: string;
                list: string;
                hold: string;
                check: string;
            }>;
            /**
             * 2.85.0. `json`: its `list` tool also takes `format: 'json'` and then answers JSON instead of the
             * print — `{ lists: [{ id, name, held }] }` with no `checklist`, `{ id, name, held, items }` with one
             * (`checklistListsJson`, `checklistJson`; read with `checklistJsonIn`). Absent: the print only.
             */
            formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["json"]>, "many">>;
            /**
             * 2.190.0. The two routes another module's PAGE works the person's standing checklist through, for one
             * ref (`fetchService`). Absent: the holder has none, and a consumer shows nothing.
             *
             * - `read`: `GET <read>?project=<abs>&ref=<ref>&type=<issue|mr|pr>` answers `checklistForRef`. Read-only.
             * - `answer`: `POST` `checklistAnswerParams` answers `checklistForRef` as it is afterwards. The answer is
             *   recorded as the PERSON's, so a holder takes it only from another module's server (`vouchCaller`),
             *   never at its MCP door, and records which module it was pressed in from that proof: no field of the
             *   body says who answers. `vouchCaller` proves the module and not the person, so a consumer posts it
             *   only for a press on its own page (its ticket), and offers no tool that does.
             */
            forRef: z.ZodOptional<z.ZodObject<{
                read: z.ZodEffects<z.ZodString, string, string>;
                answer: z.ZodEffects<z.ZodString, string, string>;
                /** 2.213.0. Read-only host POST of checklistEvaluateParams returning checklistEvaluation. */
                evaluate: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            }, "strip", z.ZodTypeAny, {
                answer: string;
                read: string;
                evaluate?: string | undefined;
            }, {
                answer: string;
                read: string;
                evaluate?: string | undefined;
            }>>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            tools: {
                add: string;
                create: string;
                list: string;
                hold: string;
                check: string;
            };
            formats?: "json"[] | undefined;
            forRef?: {
                answer: string;
                read: string;
                evaluate?: string | undefined;
            } | undefined;
        }, {
            name: string;
            tools: {
                add: string;
                create: string;
                list: string;
                hold: string;
                check: string;
            };
            formats?: "json"[] | undefined;
            forRef?: {
                answer: string;
                read: string;
                evaluate?: string | undefined;
            } | undefined;
        }>;
    };
    readonly 'work.status': {
        readonly says: "Runs work per issue and says, by the issue, what stage it is at.";
        readonly schema: z.ZodObject<{
            name: z.ZodEffects<z.ZodString, string, string>;
            jobs: z.ZodEffects<z.ZodString, string, string>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            jobs: string;
        }, {
            name: string;
            jobs: string;
        }>;
    };
    readonly 'diagram.writer': {
        readonly says: "Draws diagrams an agent writes, per epic, with one tool.";
        readonly schema: z.ZodObject<{
            name: z.ZodEffects<z.ZodString, string, string>;
            tool: z.ZodString;
            kinds: z.ZodArray<z.ZodEnum<["sequence", "graph"]>, "many">;
        }, "strip", z.ZodTypeAny, {
            name: string;
            kinds: ("sequence" | "graph")[];
            tool: string;
        }, {
            name: string;
            kinds: ("sequence" | "graph")[];
            tool: string;
        }>;
    };
    readonly 'page.viewer': {
        readonly says: "Shows web pages on the kehikko, and opens an address an agent hands it.";
        readonly schema: z.ZodObject<{
            name: z.ZodEffects<z.ZodString, string, string>;
            tool: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            name: string;
            tool: string;
        }, {
            name: string;
            tool: string;
        }>;
    };
    readonly 'cue.targets': {
        readonly says: "Has tools a narrated walk-through can cue, so its page shows what a line is about.";
        readonly schema: z.ZodObject<{
            name: z.ZodEffects<z.ZodString, string, string>;
            cues: z.ZodArray<z.ZodObject<{
                tool: z.ZodString;
                says: z.ZodEffects<z.ZodString, string, string>;
                args: z.ZodDefault<z.ZodEffects<z.ZodRecord<z.ZodString, z.ZodEffects<z.ZodString, string, string>>, Record<string, string>, Record<string, string>>>;
                reader: z.ZodOptional<z.ZodString>;
                stop: z.ZodDefault<z.ZodBoolean>;
            }, "strip", z.ZodTypeAny, {
                says: string;
                tool: string;
                stop: boolean;
                args: Record<string, string>;
                reader?: string | undefined;
            }, {
                says: string;
                tool: string;
                stop?: boolean | undefined;
                args?: Record<string, string> | undefined;
                reader?: string | undefined;
            }>, "many">;
        }, "strip", z.ZodTypeAny, {
            name: string;
            cues: {
                says: string;
                tool: string;
                stop: boolean;
                args: Record<string, string>;
                reader?: string | undefined;
            }[];
        }, {
            name: string;
            cues: {
                says: string;
                tool: string;
                stop?: boolean | undefined;
                args?: Record<string, string> | undefined;
                reader?: string | undefined;
            }[];
        }>;
    };
    readonly 'module.folders': {
        readonly says: "Owns folders under the project's .kehikot/, and says what is in each.";
        readonly schema: z.ZodObject<{
            name: z.ZodEffects<z.ZodString, string, string>;
            folders: z.ZodArray<z.ZodObject<{
                folder: z.ZodEffects<z.ZodString, string, string>;
                says: z.ZodEffects<z.ZodString, string, string>;
                derived: z.ZodDefault<z.ZodBoolean>;
            }, "strip", z.ZodTypeAny, {
                says: string;
                folder: string;
                derived: boolean;
            }, {
                says: string;
                folder: string;
                derived?: boolean | undefined;
            }>, "many">;
        }, "strip", z.ZodTypeAny, {
            name: string;
            folders: {
                says: string;
                folder: string;
                derived: boolean;
            }[];
        }, {
            name: string;
            folders: {
                says: string;
                folder: string;
                derived?: boolean | undefined;
            }[];
        }>;
    };
    readonly 'conversations.finder': {
        readonly says: "Says which of its CLI's conversations worked on a ref, a branch or a folder, and files one under a place when the host asks.";
        readonly schema: z.ZodObject<{
            name: z.ZodEffects<z.ZodString, string, string>;
            program: z.ZodEffects<z.ZodString, string, string>;
            find: z.ZodEffects<z.ZodString, string, string>;
            bring: z.ZodEffects<z.ZodString, string, string>;
        }, "strip", z.ZodTypeAny, {
            find: string;
            name: string;
            program: string;
            bring: string;
        }, {
            find: string;
            name: string;
            program: string;
            bring: string;
        }>;
    };
    readonly 'agent.tasks': {
        readonly says: "Starts a new conversation for one of Kehikot's own tasks, fed a brief on launch.";
        readonly schema: z.ZodObject<{
            name: z.ZodEffects<z.ZodString, string, string>;
            program: z.ZodEffects<z.ZodString, string, string>;
            start: z.ZodEffects<z.ZodString, string, string>;
            view: z.ZodEffects<z.ZodString, string, string>;
            /** 2.117.0. What of a start it acts on, beside the rest. A list that does not parse is dropped: it takes nothing more. */
            takes: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
            /**
             * 2.122.0. A route on its origin, `POST { project, session, why }` (`agentTaskStopParams`): stop the run of a task
             * it started, answering `agentTaskStopResult`. Only the host (`vouchHost`). Optional: a module that says none
             * cannot be asked, and a host says "<Name> can't stop a run yet" and holds the run apart instead. A `stop` that
             * does not parse is none.
             */
            stop: z.ZodCatch<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>;
            /**
             * 2.126.0. How its program is held to READING in a conversation started with `prepare: true`, in one sentence for the
             * person ("Claude Code runs in plan mode: it reads and proposes, and edits nothing."). A module that says `prepare`
             * in `takes` says this too; without it, it takes no `prepare` (`tasksPrepare`). A sentence that does not parse is none.
             */
            reads: z.ZodCatch<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            start: string;
            program: string;
            view: string;
            reads?: string | undefined;
            stop?: string | undefined;
            takes?: string[] | undefined;
        }, {
            name: string;
            start: string;
            program: string;
            view: string;
            reads?: unknown;
            stop?: unknown;
            takes?: unknown;
        }>;
    };
    readonly 'agent.setup': {
        readonly says: "Owns the person's choice of whether its program uses every module's tools and skills outside Kehikot too.";
        readonly schema: z.ZodObject<{
            name: z.ZodEffects<z.ZodString, string, string>;
            program: z.ZodEffects<z.ZodString, string, string>;
            cli: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            name: string;
            program: string;
            cli: string;
        }, {
            name: string;
            program: string;
            cli: string;
        }>;
    };
    readonly 'agent.delivery': {
        readonly says: "Hands the messages Kehikot keeps to the conversations its program runs, and says how a conversation started elsewhere is placed.";
        readonly schema: z.ZodObject<{
            name: z.ZodEffects<z.ZodString, string, string>;
            program: z.ZodEffects<z.ZodString, string, string>;
            deliver: z.ZodEffects<z.ZodString, string, string>;
            adopt: z.ZodEffects<z.ZodString, string, string>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            program: string;
            deliver: string;
            adopt: string;
        }, {
            name: string;
            program: string;
            deliver: string;
            adopt: string;
        }>;
    };
    readonly 'steps.brief': {
        readonly says: "Says what an agent asked to do one step of its plan is told, built from the plan alone; asked only by the host.";
        readonly schema: z.ZodObject<{
            brief: z.ZodEffects<z.ZodString, string, string>;
        }, "strip", z.ZodTypeAny, {
            brief: string;
        }, {
            brief: string;
        }>;
    };
    readonly 'changes.takeBack': {
        readonly says: "Takes back a change an agent made through its door, when the person presses Take back on the space’s record; asked only by the host.";
        readonly schema: z.ZodObject<{
            takeBack: z.ZodEffects<z.ZodString, string, string>;
        }, "strip", z.ZodTypeAny, {
            takeBack: string;
        }, {
            takeBack: string;
        }>;
    };
    readonly 'checkouts.keeper': {
        readonly says: "Keeps the worktrees on this computer: says what each takes, and is the one that removes a worktree Kehikot made, when it is safe.";
        readonly schema: z.ZodObject<{
            name: z.ZodEffects<z.ZodString, string, string>;
            remove: z.ZodEffects<z.ZodString, string, string>;
            sizes: z.ZodEffects<z.ZodString, string, string>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            remove: string;
            sizes: string;
        }, {
            name: string;
            remove: string;
            sizes: string;
        }>;
    };
};
export type Service = keyof typeof SERVICES;
export declare const SERVICE_NAMES: Service[];
/** What each known service's descriptor is. */
export type ServiceDescriptor<S extends Service> = z.infer<(typeof SERVICES)[S]['schema']>;
/** The first service: a module that runs heavy work in turn. */
export declare const WORK_QUEUE = "work.queue";
/** 2.83.0. A document per epic that takes proposed edits. */
export declare const DOCUMENT_PROPOSALS = "document.proposals";
/** 2.83.0. The person's draft review of a change, which takes comments and a proposed review. */
export declare const REVIEW_DRAFTS = "review.drafts";
/** 2.83.0. The person's checklists, held against work. */
export declare const CHECKLIST_HOLDER = "checklist.holder";
/** 2.83.0. The stage of work, by its issue. */
export declare const WORK_STATUS = "work.status";
/** 2.83.0. Diagrams an agent writes. */
export declare const DIAGRAM_WRITER = "diagram.writer";
/** 2.85.0. A module that shows web pages and opens an address for an agent. */
export declare const PAGE_VIEWER = "page.viewer";
/** 2.85.0. The tools a narrated walk-through may cue. */
export declare const CUE_TARGETS = "cue.targets";
/** 2.85.0. The folders a module owns under `.kehikot/`. */
export declare const MODULE_FOLDERS = "module.folders";
/** 2.88.0. Which of an agent module's conversations worked on a ref, and filing one under a place. */
export declare const CONVERSATIONS_FINDER = "conversations.finder";
/** 2.88.0. A new conversation for one of Kehikot's own tasks, fed a brief. */
export declare const AGENT_TASKS = "agent.tasks";
/** 2.91.0. The person's choice of setting up an agent program, user-wide, with every module's tools and skills. */
export declare const AGENT_SETUP = "agent.setup";
/** 2.96.0. Hands kept messages to an agent module's own conversations; says how one is placed. */
export declare const AGENT_DELIVERY = "agent.delivery";
/** 2.123.0. The plan's own brief of one step, for the host. */
export declare const STEPS_BRIEF = "steps.brief";
/** 2.138.0. Takes back an agent's change on the person's press (Jalez/kehikko-protocol#181). */
export declare const CHANGES_TAKE_BACK = "changes.takeBack";
/** 2.127.0. The one module that removes worktrees Kehikot made, and says their sizes. */
export declare const CHECKOUTS_KEEPER = "checkouts.keeper";
/**
 * `services` in a manifest: each service this module provides, by name, and its descriptor. A known
 * service's descriptor must parse with its schema, or the whole field is dropped (the manifest still
 * runs); an unknown service's is carried as it came.
 */
export declare const servicesSchema: z.ZodEffects<z.ZodEffects<z.ZodRecord<z.ZodString, z.ZodUnknown>, Record<string, unknown>, Record<string, unknown>>, Record<string, unknown>, Record<string, unknown>>;
export type Services = z.infer<typeof servicesSchema>;
/** A known service's descriptor, parsed; null when it is absent or does not parse. */
export declare function serviceDescriptor<S extends Service>(service: S, descriptor: unknown): ServiceDescriptor<S> | null;
/** What a manifest says it provides: the names of `services`, `[]` when none. */
export declare function servicesOf(manifest: {
    services?: Record<string, unknown> | null;
} | null | undefined): string[];
/**
 * `services.find`'s params, from a module's server or page: who provides this service here. `kehikko`
 * (a key, with the project a server question names or the page stands in) asks also whether each one is
 * placed there.
 */
export declare const servicesFindParams: z.ZodObject<{
    service: z.ZodString;
    kehikko: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    service: string;
    kehikko?: string | undefined;
}, {
    service: string;
    kehikko?: string | undefined;
}>;
/** One provider: its id, its registered name, its descriptor as its manifest says it, and whether it is placed on the kehikko asked about (null when none was). */
export declare const serviceProviderSchema: z.ZodObject<{
    module: z.ZodString;
    name: z.ZodString;
    descriptor: z.ZodDefault<z.ZodNullable<z.ZodUnknown>>;
    placed: z.ZodDefault<z.ZodNullable<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    module: string;
    placed: boolean | null;
    descriptor?: unknown;
}, {
    name: string;
    module: string;
    descriptor?: unknown;
    placed?: boolean | null | undefined;
}>;
export type ServiceProvider = z.infer<typeof serviceProviderSchema>;
/**
 * `services.find`'s answer: the modules that provide the service and are IN USE on this host — registered
 * here and answering, as its last look at the modules found them — placed ones first. Empty when there
 * is none.
 */
export declare const servicesFindResult: z.ZodObject<{
    providers: z.ZodArray<z.ZodObject<{
        module: z.ZodString;
        name: z.ZodString;
        descriptor: z.ZodDefault<z.ZodNullable<z.ZodUnknown>>;
        placed: z.ZodDefault<z.ZodNullable<z.ZodBoolean>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
        placed: boolean | null;
        descriptor?: unknown;
    }, {
        name: string;
        module: string;
        descriptor?: unknown;
        placed?: boolean | null | undefined;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    providers: {
        name: string;
        module: string;
        placed: boolean | null;
        descriptor?: unknown;
    }[];
}, {
    providers: {
        name: string;
        module: string;
        descriptor?: unknown;
        placed?: boolean | null | undefined;
    }[];
}>;
export type ServicesFindResult = z.infer<typeof servicesFindResult>;
/** The first provider of a known service whose descriptor parses, with it; null when none does. */
export declare function providerOf<S extends Service>(service: S, providers: readonly ServiceProvider[] | null | undefined): {
    module: string;
    name: string;
    placed: boolean | null;
    descriptor: ServiceDescriptor<S>;
} | null;
/** The work queue's run line for one kind of work with the command in it; null when it does not take that kind. */
export declare function workRunLine(queue: WorkQueue, kind: WorkKind, command: string): string | null;
/**
 * How to hand one command to a work queue, in one sentence built only from its descriptor: "Run it
 * through Queue: `… -- vitest run` from the same folder, or with the queue_run tool." Null when it does
 * not take that kind of work.
 */
export declare function workQueueSaid(queue: WorkQueue, kind: WorkKind, command: string): string | null;
/**
 * The provider's rule for one kind of work, every field filled in (`WORK_WANT_DEFAULTS`); null when it
 * does not want that kind flagged: it does not take it (`run`), or it says `wants` and leaves the kind out.
 * `wholeSuiteOnly` is false for every kind but `test`.
 */
export declare function workWant(queue: Pick<WorkQueue, 'run' | 'wants'>, kind: WorkKind): WorkWant | null;
/**
 * Whether a test command runs the whole suite: after the runner (`bun test`, `vitest [run]`, `jest`,
 * `playwright test`, `npm test`, `bun run test`), no file argument (a word with an extension such as
 * `a.test.tsx`), no bare word that is not a usual folder name (a runner reads it as a name filter), and
 * no option that picks tests by name (`-t`). Folders (`test/`, `src/unit`) keep it whole. A command whose
 * runner it cannot find counts as whole.
 */
export declare function wholeSuite(command: string): boolean;
/** One run a consumer saw outside the queue: its kind, its command line, and the CPU it has held for how long. */
export interface SeenRun {
    kind: WorkKind;
    command: string;
    /** The CPU it has used at least, in percent of one core, over the last `seconds`. */
    cpu: number;
    /** How long it has held at least `cpu`, in seconds. */
    seconds: number;
}
/**
 * Whether the work queue wants this run handed to it, so a consumer flags it: it wants the kind
 * (`workWant`), the run held at least `minCpu` for at least `sustainedSeconds`, and, for a test run under
 * `wholeSuiteOnly`, it runs the whole suite (`wholeSuite`). False otherwise — never flag on your own rule.
 */
export declare function wantsQueued(queue: Pick<WorkQueue, 'run' | 'wants'>, run: SeenRun): boolean;
/**
 * The document's folder for an epic, relative to the project (`root` with the epic in it). 2.136.0: and with the
 * space's folder for `{space}` (`spaceFolder`): the space given, or the epic's own top-level space when none is.
 */
export declare function documentRoot(document: Pick<DocumentProposals, 'root'>, epic: string, space?: SpaceLike | null): string;
/** The folder every epic's document is under, relative to the project: `root` up to the first `{epic}` (2.136.0: or `{space}`), without the trailing `/`. */
export declare function documentsFolder(document: Pick<DocumentProposals, 'root'>): string;
/**
 * `sessions.placeOf`'s params, from a module's server about one project: the place an agent session is
 * filed under, by the session's own id (an agent's conversation id, as the module that runs it records
 * it). The host answers from the records it already reads for its door (`RECORDED_PLACE_PATH` on the
 * modules that issued place tokens in that project), so no module reads another's folder for it.
 */
export declare const sessionsPlaceOfParams: z.ZodObject<{
    session: z.ZodString;
}, "strip", z.ZodTypeAny, {
    session: string;
}, {
    session: string;
}>;
/**
 * The place: the epic, the parts and the kehikko key, as the record says it now; `null` when no record names that session.
 * 2.144.0: `space`, the space it is filed under as its whole path of ids at any depth, `[]` for Root — what a
 * conversation below a part, or at Root, is placed by, which epic and parts cannot say. Absent from an older host: read
 * the place with `placeOfSpace`, which falls back to the epic and parts.
 */
export declare const sessionsPlaceOfResult: z.ZodObject<{
    place: z.ZodNullable<z.ZodObject<{
        epic: z.ZodNullable<z.ZodString>;
        parts: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        kehikko: z.ZodNullable<z.ZodString>;
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strip", z.ZodTypeAny, {
        epic: string | null;
        parts: string[];
        kehikko: string | null;
        space?: string[] | undefined;
    }, {
        epic: string | null;
        kehikko: string | null;
        space?: string[] | undefined;
        parts?: string[] | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    place: {
        epic: string | null;
        parts: string[];
        kehikko: string | null;
        space?: string[] | undefined;
    } | null;
}, {
    place: {
        epic: string | null;
        kehikko: string | null;
        space?: string[] | undefined;
        parts?: string[] | undefined;
    } | null;
}>;
export type SessionsPlaceOfResult = z.infer<typeof sessionsPlaceOfResult>;
/**
 * 2.144.0. The space a `sessions.placeOf` place is filed under, as a path of ids (`[]`: Root): its `space` when the host
 * said one, else the older epic and parts read through the one compatibility mapping (`spaceFromEpicParts`) — an epic
 * with several parts is the epic. Null when there is no place, or an older host's place names no epic (it cannot say
 * whether that is Root). Pure.
 */
export declare function placeOfSpace(place: SessionsPlaceOfResult['place'] | null | undefined): string[] | null;
