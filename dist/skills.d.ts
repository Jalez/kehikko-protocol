import { z } from './zod.js';
import type { ProvidingManifest } from './provides.js';
/**
 * Agent skills a module offers (2.5.0): instructions an agent session loads, one SKILL.md each. A
 * module lists them in `declares.skills` and serves each one's text at `skillPath(name)` on its own
 * origin, front matter first. The host shows the person that text and installs it only when they
 * press Install; nothing here installs, fetches or decides anything. Which agent reads them is the
 * host's and the person's business: a host installs one for a coding agent, and a module that runs
 * agent sessions (`declares.agentSessions.loadsSkills`, 2.21.0) loads the kehikko-bound ones. A
 * module that installs skills for its own agent (`installsSkills`, 2.23.0) declares skills written for
 * that agent, which a host never installs for another.
 * Design notes: docs/manifest.md, "declares.skills".
 */
/**
 * A skill's name: kebab-case, a lowercase letter first, then lowercase letters and digits in
 * dash-separated runs (`review-pr`, `thesis-2`). No dot, slash or space, so it is a folder name a
 * host can put under an agent's skills folder (`~/.claude/skills/`, say) and never a path. At most `LIMITS.SKILL_NAME` characters.
 */
export declare const SKILL_NAME: RegExp;
/** Where a module serves its skills, under its own origin. `skillPath(name)` is the path of one. */
export declare const SKILLS_PATH = "/kehikot/skills/";
/** The path a module serves one skill's text on: `/kehikot/skills/<name>.md`. Refuses a name that is not one. */
export declare function skillPath(name: string): string;
/** Is this a skill's name, spelled and bounded as `SKILL_NAME` and `LIMITS.SKILL_NAME` say? */
export declare function isSkillName(name: unknown): name is string;
export declare const skillNameSchema: z.ZodString;
/**
 * The ways a skill can need something beside its own module (2.21.0), each with what a host checks
 * against the manifests on the kehikko. A need is a module id (2.12.0) or an object with ONE of these
 * keys; a key this version does not know is carried and never met (`missingNeeds` lists it).
 */
export declare const NEED_KINDS: {
    /** `{ provides: 'steps' }`: some module on the kehikko says it provides this (`declares.provides`). */
    readonly provides: "a module that provides it (declares.provides)";
    /** `{ subject: 'review-draft' }`: some module's door can show or answer for this kind (`mcp.subjects`). */
    readonly subject: "a module whose door has this subject (mcp.subjects)";
    /** `{ reacts: 'address' }`: some module reacts to this part of the context (`reacts`). */
    readonly reacts: "a module that reacts to it (reacts)";
    /** `{ uses: 'trackers:read' }`: some module asks for this capability (`declares.uses`). */
    readonly uses: "a module that asks for it (declares.uses)";
    /** 2.85.0. `{ service: 'review.drafts' }`: some module on the kehikko provides this service (`services`). */
    readonly service: "a module that provides this service (services)";
};
export type NeedKind = keyof typeof NEED_KINDS;
/** A need by what a module provides, says, or asks for, rather than by its id: one key, one word. */
export type CapabilityNeed = {
    provides: string;
} | {
    subject: string;
} | {
    reacts: string;
} | {
    uses: string;
} | {
    service: string;
};
/** One thing a skill needs: a module id, or a `CapabilityNeed`. */
export type SkillNeed = string | CapabilityNeed;
/** A need's one key and word, or null for a module id. A key this version does not know is returned as is. */
export declare function needParts(need: SkillNeed): {
    kind: string;
    word: string;
} | null;
/** One need, as a manifest writes it. */
export declare const skillNeedSchema: z.ZodType<SkillNeed>;
/** The same need spelled the same way, for telling two apart. */
export declare const needKey: (need: SkillNeed) => string;
/**
 * What a skill needs beside its own module (2.12.0): each a module id or, from 2.21.0, what a module
 * provides, says or asks for (`NEED_KINDS`). Each once, at most `LIMITS.SKILL_NEEDS`. The declaring
 * module is implied and need not be listed.
 */
