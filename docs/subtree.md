# A space's subtree (2.137.0)

One rule for every module and the host:

> A space holds what is specific to it. Viewing a space shows what it holds **and its whole subtree**, nested
> like the tree, in tree order. Root shows everything in the project. Deeper means more specific.

Paper, journeys, issues and pull requests, learning, screenplays, boards and decks all follow it. No module
re-implements it: the tree, a subtree, its order and its roll-up come from `src/subtree.ts`, and nothing there
has a branch for Root, for the top level or for any depth. If something seems to need one, the model is wrong.

## Root is a node like any other

```ts
import { rooted, nodeOf, ROOT_SPACE_NAME } from 'kehikot-module-protocol'

const root = rooted(tree)         // { id: '', name: 'Root', ids: [], path: [], depth: 0, children: [...] }
const here = nodeOf(tree, context.space) // the viewed space, or null when it moved or was removed
```

A space is named by its ids, root first, and `[]` (or `null`) is Root everywhere: in `nodeOf`, `inSubtree`,
`familyOf`, `instanceKey`, the tracker's `space` scope and the door's `space` argument. `spaceRefSchema` is that
shape on the wire. A `SubtreeNode` carries `ids`, `path` (with names, for `spaceSaid`), its absolute `depth`
(Root 0) and its `children`; `relDepth(node, view)` is its depth under the viewed space.

## Reading a subtree

| helper | what it gives |
| --- | --- |
| `walk(node, visit)` | every space of the subtree, the node first, pre-order in tree order; `visit` returning `false` skips that node's children |
| `flatten(node)` | the same as a list of `{ node, relDepth }`, for a list rendering |
| `nest(node, own)` | `Nested<T>`: what each space holds itself (`own`, null for nothing), with its children the same way. A space holding nothing stays a node, so a view can say "nothing here yet" under its heading |
| `rollUp(node, own, combine)` | THE roll-up, bottom-up: `combine(own, childResults, node)`. Latest (max), counts (sum), states (all done ⇒ done; any failing ⇒ failing) and refs (union) are each one `combine` |
| `unionOf(node, own, key?)` | everything the subtree's spaces hold, in tree order, each once: a space's refs, the files it holds |

On disk (tree layout, `context.storage === 'tree'`), `/serve`'s `readSubtree(project, moduleId, tree, view, read)` is
`nest` over each space's `modules/<module>/` folder, in the tree's order; `read(dir, node)` reads one folder.
`spaceOfKehikotPath(path)` goes the other way: from a `.kehikot/spaces/…/modules/<m>/…` path to `{ ids, module, rest }`,
for readers that label or open such files. Neither parses or walks folders a second way.

A view renders `Nested<T>` with one recursive component: the space's own items, then each child under a heading
at its `relDepth`. Writing stays per space: a module writes only the space it is in.

## Which spaces are in

- `inSubtree(view, candidate)`: the space itself or anything under it, at any depth. Root holds everything,
  including what has no space. With children picked in `view` (`Space.picked`), only those children and what is
  under them. Replaces `spaceWithin` (kept as a deprecated alias), `spaceBelow` (removed) and `spaceUnder`.
- `strictlyBelow(view, candidate)`: in the subtree and not the space itself: what a parent's conversation reaches.
  Every space is below Root. `spaceUnder` is its deprecated alias.
- `sameSpace(a, b)`: ids equal; picked children are not read.
- `familyOf(tree, ids)`: the parent (the space directly above; `[]` for a top-level space, whose parent is Root;
  `null` only for Root) and the direct children. `familyOf(tree, [])` is Root's family; `rootFamily` is a
  deprecated alias.

2.160.0: a space may be listed under parents besides its home (`alsoUnder`). `rooted` shows it under each, marked
`also`, with its home ids; the walks above read each space once per subtree; `inAnySubtree`, `strictlyBelowAny`,
`parentsOf` and `reaches` count every parent. See [a space with more than one parent](space-parents.md).

## The `space` a door tool takes

Spread `spaceArgument` into a tool's `inputSchema.properties` and resolve with `doorSpaceOf(args, tree, place)`:

1. `space`: a path of ids (`"auth/sign-in"` or `["auth","sign-in"]`), one id when it names exactly one space,
   or `[]` / `"/"` for Root;
2. else the older `epic` with `part` or `parts` (one part is that child, several are the epic) — read, never
   advertised, and listed in `deprecated` so the door can say so;
3. else the conversation's own place (`DoorPlace.space`, or its epic and parts);
4. else Root.

It answers `{ ok: true, ids, path, said, from, deprecated }` or `{ ok: false, why }` with a sentence to say.

## Tracker items

`tracker.get` and `tracker.refresh` take `space` (`[]` is the whole project) and always mean the subtree: the
refs that space and every space under it holds. `epic` is read as `space: [epic]` and `project: true` as
`space: []` (`trackerScopeOf`); `parts` is no longer read and no longer needs `epic`. A host before 2.137.0 strips
`space` and refuses the call as naming no scope; ask such a host with `epic` or `project`.

## Epic and part

They are the older names of a top-level space and its direct children. `src/compat.ts` holds the one mapping
(`epicPartsOf`, `spaceFromEpicParts`, `spaceAgrees`), used only at the edges: for older hosts, modules and stored
records. No new code reads `context.epic` or `context.parts`.
