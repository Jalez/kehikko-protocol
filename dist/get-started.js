import { z } from './zod.js';
import { LIMITS } from './limits.js';
/**
 * 2.149.0. No blank module: what a module with nothing to show yet tells the person, and the two facts
 * that needs from elsewhere. The skills that fill its blank are its own (`starts` on a declared skill,
 * `startingSkills` in `skills.ts`); how the person RUNS one depends on the agent they talk to, which
 * only the host knows: the kehikko's primary agent (`context.agent`), whose module says how its program
 * spells a skill (`declares.agentSessions.skillPrefix`). The screen is `GetStarted` in `client/ui`;
 * every sentence it says is here, pure, so a module that draws its own says the same.
 * Design notes: docs/client.md, "Get started".
 */
/**
 * How an agent program is told to run a skill: `/name` or `$name`. Closed: a program that runs
 * skills some other way says nothing (`skillPrefix` absent), and the person is shown both spellings.
 */
export const SKILL_PREFIXES = ['/', '$'];
/** A program's spelling, as an agent module declares it (`declares.agentSessions.skillPrefix`). One that does not parse is none. */
export const skillPrefixSchema = /*#__PURE__*/ z.enum(SKILL_PREFIXES);
/**
 * 2.149.0. `context.agent`: the agent a person on this kehikko talks to — its primary agent module
 * (the one they chose, or the only one there) — by the name the person knows it by, and how its
 * program spells a skill when its module says. Null when the kehikko has no agent module, or several
 * and none chosen; absent from a host before 2.149.0. A module reads it only for words: it names no
 * module and grants nothing.
 */
export const contextAgentSchema = /*#__PURE__*/ z.object({
    /** What the person calls the agent: its module's registered name. */
    name: /*#__PURE__*/ z.string().trim().min(1).max(LIMITS.NAME),
    /** How its program runs a skill. Absent when its module does not say; a word this package does not know reads as absent. */
    skillPrefix: /*#__PURE__*/ skillPrefixSchema.optional().catch(undefined),
});
/** The command that runs one skill in this agent: `/quiz-from-chapter`, or `$quiz-from-chapter`. `/` when the agent does not say. */
export function skillCommand(name, agent) {
    return `${agent?.skillPrefix ?? '/'}${name}`;
}
/** The sentences, plain and the same in every module. */
export const GET_STARTED_WORDS = {
    /** The one sentence above the rows, when the module has none better. */
    lede: 'Nothing here yet. An agent can start it.',
    /** How to run a skill, under the rows: the agent's name and spelling when the host says them, both spellings when it does not. */
    how: (agent, example = 'name') => agent?.skillPrefix
        ? `Type ${skillCommand(example, agent)} in ${agent.name}.`
        : `Type /${example} (or $${example}) in ${agent?.name ?? 'your agent'}.`,
    copy: 'Copy',
    copied: 'Copied',
    /** When the clipboard said no: the command is on screen to select. */
    notCopied: 'Could not copy. Select the command instead.',
    ask: 'Ask the agent',
    /** The row's label for a screen reader: what the skill does and the command that runs it. */
    row: (summary, command) => `${summary.replace(/[.\s]+$/, '')}. Command: ${command}`,
    /** The task's title in the host's dialog: one line. */
    title: (name) => `Run the ${name} skill`,
    /** Said after the press, while the host's dialog asks the person. */
    asked: 'Kehikot is asking you to confirm.',
    started: 'Started.',
    /** No module on this kehikko runs agent tasks, or the host would not. `why` is the host's own sentence. */
    notStarted: (why) => (why.trim() ? why.trim() : 'It was not started.'),
};
