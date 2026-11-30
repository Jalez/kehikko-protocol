/**
 * Why a folder is not one a task may run in. `spelling`: no folder is spelled so. `project`: the project itself
 * could not be read. `link`: the way to it goes through a symbolic link. `gone`: there is nothing there now.
 * `not-a-worktree`: it is no linked worktree. `broken`: it and its repository do not point at each other.
 * `other-repository`: it is a worktree of a repository that is neither the project nor standing directly in it.
 */
export type TaskFolderRefusal = 'spelling' | 'project' | 'link' | 'gone' | 'not-a-worktree' | 'broken' | 'other-repository';
/** The words of each, for the person. */
export declare const TASK_FOLDER_SAYS: Record<TaskFolderRefusal, string>;
/** `env`: what the program is run with besides (`GIT_CEILING_DIRECTORIES`), so that git in the folder finds that folder or nothing. */
export type TaskFolder = {
    ok: true;
    folder: string;
    env: {
        GIT_CEILING_DIRECTORIES: string;
    };
} | {
    ok: false;
    reason: TaskFolderRefusal;
    why: string;
};
/**
 * 2.117.0. Whether a task, or a conversation resumed later, may run in this folder for this project
 * (`agentTaskStartParams.folder`), and the folder's real path to run it in. It is where it is — beside the
 * repository, in the project, anywhere: what counts is that it is a LINKED git worktree, its `.git` file and
 * its entry pointing at each other, whose MAIN working tree is, by real path, the project folder or a
 * repository directly in it, and that no component of the way to it is a symbolic link (a host sends its real
 * path). Anything else is refused in words and never run elsewhere instead: in a folder whose `.git` is
 * missing, git acts on the repository ABOVE it (measured: `commit -a` there landed on the main branch). Ask it
 * at every start AND at every resume: a worktree is removed, and what is at a path changes. Reads; runs
 * nothing; never throws.
 */
export declare function taskFolder(project: string, folder: string): TaskFolder;
