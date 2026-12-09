import { describe, expect, test } from 'bun:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { checkModuleServing, checkStartScript, startRunsDevServer } from '../src/check/serving.js'

/* 2.147.0: check:serving fails a module whose `start` runs a dev server. */
describe('check:serving, the start script', () => {
  test('Vite and its kin, however they are put in front of the line, are dev servers', () => {
    for (const start of [
      'vite',
      'vite --port 7000',
      'vite dev',
      'vite serve',
      'vite preview',
      'bunx vite',
      'bunx --bun vite',
      'npx vite',
      'bun x vite',
      'bun --bun x vite',
      'npm exec vite',
      'PORT=7000 vite',
      'env PORT=7000 vite',
      './node_modules/.bin/vite',
      'bun install && vite',
      'next dev',
      'webpack serve',
      'webpack-dev-server',
      'react-scripts start',
      'parcel index.html',
      'nodemon serve.ts',
      'bun --hot serve.ts',
      'bun --watch run serve.ts',
    ]) {
      expect([start, startRunsDevServer({ start })]).toEqual([start, expect.stringContaining('"start" runs')])
    }
  })

  test('a script it runs is followed, once', () => {
    expect(startRunsDevServer({ start: 'bun run dev', dev: 'vite' })).toContain('"dev" runs vite')
    expect(startRunsDevServer({ start: 'npm run web', web: 'bunx vite' })).toContain('"web" runs vite')
    expect(startRunsDevServer({ start: 'yarn dev', dev: 'next dev' })).toContain('"dev" runs next dev')
    /* A loop is read once and is not a dev server. */
    expect(startRunsDevServer({ start: 'bun run a', a: 'bun run start' })).toBeNull()
  })

  test('the built page, a build, and no start at all pass', () => {
    for (const start of ['bun run serve.ts', 'bun serve.ts', './run.sh', 'vite build && bun run serve.ts', 'bun run build && bun run serve.ts', 'parcel build index.html']) {
      expect([start, startRunsDevServer({ start, build: 'bun run build.ts' })]).toEqual([start, null])
    }
    expect(startRunsDevServer({ dev: 'vite' })).toBeNull()
    expect(startRunsDevServer(undefined)).toBeNull()
    expect(checkStartScript({ start: 'bun run serve.ts', dev: 'vite' })).toEqual([])
  })

  test('the failure says what to start instead', () => {
    const [failure] = checkStartScript({ start: 'vite' })
    expect(failure).toContain('"start": "bun run serve.ts"')
    expect(failure).toContain('kehikot-module-protocol/build')
  })

  test('a module directory is checked by its package.json', () => {
    const dir = mkdtempSync(join(tmpdir(), 'check-serving-'))
    try {
      writeFileSync(join(dir, 'package.json'), JSON.stringify({ scripts: { dev: 'vite', start: 'vite' } }))
      expect(checkModuleServing(dir).failures).toEqual([expect.stringContaining('package.json: "start" runs vite')])
      writeFileSync(join(dir, 'package.json'), JSON.stringify({ scripts: { dev: 'vite', start: 'bun run serve.ts' } }))
      expect(checkModuleServing(dir).failures).toEqual([])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  test('the module template starts its built page', () => {
    expect(checkModuleServing(join(import.meta.dirname, '..', 'template')).failures).toEqual([])
  })
})
