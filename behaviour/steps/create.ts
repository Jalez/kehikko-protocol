/**
 * A new module starts from the template (`create.feature`): `kehikot-create` against this package packed as a
 * consumer installs it (the package and no dependencies of its own), so the module's React is its own.
 */
import { spawnSync } from 'node:child_process'
import { appendFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'

import { checkModuleServing } from '../../src/check/serving.ts'
import { create } from '../../src/create/index.ts'
import { defineSteps } from '../../src/testing/gherkin.ts'
import type { World } from '../world.ts'

const ROOT = join(import.meta.dir, '..', '..')

function filesUnder(dir: string, from = dir): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (name === 'node_modules' || name === '.git') return []
    const path = join(dir, name)
    return statSync(path).isDirectory() ? filesUnder(path, from) : [relative(from, path)]
  })
}

const made = (world: World) => {
  if (!world.made) throw new Error('no module was made')
  return world.made
}

/** The official modules the check judges coupling against: a fixed list, so no scenario reads the network. */
const OFFICIAL = join(import.meta.dir, '..', 'fixtures', 'modules.json')
const CHECK_MODULE = join(import.meta.dir, '..', '..', 'bin', 'check-module.ts')

/**
 * `kehikot-check-module` run on the made module as CI runs it, in a process of its own (a module's manifest files
 * are imported, and imported once per process): what it failed (`!`) and warned of (`~`).
 */
function checkModule(dir: string): { failed: boolean; failures: string[]; warnings: string[]; said: string } {
  const done = spawnSync('bun', [CHECK_MODULE, '--official', OFFICIAL, dir], { encoding: 'utf8' })
  const said = `${done.stdout}${done.stderr}`
  const lines = (mark: string) => said.split('\n').filter((line) => line.trimStart().startsWith(mark)).map((line) => line.trim().slice(2))
  return { failed: done.status !== 0, failures: lines('! '), warnings: lines('~ '), said }
}

function dependency(dir: string): string {
  const pkg = join(dir, 'node_modules/widget')
  mkdirSync(pkg)
  writeFileSync(join(pkg, 'package.json'), '{}')
  appendFileSync(join(dir, 'src/main.tsx'), "\nimport 'widget'\n")
  return pkg
}

const templateSteps = defineSteps<World>((define) => {
  define('this package, packed as a consumer installs it', (world) => {
    const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'kehikot-create-')))
    world.scratch.push(scratch)
    /* A scratch registry, so the new module's name and port are judged against nothing on this machine. */
    const before = process.env.KEHIKOT_MODULES_DIR
    process.env.KEHIKOT_MODULES_DIR = join(scratch, 'registry')
    world.restore.push(() => (before === undefined ? delete process.env.KEHIKOT_MODULES_DIR : (process.env.KEHIKOT_MODULES_DIR = before)))
    const packed = spawnSync('bun', ['pm', 'pack', '--destination', scratch, '--quiet'], { cwd: ROOT, encoding: 'utf8' })
    const tarball = packed.stdout.trim().split('\n').pop() ?? ''
    if (!tarball.endsWith('.tgz')) throw new Error(`bun pm pack made no tarball: ${packed.stderr}`)
    world.made = { dir: scratch, files: [tarball.startsWith('/') ? tarball : join(scratch, tarball)] }
  })
  define('kehikot-create makes the module {string}', (world, name) => {
    const { dir, files } = made(world)
    /* `create` installs the module and runs its typecheck; either failing throws with its output. */
    const module = create({ name: String(name), dir: join(dir, `kehikko-${name}`), protocolSource: `file:${files[0]}` })
    world.made = { dir: module.dir, files: module.files }
  })
  define('no placeholder is left in its files or their names', (world) => {
    const { dir } = made(world)
    const left = filesUnder(dir).filter((file) => file.includes('__MODULE_') || readFileSync(join(dir, file), 'utf8').includes('__MODULE_'))
    if (left.length) throw new Error(`placeholders left in ${left.join(', ')}`)
  })
  define('it typechecks', (world) => {
    const done = spawnSync('bun', ['run', 'typecheck'], { cwd: made(world).dir, encoding: 'utf8' })
    if (done.status !== 0) throw new Error(`its typecheck failed:\n${`${done.stdout}${done.stderr}`.slice(-3000)}`)
  })
  define('its manifest declares help that does not parse', (world) => {
    const file = join(made(world).dir, 'manifest.ts')
    const text = readFileSync(file, 'utf8')
    if (!text.includes('  kind: MANIFEST_KIND,')) throw new Error('the made manifest.ts has no `kind: MANIFEST_KIND,` line to add help after')
    writeFileSync(file, text.replace('  kind: MANIFEST_KIND,', "  kind: MANIFEST_KIND,\n  help: { summary: '' },"))
  })
  define('its code names kehikot.notes in a comment', (world) => {
    const file = join(made(world).dir, 'store.ts')
    writeFileSync(file, `// What kehikot.notes keeps is not read here.\n${readFileSync(file, 'utf8')}`)
  })
  define('its code names kehikot.notes outside a comment', (world) => {
    const file = join(made(world).dir, 'store.ts')
    writeFileSync(file, `${readFileSync(file, 'utf8')}\nexport const NEIGHBOUR = 'kehikot.notes'\n`)
  })
  define('kehikot-check-module warns of it, saying {string}', (world, said) => {
    const check = checkModule(made(world).dir)
    if (!check.warnings.some((one) => one.includes(String(said)))) throw new Error(`kehikot-check-module said:\n${check.said}`)
  })
  define('kehikot-check-module passes it', (world) => {
    const check = checkModule(made(world).dir)
    if (check.failed) throw new Error(`kehikot-check-module failed it:\n${check.said}`)
  })
  define('kehikot-check-module fails it, saying {string}', (world, said) => {
    const check = checkModule(made(world).dir)
    if (!check.failed || !check.failures.some((one) => one.includes(String(said)))) throw new Error(`kehikot-check-module said:\n${check.said}`)
  })
  define('it takes its port the shared way', (world) => {
    const check = checkModuleServing(made(world).dir)
    if (check.failures.length) throw new Error(`kehikot-check-serving: ${check.failures.join('; ')}`)
  })
})

