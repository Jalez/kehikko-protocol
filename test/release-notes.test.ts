import { describe, expect, test } from 'bun:test'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { bumpFor, checkNoteLine, checkReleaseNote, checkVersion, headlineWords, kindHint, largestKind, parseReleaseNote, parseVersion, splitChange, versionText } from '../src/release-notes.ts'

/* The release-note format (`src/release-notes.ts`, docs/release-notes.md): each change a bold headline of a few words under its kind. */

const NOTES = `Kind: feature

#### New

- **Space runs chart.** Each space's runs, drawn over time, in its own tab.
- **Pinned places.**

#### Fixed

- **Held port on restart.** A module restarted on the port it had,
  not a new one.

## For agents

- \`queue_wait\` waits for a run.
`

describe('reading notes', () => {
  test('each change: its kind from its group, its headline, its detail, its line', () => {
    expect(parseReleaseNote(NOTES)).toEqual([
      { kind: 'feature', headline: 'Space runs chart', detail: "Each space's runs, drawn over time, in its own tab.", line: 5 },
      { kind: 'feature', headline: 'Pinned places', detail: '', line: 6 },
      { kind: 'fix', headline: 'Held port on restart', detail: 'A module restarted on the port it had, not a new one.', line: 10 },
    ])
  })

  test('with no group headings every bullet shares the Kind line; a bullet before this format keeps its words as the detail', () => {
    expect(parseReleaseNote('Kind: fix\n\n- **Fixed lost starts.** — Starts asked for while offline run.\n- A conversation that was already open can now use a module that was installed or updated.\n')).toEqual([
      { kind: 'fix', headline: 'Fixed lost starts', detail: 'Starts asked for while offline run.', line: 3 },
      { kind: 'fix', headline: null, detail: 'A conversation that was already open can now use a module that was installed or updated.', line: 4 },
    ])
    expect(splitChange('__Short lead:__ the rest').headline).toBe('Short lead')
    expect(headlineWords('Held port on restart')).toBe(4)
  })

  test('the For agents section is not a change for people, as a heading or a label, and lines keep their numbers', () => {
    expect(parseReleaseNote(NOTES).map((one) => one.headline)).not.toContain(null)
    const labelled = 'Kind: fix\n\n<!-- a comment\n over two lines -->\n- **Held port.**\n\nFor agents:\n- `queue_wait` waits.\n\n#### New\n\n- **Space runs chart.**\n'
    expect(parseReleaseNote(labelled).map((one) => [one.headline, one.kind, one.line])).toEqual([
      ['Held port', 'fix', 5],
      ['Space runs chart', 'feature', 12],
    ])
  })

  test('imports nothing, so a release gate runs it fetched alone, before any install', async () => {
    const source = await Bun.file(join(import.meta.dir, '../src/release-notes.ts')).text()
    expect(source).not.toMatch(/^\s*import\s/m)
  })
})

describe('checking notes', () => {
  test('good notes pass, with no warning', () => {
    expect(checkReleaseNote(NOTES)).toMatchObject({ failures: [], warnings: [] })
  })

  test('a long headline is refused at its line; 5 or 6 words warn', () => {
    const notes = 'Kind: feature\n\n- **Each space now has a chart of its runs over time.** In its own tab.\n- **Runs chart for every space.**\n'
    const check = checkReleaseNote(notes)
    expect(check.failures).toEqual([{ line: 3, message: expect.stringContaining('11 words') }])
    expect(check.warnings).toEqual([{ line: 4, message: expect.stringContaining('5 words') }])
  })

  test('no headline, no kind, a long detail, none at all, or more than five are refused', () => {
    expect(checkReleaseNote('Kind: fix\n\n- A conversation that was already open can now use a module that was installed or updated.\n').failures[0]!.message).toContain('No headline')
    expect(checkReleaseNote('- **Space runs chart.**\n').failures[0]!.message).toContain('No kind')
    expect(checkReleaseNote(`Kind: fix\n\n- **Held port.** ${'x'.repeat(241)}\n`).failures[0]!.message).toContain('241 characters')
    expect(checkReleaseNote('Kind: fix\n\nNothing here.\n').failures[0]!.message).toContain('No changes')
    const six = `Kind: fix\n\n${Array.from({ length: 6 }, (_, i) => `- **Fix ${i}.**`).join('\n')}\n`
    expect(checkReleaseNote(six).failures).toEqual([{ line: 8, message: expect.stringContaining('6 changes') }])
    expect(checkReleaseNote(six, { most: Infinity }).failures).toEqual([])
  })

  test('a pull request’s one line', () => {
    expect(checkNoteLine('**Space runs chart.** Each space’s runs over time.', 'feature')).toEqual([])
    expect(checkNoteLine('- **Space runs chart.**', 'feature')).toEqual([])
    expect(checkNoteLine('Each space now has a chart of its runs.', 'feature')[0]).toContain('No headline')
  })
})

