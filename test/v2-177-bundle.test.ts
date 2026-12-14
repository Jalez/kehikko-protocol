import { afterEach, describe, expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { WORKERS_SINCE, buildBundle, bundleInfoOf, readTarGz, runsFor, runsOf, workerWarnings, type BundleConfig } from '../src/bundle/index.js'

/* 2.177.0. bundle.json says whether the bundle may share a process (`runs`), and the bundler warns on what breaks that. */

const scratch: string[] = []
afterEach(() => {
  for (const dir of scratch.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const put = (root: string, path: string, content: string) => {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), content)
}

function module(protocol: string, bundle: BundleConfig = {}, serve = 'console.log("up")\n'): string {
  const root = mkdtempSync(join(tmpdir(), 'kehikot-runs-'))
  scratch.push(root)
  put(root, 'package.json', JSON.stringify({ name: 'sample', version: '1.0.0', dependencies: { 'kehikot-module-protocol': protocol }, kehikot: { bundle } }))
  put(root, '.gitignore', 'node_modules/\nbundle-out/\n')
  put(root, 'manifest.ts', `export const manifest = { kind: 'kehikot.module', id: 'kehikot.sample', name: 'Sample', version: '1.0.0' }\n`)
  put(root, 'serve.ts', serve)
  put(root, 'node_modules/kehikot-module-protocol/package.json', JSON.stringify({ name: 'kehikot-module-protocol', version: protocol }))
  execFileSync('git', ['init', '-q'], { cwd: root })
  execFileSync('git', ['add', '-A'], { cwd: root })
  execFileSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '-m', 'init'], { cwd: root })
  return root
}

async function built(root: string) {
  const lines: string[] = []
  const done = await buildBundle({ dir: root, out: join(root, 'bundle-out'), log: (line) => lines.push(line) })
  if (!done.ok) throw new Error(done.why)
  const files = readTarGz(await Bun.file(done.archive).bytes())
  const json = JSON.parse(new TextDecoder().decode(files.find((file) => file.path === 'bundle.json')!.data))
  return { info: done.info, json, lines }
}

describe('bundle.json runs', () => {
  test('a bundle on this protocol says worker', async () => {
    const { info, json } = await built(module(WORKERS_SINCE))
    expect(info.runs).toBe('worker')
    expect(json.runs).toBe('worker')
    expect(bundleInfoOf(json).ok).toBe(true)
  })

  test('kehikot.bundle.runs: "process" keeps it a process, and says why', async () => {
    const { json, lines } = await built(module(WORKERS_SINCE, { runs: 'process' }))
    expect(json.runs).toBe('process')
    expect(lines).toContain('runs as a process: kehikot.bundle.runs is "process"')
  })

  test('a module on an older protocol runs as a process: its run() does not know a Worker', async () => {
    const { json } = await built(module('2.176.1'))
    expect(json.runs).toBe('process')
    expect(runsFor({ runs: 'worker' }, '2.176.1').runs).toBe('process')
  })

  test('the bundler warns on process.chdir and process.env writes, and still builds', async () => {
    const { json, lines } = await built(module(WORKERS_SINCE, {}, 'process.chdir("/")\nprocess.env.X = "1"\n'))
    expect(json.runs).toBe('worker')
    expect(lines.filter((line) => line.startsWith('warning: '))).toHaveLength(2)
  })

  test('what counts as a write to process.env', () => {
    expect(workerWarnings('a.ts', 'const p = process.env.PORT')).toEqual([])
    expect(workerWarnings('a.ts', 'if (process.env.PORT === "0") {}')).toEqual([])
    expect(workerWarnings('a.ts', 'process.env["A"] = "b"')).toHaveLength(1)
    expect(workerWarnings('a.ts', 'process.env.A ??= "b"')).toHaveLength(1)
    expect(workerWarnings('a.ts', 'delete process.env.A')).toHaveLength(1)
    expect(workerWarnings('a.ts', 'process.chdir(dir)')[0]).toContain('process.chdir')
  })

  test('absent is process; anything else is refused', () => {
    expect(runsOf({})).toBe('process')
    expect(runsOf({ runs: 'worker' })).toBe('worker')
    const base = { format: 'kehikot.bundle', formatVersion: 1, id: 'kehikot.sample', version: '1.0.0', protocol: null, commit: 'a'.repeat(40), entry: 'serve.ts', builtAt: new Date().toISOString(), bun: null, platforms: null, native: [], files: { 'serve.ts': { sha256: 'a'.repeat(64), size: 1 }, 'run.sh': { sha256: 'a'.repeat(64), size: 1, executable: true } } }
    expect(bundleInfoOf(base).ok).toBe(true)
    expect(bundleInfoOf({ ...base, runs: 'thread' })).toEqual({ ok: false, why: 'bundle.json: runs is not worker or process.' })
  })
})
