# A space with more than one parent (2.160.0)

Some work belongs to two parts of a project at once: a "Tool requests" space is part of the support portal and just
as much part of the tool catalog. A space therefore has **one home** and may be **listed under other parents**.

- **The home** is the parent it is a child of in the tree. Its folder and worktree, its `.kehikot` place, its path of
  ids and the path tools print are the home's, and nothing else.
- **Other parents** are named on the node by id: `alsoUnder: string[]` (`SpaceNode`, `spaceMapNodeSchema`). In each
  of them it is shown as a sub-space: the SAME space, with the same id, kehikko, sessions and tracker items. Never a
  copy.

`alsoUnder` is additive: absent (or `[]`) is a space with one parent, as every space was before; a parse leaves the
key out when there are none (`withoutEmptyAlsoUnder`), so a tree with no other parents reads exactly as it did. A
host before 2.160.0 strips it and shows the space at its home only; a module before it reads the tree it always read.
At most `LIMITS.SPACE_ALSO_UNDER` (8) per space; ids only, read leniently (`alsoUnderOf`).

A parent id counts only when it names exactly one space of the tree, is not the space itself and is not its home
parent (`alsoListed`, `spaceIdsById`). Ids a host makes are unique in the project; two older parts may share one, and
such an id names no parent. Root is never one: it holds every space already.

## Shown under every parent

`rooted(tree)` places each listed space under every parent it has, with its whole subtree, the placement marked
`also: true`. Its `ids` and `path` stay the home's, so whatever keys by them (a folder, a place, a conversation, a
link) finds the one space; its `depth` is where it is shown. Every placement of the space carries `alsoUnder`: the
other parents' home steps, for the words "also under Support" and "home: Catalog › Tools".

- `familyOf(tree, ids).children` lists it among a parent's sub-spaces; each child says its home `ids` (pass those on,
  never `[...parent, child.id]`) and `also` when its home is elsewhere. `familyOf(...).alsoUnder` is the space's
  other parents.
- `walk`, `flatten`, `rollUp`, `unionOf` and `nest` read each space **once per subtree**: under Support the listed space
  and its subtree are read; at Root, or in a subtree that holds its home as well, only the home is. Counts never
  double.
- A view that draws the tree (a map, a picker) walks `children` and so draws the space once in each parent, with
  `also` to mark it.

## Either path names it

`findSpace`, `spaceOf`, `nodeOf` and so `doorSpaceOf` take a path through any parent (`support/tool-support`) as well
as the home path (`catalog/tools/tool-support`), and answer with the home. One id names the space as before.

## The helpers (`space-parents.ts`)

| helper | what it gives |
| --- | --- |
| `parentsOf(tree, ids)` | every parent, each by its home steps: the home parent first (`[]` is Root), then the others |
| `placesOf(tree, ids)` | every path of ids the space is reached by, the home path first |
| `inAnySubtree(tree, view, candidate)` | `inSubtree` through every parent: what a parent's views and tools reach |
| `strictlyBelowAny(tree, view, candidate)` | the same, not the space itself: what a parent's conversation may watch and start |
| `reaches(tree, from, to)` | THE cycle rule: `to` is `from` or under it by any path. Put a space under a parent only when `reaches(tree, space, parent)` is false |
| `alsoParentsOf(tree, node, home)` | the parents a stored `alsoUnder` names that are spaces of the tree, by home path |

`inSubtree` and `strictlyBelow` stay the home-path rule they always were, ids only: use the `Any` forms where a second
parent must count.

## What a host does

The host keeps `alsoUnder` on its record of each space and edits it only through its one writer: add a parent, remove
one (an unlink there only), and rehome (one of the other parents becomes the home, the old home parent an other one).
Removing a space from its home while other parents list it is refused until one of them is made its home. A listing
or a move that would make a space its own ancestor by any path is refused (`reaches`). Every parent's conversation is
told what the space reports and may watch it; a start in it may come from any parent, one at a time per space.
