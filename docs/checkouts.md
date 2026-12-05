# Worktrees Kehikot made (2.127.0)

A space is its worktree: a space has at most one worktree per repository, the HOST makes it beside the
repository when work starts (`taskFolder`, 2.117.0), and nobody who asks for one names its folder or branch.
This page is about the other end: how one goes away, and who may make it go.

## Who does what

| | |
|---|---|
| The host | Makes worktrees, and says which it made: `checkouts.list` (`checkouts:read`). Asks the keeper to remove one on the person's press. Never deletes a folder itself. |
| The keeper | The ONE module that provides `checkouts.keeper`. Holds every guard and removes, through `git worktree remove` only. Lists every worktree; removes only what the host lists. |
| Other modules | May read sizes from the keeper (`sizes`). Never remove. |
| Agents | Never remove. No tool, no header item, no message makes a removal happen. |

## `checkouts.list`

From a module's server naming its project (`SERVER_METHODS`). The answer is every worktree the host made for
a space of that project: `space`, `spaceName`, `repository`, `folder`, `branch`, `main` (the repository's
main checkout, never removed), `head`, `merged`, `base`, `change`, `madeAt`, `finished`.

- `merged` is what the tracker last said of the change on its branch: `true`, `false`, or `null` when no
  change is known.
- `head` is the head commit of that change as the tracker recorded it (a full sha), or `null`.
- A worktree the host does not list is not Kehikot's: the keeper lists it and never touches it.

## `checkouts.keeper`

`{ name, remove, sizes }`, two routes on the keeper's origin.

- `remove`: posted only by the host as its own (`vouchHost`), only on the person's press, with
  `checkoutRemoveParams`: `why` is `finish` (Finish on a space: the worktree and its local branch go when
  safe), `remove` (Remove on the Inbox line of quiet work: the worktree goes, its branch stays) or `unused`
  (a folder Kehikot stopped using: to the Trash when safe). Answered `checkoutRemoveResult`: `removed`,
  `kept` with why in words, or `gone`.
- `sizes`: posted by another module's server (`vouchCaller`) with `{ project }`, answered with every worktree
  of the project and what it takes; `space` only for one Kehikot made. Read-only.

Mount both as `before` doors: they need the request's headers.

## The rule: safe to remove

A keeper removes a worktree by itself only when ALL hold:

1. the host lists it (Kehikot made it);
2. its work is merged (`mergedCheckout`);
3. nothing is uncommitted, nothing untracked (ignored files do not count);
4. nothing is unpushed;
5. no program, an agent least of all, has its working directory inside it;
6. it is not locked.

On the host's ask (`finish`, `remove`), 2 is not required — the person asked — but 3 to 6 are: a removal
never loses work.

`mergedCheckout`: the tracker has to say merged; then either the local HEAD is in the target branch (a merge
commit, a fast-forward), or the head the tracker recorded is exactly the local HEAD (a squash or a rebase,
which leave no ancestry). A commit made after the change merged keeps the worktree.

## Settings

`CHECKOUT_DEFAULTS`: all the person's.

| | default | whose |
|---|---|---|
| `folders` | 15 | host: past this many folders of a project, the person is asked before another is made, with suggestions of what to finish |
| `quietDays` | 30 | host: after this many quiet days, one Inbox line — keep, finish or remove |
| `auto` | on | keeper: removes merged worktrees by itself |
| `waitHours` | 1 | keeper: once nothing happened in one for this long |