export declare const skillNeedsSchema: z.ZodEffects<z.ZodArray<z.ZodType<SkillNeed, z.ZodTypeDef, SkillNeed>, "many">, SkillNeed[], SkillNeed[]>;
/** One skill a module offers: its name, a line about it for the person choosing, and its version. */
export declare const moduleSkillSchema: z.ZodObject<{
    name: z.ZodString;
    summary: z.ZodString;
    /** The module's own version of this skill. Shown and compared for equality; never parsed. */
    version: z.ZodString;
    /**
     * What must be on the same kehikko for this skill to make sense (2.12.0): other modules by id, or
     * (2.21.0) what some module there provides, says or asks for. A skill that lists any is
     * "kehikko-bound": it belongs in a conversation on a kehikko that has the declaring module and
     * meets every one of these, and never in the person's agent for every project. Absent or empty:
     * the skill works wherever the declaring module is installed.
     */
    needs: z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodType<SkillNeed, z.ZodTypeDef, SkillNeed>, "many">, SkillNeed[], SkillNeed[]>>;
    /**
     * 2.149.0. This skill fills the module's blank: what an agent runs to give a module that has
     * nothing to show yet its first content (a quiz from a chapter, a deck from an outline). Exactly
     * `true` or absent. The module's empty state lists these (`startingSkills`, `GetStarted` in
     * `client/ui`), so a person meeting an empty container is told what fills it and how to run it.
     * A host before 2.149.0 drops the key and changes nothing else; a value that is not `true` is
     * dropped too, so one stray word never costs a manifest its skills.
     */
    starts: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    summary: string;
    version: string;
    needs?: SkillNeed[] | undefined;
    starts?: true | undefined;
}, {
    name: string;
    summary: string;
    version: string;
    needs?: SkillNeed[] | undefined;
    starts?: unknown;
}>;
export type ModuleSkill = z.infer<typeof moduleSkillSchema>;
/**
 * 2.149.0. The skills a manifest marks `starts` (`moduleSkillSchema`), in the manifest's order: what
 * fills the module's blank, for its empty state to list. `[]` when it declares none, or no skills.
 * Takes anything with `declares.skills`, so a module passes its own manifest as built.
 */
export declare function startingSkills<T extends Pick<ModuleSkill, 'name' | 'summary'> & {
    starts?: true;
}>(manifest: {
    declares?: {
        skills?: readonly T[] | null;
    } | null;
} | null | undefined): T[];
/** Is this skill kehikko-bound (2.12.0): does it need any module beside its own? */
export declare function isKehikkoBound(skill: Pick<ModuleSkill, 'needs'>): boolean;
/**
 * Whether one module meets one need: it IS the module an id need names, or its manifest says what a
 * capability need asks for. A need of a kind this version does not know is met by nobody.
 */
export declare function meetsNeed(need: SkillNeed, module: string | ProvidingManifest): boolean;
/**
 * Which of a skill's needs nothing among `present` meets (2.12.0), in the skill's order; empty when
 * it can work there. `present` is what is on one kehikko: from 2.21.0 its modules' manifests (as
 * parsed, or any object with the fields `ProvidingManifest` names), or — as before — just their ids,
 * which meet only id needs. Compares ids as written: a host passes canonical ids on both sides.
 * Decides nothing about the declaring module itself.
 */
