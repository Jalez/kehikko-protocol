# The spaces' map, for a module (2.132.0)

A host keeps a project's spaces (`spaces.json`), the links between them (`space-links.json`, see
[links between spaces](space-links.md)) and what it knows of each space's conversations. A module that
draws the map — or serves an agent the tools to read and link spaces — reads and edits all of it through
these methods, and never through the files.

| method | capability | from | answers |
|---|---|---|---|
| `spaces.tree` | `spaces:read` | page, server (naming its project) | `spacesTreeResult`: the tree at every depth, and the finished spaces |
| `spaces.links` | `spaces:read` | page, server (naming its project) | `spacesLinksResult`: every link with `by`, `session`, `why`, `stacked`; the plans' order (`source: 'plan'`); `off` when the file does not read |
| `spaces.states` | `spaces:read` | page, server (naming its project) | `spacesStatesResult`: each space's `state` and `why` (`spaceStateOf`), `watched`, `parent`, `finished`; the root's `parent` |
| `spaces.link` | `spaces:links` | page (the person's), server (an agent's, `token`) | `spacesLinkResult` |
| `spaces.parent` | `spaces:links` | page only | `spacesParentResult` |

## Whose an edit is

Where the call came from decides, never a field the caller sets (`spaceLinkCallRefusal`):

- **From a page** the edit is the PERSON's. It needs their fresh press in the frame, passes no `token`, and a
  link it adds has no `by`. Every act is theirs: `add`, `remove` (any link), `take-back` (an agent's link),
  `keep` (an agent's link made theirs), `stack`, `unstack`.
- **From a server** the edit is an AGENT's, for the conversation whose place token it passes. The host signs
  the link with that conversation's module (`by`), keeps the conversation and `why` beside it, holds it to its
  pace (per conversation and per project) and to `linkRefusal`, and refuses `keep` and `take-back` (the
  person's verdicts) and removing a link the person made (`spaceLinkOwnerRefusal`).

`spaces.parent` is the person's alone: from a page, on their press. `[]` names the project itself, the root.

## Following changes

The host announces `CONTENT_SPACES` (epic null) in `context.content` whenever anything these answer may have
changed. Re-read on a different `contentStamp(content, { sources: [CONTENT_SPACES] })`; never poll.

## Opening a space

Going to a space from a node is `view.goto` with `space` (2.89.0) and its `epic`; no method here.