describe('kehikot-check-release-notes', () => {
  const run = (...args: string[]) => Bun.spawnSync([process.execPath, join(import.meta.dir, '../bin/check-release-notes.ts'), ...args], { stdout: 'pipe' })

  test('points at the line it refuses, and passes good notes', () => {
    const dir = mkdtempSync(join(tmpdir(), 'release-notes-'))
    writeFileSync(join(dir, 'good.md'), NOTES)
    writeFileSync(join(dir, 'long.md'), 'Kind: feature\n\n- **Each space now has a chart of its runs over time.**\n')
    expect(run(join(dir, 'good.md')).exitCode).toBe(0)
    const bad = run(join(dir, 'long.md'))
    expect(bad.exitCode).toBe(1)
    expect(bad.stdout.toString()).toContain(`::error file=${join(dir, 'long.md')},line=3::`)
    expect(run('--kind', 'feature', '--line', '**Space runs chart.**').exitCode).toBe(0)
    expect(run('--kind', 'feature', '--line', 'no headline here').exitCode).toBe(1)
    expect(run('--kind', 'fix', '--line', '**Modules in open chats.** A conversation can now use a new module.').stdout.toString()).toContain('::warning title=Release note::Filed as a fix')
    expect(run('--next', '0.7.100', '--kind', 'feature').stdout.toString().trim()).toBe('0.8.0')
    expect(run('--next', '1.64.0', '--kind', 'fix', '--to', '1.64.1').exitCode).toBe(0)
    const wrong = run('--next', '0.7.100', '--kind', 'feature', '--to', '0.7.101')
    expect(wrong.exitCode).toBe(1)
    expect(wrong.stdout.toString()).toContain('the version is 0.8.0, not 0.7.101')
  })
})

describe('the version follows the kind (semver)', () => {
  test('while 0.x a breaking change or a feature moves the minor, a fix the patch', () => {
    expect(bumpFor([0, 7, 100], 'feature')).toEqual([0, 8, 0])
    expect(bumpFor([0, 7, 100], 'breaking')).toEqual([0, 8, 0])
    expect(bumpFor([0, 7, 100], 'fix')).toEqual([0, 7, 101])
  })

  test('from 1.0: breaking → major, feature → minor, fix → patch', () => {
    expect(bumpFor([1, 64, 2], 'breaking')).toEqual([2, 0, 0])
    expect(bumpFor([1, 64, 2], 'feature')).toEqual([1, 65, 0])
    expect(bumpFor([1, 64, 2], 'fix')).toEqual([1, 64, 3])
  })

  test('a release of several kinds bumps for the largest; a bump is checked against the rule', () => {
    expect(largestKind(['fix', 'feature', 'fix'])).toBe('feature')
    expect(largestKind([])).toBeNull()
    expect(checkVersion('v1.64.0', '1.64.1', 'fix')).toBeNull()
    expect(checkVersion('1.64.0', '1.64.1', 'feature')).toContain('the version is 1.65.0, not 1.64.1')
    expect(checkVersion('1.64', '1.64.1', 'fix')).toContain('is not a version')
    expect(versionText(parseVersion('v2.3.4')!)).toBe('2.3.4')
  })

  test('a fix that says something new is worth a second look', () => {
    expect(kindHint({ kind: 'fix', headline: 'Modules in open chats.', detail: 'An open conversation can now use them.' })).toContain('Kind: feature')
    expect(kindHint({ kind: 'fix', headline: 'Held port on restart.', detail: 'Freed when Kehikot restarts.' })).toBeNull()
    expect(kindHint({ kind: 'feature', headline: 'New chart.', detail: '' })).toBeNull()
    expect(checkReleaseNote('Kind: fix\n\n- **Adds a chart.**').warnings.map((one) => one.line)).toEqual([3])
  })
})
