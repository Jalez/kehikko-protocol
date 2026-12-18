import { FakeDoors } from './kehikot-doors.js'
import type { FakeKehikotOptions } from './kehikot-answers.js'

export { fakeHold, type FakeAsked, type FakeKehikotOptions } from './kehikot-answers.js'
export type { FakeModule, FakeNotice } from './kehikot-messages.js'

/**
 * 2.202.0. A stand-in Kehikot for a module's end-to-end scenarios (`fakeKehikot`): the host's answers to what a module
 * asks of it — the spaces (`spaces.tree`, `links`, `states`, `link`, `sections`, `describe`, `runs`, `unqueue`,
 * `kehikot-spaces.ts`), `tracker.get`, `view.goto`, `services.call`, a module's notices to a session
 * (`messages.notify`, `messages.withdraw`) and a held app restart (`restart.release`) — and the routes a module's
 * server reads (`/host/place`, `/host/project-named`, `/host/is-project`, `/host/server-pass`).
 *
 * The page asks it in-process (`request`, as `Host['request']` does, throwing `HostRefused`); a module's server asks it
 * over HTTP on 127.0.0.1 (`listen`, then `install` or `env`), with `askHost` as it asks Kehikot. It is held as Kehikot
 * holds a module: an unknown module is refused, a pass the module did not mint is refused, and a method whose
 * capability its manifest's `declares.uses` does not list is not answered (`METHODS`, the host's `hold`). A
 * scenario sets the state (the tree, links, states, runs, places, tracker rows) and reads what was asked
 * (`asked`, `went`, `calls`, `notices`, `released`). Node-only.
 *
 * 2.203.0. Also, from `FakeHeld` (`kehikot-held.ts`): `checkouts.list`, `services.find`, `projects.pick`, `record.add`,
 * `record.read`, `messages.tell`, a place carrying its step, more than one project folder and a moved one
 * (`/host/is-project` says `movedTo`), and `writeTree`. A page's `passage.set` and `selection.set` (`pointed`,
 * `selected`) change the context `frame` tells a page connected through the protocol's client (`kehikot-frame.ts`);
 * `neighbours` serves other modules' servers for a `vouchCaller` (`kehikot-neighbours.ts`).
 *
 * 2.204.0. A page's `spaces.create`, with the id the host mints (`FakeSpaces.create`); a server's is refused, as the
 * host refuses it. The stand-in is built in layers, each a file: the spaces (`kehikot-spaces.ts`), what else it holds
 * (`kehikot-held.ts`), the modules, passes, notices and a held restart (`kehikot-messages.ts`), the answers and
 * refusals (`kehikot-answers.ts`) and the routes over HTTP (`kehikot-doors.ts`).
 */
export class FakeKehikot extends FakeDoors {}

/** A stand-in Kehikot for one scenario (see `FakeKehikot`). */
export function fakeKehikot(options: FakeKehikotOptions): FakeKehikot {
  return new FakeKehikot(options)
}