export declare function missingNeeds(skill: Pick<ModuleSkill, 'needs'>, present: Iterable<string | ProvidingManifest>): SkillNeed[];
/** A skill `skillsThatLoad` leaves out: what nothing on the kehikko meets, and that in words. */
export interface SkillLeftOut<T> {
    skill: T;
    missing: SkillNeed[];
    /** The missing needs as a person reads them (`needSaid`), joined with commas. */
    said: string;
}
/**
 * 2.44.0. THE RULE for which of a module's skills load into an agent session on one kehikko, shared
 * by the host (what it lists to the session) and every module that loads skills (what it puts in the
 * session): a skill loads when nothing it needs is missing among `present` (`missingNeeds`), so a
 * skill with no `needs` always does. `present` is what is on the kehikko as MANIFESTS — each module's
 * as parsed, or any object with the fields `ProvidingManifest` names — never bare ids: from a bare
 * id a capability need (`{ provides: 'steps' }`) can never be met. A module known only by its id is
 * passed as `{ id }`, and then meets only id needs. `nameOf` names a module for `said` (`needSaid`).
 * Keeps the skills' order; decides nothing about the declaring module itself.
 */
export declare function skillsThatLoad<T extends Pick<ModuleSkill, 'needs'>>(skills: readonly T[], present: readonly ProvidingManifest[], nameOf?: (id: string) => string): {
    load: T[];
    left: SkillLeftOut<T>[];
};
/**
 * One need in words a person reads (2.21.0): a module id as `nameOf` names it (the id's last part,
 * capitalised, by default), a capability need as what kind of module would meet it.
 */
export declare function needSaid(need: SkillNeed, nameOf?: (id: string) => string): string;
/** The module ids a skill's needs name directly, in order: what 2.12.0's `needs` was. */
export declare function neededIds(skill: Pick<ModuleSkill, 'needs'>): string[];
/** The list in `declares.skills`: at most `LIMITS.SKILLS`, no two with one name. */
export declare const moduleSkillsSchema: z.ZodEffects<z.ZodArray<z.ZodObject<{
    name: z.ZodString;
    summary: z.ZodString;
    /** The module's own version of this skill. Shown and compared for equality; never parsed. */
    version: z.ZodString;
    /**
     * What must be on the same kehikko for this skill to make sense (2.12.0): other modules by id, or
     * (2.21.0) what some module there provides, says or asks for. A skill that lists any is
     * "kehikko-bound": it belongs in a conversation on a kehikko that has the declaring module and
     * meets every one of these, and never in the person's agent for every project. Absent or empty:
     * the skill works wherever the declaring module is installed.
     */
    needs: z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodType<SkillNeed, z.ZodTypeDef, SkillNeed>, "many">, SkillNeed[], SkillNeed[]>>;
    /**
     * 2.149.0. This skill fills the module's blank: what an agent runs to give a module that has
     * nothing to show yet its first content (a quiz from a chapter, a deck from an outline). Exactly
     * `true` or absent. The module's empty state lists these (`startingSkills`, `GetStarted` in
     * `client/ui`), so a person meeting an empty container is told what fills it and how to run it.
     * A host before 2.149.0 drops the key and changes nothing else; a value that is not `true` is
     * dropped too, so one stray word never costs a manifest its skills.
     */
    starts: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    summary: string;
    version: string;
    needs?: SkillNeed[] | undefined;
    starts?: true | undefined;
}, {
    name: string;
    summary: string;
    version: string;
    needs?: SkillNeed[] | undefined;
    starts?: unknown;
}>, "many">, {
    name: string;
    summary: string;
    version: string;
    needs?: SkillNeed[] | undefined;
    starts?: true | undefined;
}[], {
    name: string;
    summary: string;
    version: string;
    needs?: SkillNeed[] | undefined;
    starts?: unknown;
}[]>;
/** How many bytes a text takes as UTF-8, the unit `LIMITS.SKILL_TEXT` counts in. */
export declare function skillTextBytes(text: string): number;
/**
 * What is wrong with a skill's text as a module served it, in one sentence a person can read;
 * `null` when nothing is. The text is a SKILL.md: it opens with a front matter block (`---` lines)
 * and fits in `LIMITS.SKILL_TEXT` bytes. A `name:` in the front matter, when there is one, is the
 * skill's own name. A reading, not a check of what the skill says: a host still shows the text.
 */
export declare function skillTextIssue(text: unknown, name: string): string | null;
