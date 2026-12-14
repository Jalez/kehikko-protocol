import { modulePort } from '../serve/ports.js'

/**
 * Bind a server, and when the port was taken between finding it free and binding it, bind the next
 * free one (2.181.1).
 *
 * Finding a port free (a probe that listens and closes) and binding it are two steps, so another
 * program can take it in between. Modules that start together in ONE process as Workers (the host's
 * module host) race for the same free port: one of them lost, Bun threw "Failed to start server. Is
 * port N in use?", and the module ended before it answered, which a host counts as a failed start.
 * The loser now tries the next free port, from the one it lost (`modulePort`, which keeps it near
 * its claimed port inside `MODULE_PORTS`), at most `BIND_TRIES` times. Any other error is thrown as
 * it was.
 */
export const BIND_TRIES = 5

/** Whether an error is the port being in use (Bun's message, or a node-style code). */
export function portInUse(error: unknown): boolean {
  const e = error as { code?: unknown; message?: unknown } | null
  return e?.code === 'EADDRINUSE' || (typeof e?.message === 'string' && /in use/i.test(e.message))
}

export interface BindDeps {
  /** The next port to try after `lost`, or null when there is none (`modulePort` by default). */
  next?(lost: number, tried: ReadonlySet<number>): Promise<number | null>
  say?(line: string): void
}

export async function bindRetrying<S>(id: string, first: number, serve: (port: number) => S, deps: BindDeps = {}): Promise<{ server: S; port: number }> {
  const next = deps.next ?? ((lost, tried) => modulePort({ start: lost + 1, taken: (port) => tried.has(port) }))
  const say = deps.say ?? ((line: string) => console.error(line))
  const tried = new Set<number>()
  let port = first
  for (let attempt = 1; ; attempt++) {
    try {
      return { server: serve(port), port }
    } catch (error) {
      if (!portInUse(error) || attempt >= BIND_TRIES) throw error
      tried.add(port)
      const other = await next(port, tried)
      if (other === null) throw error
      say(`${id}: port ${port} was taken between finding it free and binding it; binding ${other} instead.`)
      port = other
    }
  }
}
