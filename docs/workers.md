# A module run in a Worker (2.177.0)

A host may run an official module's bundle in a `Worker` of one shared Bun process (a
supervisor) instead of in a process of its own: two dozen modules then share one runtime instead
of each starting its own. The module's code is the same. `run()` (`/run`) tells the two apart by
`isMainThread` (`node:worker_threads`), and a bundle says whether it may be run that way
(`runs` in `bundle.json`).

## What `run()` does in a Worker

On the main thread, nothing changes: `run()` registers one `SIGINT`, one `SIGTERM` and one `exit`
handler, and a signal runs `stop()` (`onStop`, awaited for at most `stopTimeoutMs`) and exits 0.

In a Worker, the signals and the exit are the supervisor's process's, not the module's. So:

- it registers **no** `process.once('SIGINT' | 'SIGTERM' | 'exit')` handler;
- it listens on `parentPort` for `{ type: 'kehikot.stop' }`, runs its own `stop()` (so `onStop`
  still flushes, with the same cap), then posts `{ type: 'kehikot.stopped', id }` and stops
  listening. The Worker then ends when nothing else holds it; a supervisor `terminate()`s it after
  its grace either way;
- once `Bun.serve` is bound and registered, it posts `{ type: 'kehikot.listening', id, port }`;
- before each of its three early exits it posts `{ type: 'kehikot.leaving', id, status, why, code }`
  and then calls `process.exit(code)`, which in a Worker ends only that Worker:

| `status` | when | `code` |
|---|---|---|
| `already-running` | this module already answers at its port (`claimOrLeave`) | 0 |
| `nowhere` | no port within its span is free (`claimOrLeave`) | 1 |
| `no-free-port` | `PORT=0` and every port in `MODULE_PORTS` is held (`anyPortOrLeave`) | 1 |

`why` is the sentence the module also prints. The names and types are exported from `/serve` and
`/run`: `WORKER_STOP`, `WORKER_STOPPED`, `WORKER_LISTENING`, `WORKER_LEAVING`, `FromWorker`,
`WorkerLeaving`, `LeavingStatus`, `inWorker`, and from `/serve` also `isStop`.

A supervisor starts a Worker with its own `env` (Bun isolates a Worker's `process.env` when it is
given `env`), with `PORT` and the rest as a host sets them for a process.

## What a module promises when its bundle says `worker`

Several modules share the process, so a module that may be run in a Worker:

- **passes an explicit `cwd` to every spawn.** A child started without one inherits the
  supervisor's working directory, and `process.chdir()` throws in a Worker
  (`process.chdir() is not supported in workers`);
- **never writes `process.env`**, nor deletes from it. Read it; pass a changed copy as a child's
  `env`;
- **never relies on process-wide signals** (`process.on('SIGTERM')` and the like): ends what it
  started in `onStop`;
- **leaves only through `run()`'s paths**: never `process.exit` of its own, and nothing that
  patches `globalThis` (`Bun.serve`, `fetch`) for anyone but itself.

`kehikot-bundle build` warns (and still builds) when the bundled server or a script it bundles
calls `process.chdir` or writes `process.env` (`workerWarnings`); the warning says to fix it or to
opt out.

## `runs` in `bundle.json`

```json
{ "format": "kehikot.bundle", "formatVersion": 1, "runs": "worker", "…": "…" }
```

- `"worker"`: the host may run it in a shared process. `"process"`: only as its own process.
- **Absent is `"process"`** (`runsOf`), so every bundle built before 2.177.0 runs as it always did.
- `kehikot-bundle` writes `"worker"` for a module whose installed protocol is 2.177.0 or later
  (`WORKERS_SINCE`), and `"process"` for an older one: its `run()` does not know a Worker.
- A module opts out in its package.json:

  ```json
  "kehikot": { "bundle": { "runs": "process" } }
  ```

The host still decides: a bundle that says `worker` is a permission, not an order (the host runs
only official modules that way, behind its own switch).
