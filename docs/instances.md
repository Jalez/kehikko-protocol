# Instances: a module's state belongs to the space (2.133.0)

A kehikko is an ARRANGEMENT: which modules, where, how large, folded. What a module holds for its
container — a conversation, a terminal, a view, a scroll, a draft, a selection — is its INSTANCE, and an
instance is **(project, space, module)**. Shapes: `src/instance.ts`.

- Swapping a space's kehikko re-arranges the same instances. A module on both kehikot shows the same
  state; a module only on the new kehikko gets the space's instance of it (made the first time); a module
  the swap dropped keeps its instance for when it comes back.
- One container per module per kehikko (the host's rule), one instance per module per space. The same
  module in two sibling spaces is two instances; picked children are not another instance, the space they
  were picked in is.

## The key

`<space ids joined by '/'>:<module id>`, the root space (the project itself) being the empty path:

| where | key |
|---|---|
| the root space | `:kehikot.claude` |
| a top-level space | `billing:kehikot.claude` |
| below it | `billing/sign-in:kehikot.claude` |

The project is not in the key: what is kept inside a project is the project's already, and a module
keeping an instance's state at machine level keys it with `context.projectId` beside it (see
[ids.md](ids.md)). The key is as stable as the space's id: a move keeps it, a rename never touches it.
`instanceKey`, `readInstanceKey` and `INSTANCE_KEY` spell and read it.

## On the wire

- `context.instance` `{ key, space, module }`: the instance this context is for. Absent from a host
  before 2.133.0. `instanceKeyOf(context, module)` reads it, and falls back to the key made from
  `context.space` — the space, never the kehikko, so a module filing by it keeps the space's state
  through a swap on every host.
- `context.kept` is the instance's string from a host that sends `instance`, whatever kehikko shows it.
  The client reads it again when the context names another INSTANCE, not when only the kehikko changed.
- `state.set` carries `instance` (the key last told) beside `kehikko`. A host that keeps per instance
  files it there; `kehikko` is deprecated for filing and is read only when `instance` is absent (a client
  before 2.133.0), as the instance of the space that kehikko is shown for. `useKept` needs no change.

## Conversations

`ConversationPlace.kehikko` is deprecated for filing: still read, still written for modules that read
it, never part of where a conversation is kept. File a conversation under `placeInstanceKey(place,
module)` (its space by `placeSpaceIds`: the place's `space`, else its epic and one part, else the root),
and compare places with `sameSpacePlace`. `sameConversationPlace`, which also compares the kehikko,
stays for what it always answered.

A module with conversations already filed under a key that holds the kehikko finds them lazily: an old
entry is read under the space it maps to, both are kept when two kehikot of one space filed one each,
the most recent becomes the space's and the other stays in its history. Nothing is deleted.

## Older and newer

- An older module on a newer host ignores `instance` and goes on keying by kehikko, and its
  `state.set` without `instance` is filed for the space that kehikko is shown for.
- A newer module on an older host reads no `instance`; `instanceKeyOf` gives the key from `space`, and
  the host keeps `kept` per kehikko as before.