const moduleCheckSteps = defineSteps<World>((define) => {
  define('its door lists a registry and the service names {string}', (world, tool) => {
    const { dir } = made(world)
    const manifest = join(dir, 'manifest.ts')
    writeFileSync(manifest, readFileSync(manifest, 'utf8').replace('kind: MANIFEST_KIND,',
      `kind: MANIFEST_KIND, services: { 'diagram.writer': { name: 'Writer', kinds: ['graph'], tool: '${tool}' } },`))
    const door = join(dir, 'doors.ts')
    writeFileSync(door, readFileSync(door, 'utf8').replace('function tools() {', `
      const TOOLS: Record<string, { schema: object }> = { write_diagram: { schema: { absent: {} } } }
      function tools() {
        return Object.keys(TOOLS).map((name) => ({ name, inputSchema: TOOLS[name]!.schema }))
      }
      function originalTools() {`))
  })
  define('its service instead names a nested key', (world) => {
    const file = join(made(world).dir, 'manifest.ts')
    writeFileSync(file, readFileSync(file, 'utf8').replace('write_diagram', 'absent'))
  })
  define('its page imports a package with a Node branch and a browser default', (world) => {
    const dir = dependency(made(world).dir)
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ imports: { '#platform': { node: './server.js', default: './browser.js' } } }))
    writeFileSync(join(dir, 'index.js'), "import '#platform'")
    writeFileSync(join(dir, 'server.js'), "import 'node:path'")
    writeFileSync(join(dir, 'browser.js'), 'export const platform = "web"')
  })
  define('the browser default imports a builtin', (world) => {
    writeFileSync(join(made(world).dir, 'node_modules/widget/browser.js'), "import 'node:os'")
  })
  define('its page includes a dependency with a Node factory', (world) => {
    const dir = dependency(made(world).dir)
    writeFileSync(join(dir, 'index.js'), `if (isNodeJS) {
      const require = process.getBuiltinModule("module").createRequire(import.meta.url)
      try { require("./backend.js") } catch {}
    }`)
    writeFileSync(join(dir, 'backend.js'), "import 'node:fs'")
  })
  define('the same dependency requires the same file outside the factory', (world) => {
    appendFileSync(join(made(world).dir, 'node_modules/widget/index.js'), '\nrequire("./backend.js")')
  })
})

export const createSteps = [...templateSteps, ...moduleCheckSteps]
