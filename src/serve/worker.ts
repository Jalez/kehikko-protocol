import { isMainThread, parentPort } from 'node:worker_threads'

/**
 * What a module says to, and is told by, the program that runs it in a Worker (2.177.0) — a
 * supervisor that holds several modules in one process, one `Worker` each. Design notes:
 * docs/workers.md.
 *
 * A module run as its own process (the main thread) says none of this and listens for none of it:
 * it is stopped by SIGINT/SIGTERM as before. In a Worker, process-wide signals are the
 * supervisor's, so `run()` registers no signal or exit handler and is stopped by a message instead.
 *
 *   supervisor → module   { type: 'kehikot.stop' }
 *   module → supervisor   { type: 'kehikot.listening', id, port }       Bun.serve is bound
 *                         { type: 'kehikot.stopped', id }               onStop finished (or hit its cap)
 *                         { type: 'kehikot.leaving', id, status, why, code }   about to `process.exit(code)`
 */

/** Asked of a module in a Worker: run `run()`'s own stop (`onStop` included), then answer `kehikot.stopped`. */
export const WORKER_STOP = 'kehikot.stop'
export const WORKER_STOPPED = 'kehikot.stopped'
export const WORKER_LISTENING = 'kehikot.listening'
export const WORKER_LEAVING = 'kehikot.leaving'

/** Why a module leaves before it serves: the three exits of `claimOrLeave` and `anyPortOrLeave`. */
export type LeavingStatus = 'already-running' | 'nowhere' | 'no-free-port'

export interface WorkerStop {
  type: typeof WORKER_STOP
}
export interface WorkerListening {
  type: typeof WORKER_LISTENING
  id: string
  port: number
}
export interface WorkerStopped {
  type: typeof WORKER_STOPPED
  id: string
}
export interface WorkerLeaving {
  type: typeof WORKER_LEAVING
  id: string
  status: LeavingStatus
  /** The sentence the module also prints. */
  why: string
  /** The code it exits with right after: 0 for already-running, 1 otherwise. */
  code: 0 | 1
}
/** Everything a module in a Worker posts to its parent. */
export type FromWorker = WorkerListening | WorkerStopped | WorkerLeaving

/** Whether this code runs in a Worker, not as a process's main thread. */
export function inWorker(): boolean {
  return !isMainThread && parentPort !== null
}

/** Post to the supervisor when in a Worker; nothing at all on the main thread. */
export function tellParent(message: FromWorker): void {
  if (!inWorker()) return
  try {
    parentPort!.postMessage(message)
  } catch {
    /* The port is closed: the supervisor is gone, and there is nobody to tell. */
  }
}

/** Whether a message from the parent asks for a stop. Pure. */
export function isStop(message: unknown): message is WorkerStop {
  return !!message && typeof message === 'object' && (message as { type?: unknown }).type === WORKER_STOP
}

/**
 * In a Worker, answer `kehikot.stop` with `stop()` and then `kehikot.stopped`, once. Returns a
 * function that stops listening. On the main thread it does nothing and returns a no-op.
 */
export function stopOnMessage(id: string, stop: () => Promise<void>): () => void {
  const port = inWorker() ? parentPort! : null
  if (!port) return () => {}
  const listener = (message: unknown) => {
    if (!isStop(message)) return
    port.off('message', listener)
    void stop().finally(() => tellParent({ type: WORKER_STOPPED, id }))
  }
  port.on('message', listener)
  return () => port.off('message', listener)
}
