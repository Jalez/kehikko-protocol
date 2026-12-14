import { afterEach, describe, expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { WORKER_LEAVING, WORKER_LISTENING, WORKER_STOP, WORKER_STOPPED, isStop } from '../src/serve/worker.js'

/** 2.177.0: `run` in a Worker registers no signal handlers, is stopped by a message, and says when it listens or leaves. */

const FIXTURE = join(import.meta.dirname, 'fixtures', 'ready', 'worker.ts')
const get = Bun.fetch
const scratch: string[] = []
const workers: Worker[] = []
const held: Server[] = []
afterEach(() => {
  for (const worker of workers.splice(0)) worker.terminate()
  for (const server of held.splice(0)) server.close()
  for (const dir of scratch.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function checkout(): string {
  const dir = mkdtempSync(join(tmpdir(), 'kehikot-worker-'))
  scratch.push(dir)
  const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' })
  git('init', '-q')
  git('config', 'user.email', 'test@example.invalid')
  git('config', 'user.name', 'Test')
  writeFileSync(join(dir, 'source.ts'), 'export {}\n')
  git('add', '.')
  git('commit', '-q', '-m', 'one')
  return dir
}

/** A port held by something that is not a module (it accepts and never answers). */
async function holdPort(): Promise<number> {
  return await new Promise((resolve) => {
    const server = createServer(() => {})
    held.push(server)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      resolve(typeof address === 'object' && address ? address.port : 0)
    })
  })
}

async function freePort(): Promise<number> {
  const port = await holdPort()
  await new Promise((resolve) => held.pop()!.close(resolve))
  return port
}

function envFor(dir: string, prefer: number, span = 20): Record<string, string> {
  return {
    ...(process.env as Record<string, string>),
    PORT: '',
    KEHIKOT_MODULES_DIR: join(dir, 'registry'),
    FIXTURE_DIR: dir,
    FIXTURE_PREFER: String(prefer),
    FIXTURE_SPAN: String(span),
    FIXTURE_MARKER: join(dir, 'stopped.txt'),
  }
}

type Said = { type: string; [key: string]: unknown }

interface Started {
  worker: Worker
  messages: Said[]
  exited: Promise<number>
  next(type: string, ms?: number): Promise<Said>
}

function startWorker(env: Record<string, string>): Started {
  const worker = new Worker(FIXTURE, { env } as WorkerOptions)
  workers.push(worker)
  const messages: Said[] = []
  const waiting: { type: string; resolve: (message: Said) => void }[] = []
  worker.addEventListener('message', (event) => {
    const message = (event as MessageEvent).data as Said
    messages.push(message)
    for (const one of waiting.filter((w) => w.type === message.type)) {
      waiting.splice(waiting.indexOf(one), 1)
      one.resolve(message)
    }
  })
  const exited = new Promise<number>((resolve) => worker.addEventListener('close', (event) => resolve((event as CloseEvent).code ?? 0)))
  const next = (type: string, ms = 5000) => {
    const had = messages.find((m) => m.type === type)
    if (had) return Promise.resolve(had)
    return new Promise<Said>((resolve, reject) => {
      waiting.push({ type, resolve })
      setTimeout(() => reject(new Error(`no ${type} within ${ms} ms; got ${JSON.stringify(messages)}`)), ms)
    })
  }
  return { worker, messages, exited, next }
}

describe('run in a Worker', () => {
  test('the message shapes', () => {
    expect([WORKER_STOP, WORKER_STOPPED, WORKER_LISTENING, WORKER_LEAVING]).toEqual(['kehikot.stop', 'kehikot.stopped', 'kehikot.listening', 'kehikot.leaving'])
    expect(isStop({ type: 'kehikot.stop' })).toBe(true)
    expect(isStop({ type: 'kehikot.stopped' })).toBe(false)
    expect(isStop(null)).toBe(false)
  })

  test('says it listens, registers no signal or exit handler, and stops on kehikot.stop after onStop', async () => {
    const dir = checkout()
    const port = await freePort()
    const one = startWorker(envFor(dir, port))
    expect(await one.next(WORKER_LISTENING)).toEqual({ type: WORKER_LISTENING, id: 'kehikot.workerexample', port })
    expect((await one.next('fixture.added')).added).toEqual({ SIGINT: 0, SIGTERM: 0, exit: 0 })
    expect((await get(`http://127.0.0.1:${port}/healthz`)).status).toBe(200)

    one.worker.postMessage({ type: WORKER_STOP })
    expect(await one.next(WORKER_STOPPED)).toEqual({ type: WORKER_STOPPED, id: 'kehikot.workerexample' })
    expect(readFileSync(join(dir, 'stopped.txt'), 'utf8')).toBe('flushed, called 1 time(s)')
    expect(await get(`http://127.0.0.1:${port}/healthz`).then(() => true, () => false)).toBe(false)
  })

  test('a second copy says it is leaving as already-running, and only its Worker ends, with 0', async () => {
    const dir = checkout()
    const port = await freePort()
    const first = startWorker(envFor(dir, port))
    await first.next(WORKER_LISTENING)
    const second = startWorker(envFor(dir, port))
    const leaving = await second.next(WORKER_LEAVING)
    expect(leaving).toMatchObject({ type: WORKER_LEAVING, id: 'kehikot.workerexample', status: 'already-running', code: 0 })
    expect(String(leaving.why)).toContain('already running')
    expect(await second.exited).toBe(0)
    expect((await get(`http://127.0.0.1:${port}/healthz`)).status).toBe(200)
  })

  test('nowhere to bind: kehikot.leaving with status nowhere, then the Worker exits 1', async () => {
    const dir = checkout()
    const port = await holdPort()
    const one = startWorker(envFor(dir, port, 1))
    const leaving = await one.next(WORKER_LEAVING)
    expect(leaving).toMatchObject({ type: WORKER_LEAVING, id: 'kehikot.workerexample', status: 'nowhere', code: 1 })
    expect(String(leaving.why)).toContain('could not find a free port')
    expect(await one.exited).toBe(1)
    expect(one.messages.some((m) => m.type === WORKER_LISTENING)).toBe(false)
  })
})

describe('run as a process (the main thread) is as before', () => {
  test('one SIGINT, one SIGTERM and one exit handler; SIGTERM runs onStop and exits 0', async () => {
    const dir = checkout()
    const port = await freePort()
    const child = Bun.spawn(['bun', FIXTURE], { env: envFor(dir, port), stdout: 'pipe', stderr: 'pipe' })
    const reader = (child.stdout as ReadableStream<Uint8Array>).getReader()
    let out = ''
    while (!out.includes('ADDED ') || !out.slice(out.indexOf('ADDED ')).includes('\n')) {
      const { value, done } = await reader.read()
      if (done) break
      out += new TextDecoder().decode(value)
    }
    expect(JSON.parse(out.split('ADDED ')[1]!.split('\n')[0]!)).toEqual({ SIGINT: 1, SIGTERM: 1, exit: 1 })
    child.kill('SIGTERM')
    expect(await child.exited).toBe(0)
    expect(readFileSync(join(dir, 'stopped.txt'), 'utf8')).toBe('flushed, called 1 time(s)')
    expect(existsSync(join(dir, 'stopped.txt'))).toBe(true)
  })
})
