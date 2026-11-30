import { type WorkFacts } from '../notices.js';
/**
 * 2.114.0. What git says of a folder a conversation works in (`facts.work`), the same from every agent
 * module: its checkout, its branch, and the project's files changed there — not committed (untracked
 * ones too), or committed since `base` (a branch or ref; default `origin/HEAD`, and nothing when there is
 * none). Null for a folder in no git checkout. Never throws; what git could not say is left out.
 */
export declare function workFactsOf(folder: string, options: {
    project: string;
    base?: string | null;
}): Promise<WorkFacts | null>;
