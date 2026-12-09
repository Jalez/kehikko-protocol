import { afterEach, describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import {
  GET_STARTED_WORDS,
  agentSessionsSchema,
  contextAgentSchema,
  contextSchema,
  manifestSchema,
  moduleSkillSchema,
  skillCommand,
  skillPrefixOf,
  startingSkills,
} from '../src/index.js'
import { GET_STARTED_CSS, GET_STARTED_STYLE_ID, GetStarted, askSaid } from '../src/client/ui/index.js'

/**
 * 2.149.0: no blank module. A skill marked `starts` fills a module's blank; `startingSkills` lists them;
 * `context.agent` says the kehikko's agent and how it spells a skill; `GetStarted` draws the empty state.
 */

const skill = (name: string, extra: Record<string, unknown> = {}) => ({ name, summary: `Does ${name}.`, version: '1', ...extra })

describe('starts on a declared skill', () => {
  test('true is kept; absent stays absent; any other value is dropped, never the skill', () => {
    expect(moduleSkillSchema.parse(skill('quiz', { starts: true })).starts).toBe(true)
    expect('starts' in moduleSkillSchema.parse(skill('quiz'))).toBe(false)
    expect(moduleSkillSchema.parse(skill('quiz', { starts: 'yes' })).starts).toBeUndefined()
    expect(moduleSkillSchema.parse(skill('quiz', { starts: false })).starts).toBeUndefined()
  })

  test('startingSkills keeps the manifest order and only the marked ones', () => {
    const manifest = { declares: { skills: [skill('a', { starts: true }), skill('b'), skill('c', { starts: true })] } }
    expect(startingSkills(manifest).map((one) => one.name)).toEqual(['a', 'c'])
    expect(startingSkills({ declares: {} })).toEqual([])
    expect(startingSkills(null)).toEqual([])
  })
})

describe('how an agent spells a skill', () => {
  test('an agent module declares it beside its sessions; a stranger word reads as none', () => {
    expect(agentSessionsSchema.parse({ loadsSkills: true, skillPrefix: '$' }).skillPrefix).toBe('$')
    expect(agentSessionsSchema.parse({ loadsSkills: true, skillPrefix: '!' }).skillPrefix).toBeUndefined()
    expect(skillPrefixOf({ declares: { agentSessions: { skillPrefix: '/' } } })).toBe('/')
    expect(skillPrefixOf({ declares: { agentSessions: { skillPrefix: '@' } } })).toBeNull()
    expect(skillPrefixOf({ declares: { agentSessions: { loadsSkills: true } } })).toBeNull()
    expect(skillPrefixOf(null)).toBeNull()
  })

  test('a manifest that says it parses whole', () => {
    const parsed = agentSessionsSchema.safeParse({ loadsSkills: true, installsSkills: true, skillPrefix: '$' })
    expect(parsed.success).toBe(true)
  })

  test('context.agent: absent from an older host, null for none, a bad one reads as absent', () => {
    expect(contextSchema.parse({}).agent).toBeUndefined()
    expect(contextSchema.parse({ agent: null }).agent).toBeNull()
    expect(contextSchema.parse({ agent: { name: 'Pal', skillPrefix: '$' } }).agent).toEqual({ name: 'Pal', skillPrefix: '$' })
    expect(contextSchema.parse({ agent: { name: 'Pal', skillPrefix: '%' } }).agent).toEqual({ name: 'Pal' })
    expect(contextSchema.parse({ agent: { name: '' } }).agent).toBeUndefined()
    expect(contextAgentSchema.safeParse({ name: 'x'.repeat(41) }).success).toBe(false)
  })

  test('skillCommand and the how sentence, with and without the spelling', () => {
    expect(skillCommand('quiz', { skillPrefix: '$' })).toBe('$quiz')
    expect(skillCommand('quiz', null)).toBe('/quiz')
    expect(GET_STARTED_WORDS.how({ name: 'Pal', skillPrefix: '$' }, 'quiz')).toBe('Type $quiz in Pal.')
    expect(GET_STARTED_WORDS.how({ name: 'Pal' }, 'quiz')).toBe('Type /quiz (or $quiz) in Pal.')
    expect(GET_STARTED_WORDS.how(null, 'quiz')).toBe('Type /quiz (or $quiz) in your agent.')
  })
})

describe('askSaid', () => {
  test('each outcome of services.call in a sentence', () => {
    expect(askSaid({ outcome: 'asked', why: '', answer: null })).toBe(GET_STARTED_WORDS.asked)
    expect(askSaid({ outcome: 'answered', why: '', answer: { outcome: 'started', pending: false, why: '' } })).toBe(GET_STARTED_WORDS.started)
    expect(askSaid({ outcome: 'answered', why: '', answer: { outcome: 'declined', why: 'Busy.' } })).toBe('Busy.')
    expect(askSaid({ outcome: 'unavailable', why: 'No agent here takes a task.', answer: null })).toBe('No agent here takes a task.')
    expect(askSaid('nonsense')).toBe('It was not started.')
  })
})

let root: Root | null = null
let host: HTMLElement | null = null
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
})

function mount(element: ReturnType<typeof createElement>): HTMLElement {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(element))
  return host
}

const flush = () => act(async () => {
  await new Promise((done) => setTimeout(done, 0))
})

const MANIFEST = { declares: { skills: [skill('quiz-from-chapter', { starts: true }), skill('other')], uses: ['services:call'] } }

describe('GetStarted', () => {
  test('one sentence, a row per starts skill with its command and Copy, and how to run one', () => {
    const node = mount(createElement(GetStarted, { manifest: { declares: { skills: MANIFEST.declares.skills } }, agent: { name: 'Pal', skillPrefix: '$' } }))
    const rows = [...node.querySelectorAll('li')]
    expect(rows.map((row) => row.getAttribute('data-skill'))).toEqual(['quiz-from-chapter'])
    expect(node.querySelector('[data-slot=empty-title]')?.textContent).toBe(GET_STARTED_WORDS.lede)
    expect(rows[0]!.querySelector('[data-command]')?.textContent).toBe('$quiz-from-chapter')
    expect(rows[0]!.querySelector('[role=group]')?.getAttribute('aria-label')).toBe('Does quiz-from-chapter. Command: $quiz-from-chapter')
    expect([...rows[0]!.querySelectorAll('button')].map((b) => b.textContent)).toEqual(['Copy'])
    expect(node.querySelector('[data-how]')?.textContent).toBe('Type $quiz-from-chapter in Pal.')
    expect(node.querySelector('section')?.getAttribute('aria-labelledby')).toBe(node.querySelector('[data-slot=empty-title]')?.id ?? 'none')
  })

  test('the module’s own sentence; without the agent, both spellings', () => {
    const node = mount(createElement(GetStarted, { manifest: MANIFEST }, 'No questions yet.'))
    expect(node.querySelector('[data-slot=empty-title]')?.textContent).toBe('No questions yet.')
    expect(node.querySelector('[data-command]')?.textContent).toBe('/quiz-from-chapter')
    expect(node.querySelector('[data-how]')?.textContent).toBe('Type /quiz-from-chapter (or $quiz-from-chapter) in your agent.')
  })

  test('Copy puts the command on the clipboard and says so; a refusal says to select it', async () => {
    const copied: string[] = []
    const node = mount(createElement(GetStarted, { manifest: MANIFEST, copy: async (text: string) => void copied.push(text) }))
    act(() => node.querySelector('button')!.click())
    await flush()
    expect(copied).toEqual(['/quiz-from-chapter'])
    expect(node.querySelector('[data-said]')?.textContent).toBe(GET_STARTED_WORDS.copied)

    act(() => root?.unmount())
    const refused = mount(createElement(GetStarted, { manifest: MANIFEST, copy: () => Promise.reject(new Error('no')) }))
    act(() => refused.querySelector('button')!.click())
    await flush()
    expect(refused.querySelector('[data-said]')?.textContent).toBe(GET_STARTED_WORDS.notCopied)
  })

  test('Ask the agent: only with services:call and a way to ask; it asks agent.tasks.start with the command', async () => {
    const asked: unknown[] = []
    const request = async (method: string, params: Record<string, unknown>) => {
      asked.push({ method, params })
      return { outcome: 'asked', why: '', answer: null }
    }
    const node = mount(createElement(GetStarted, { manifest: MANIFEST, agent: { name: 'Pal', skillPrefix: '$' }, request }))
    const ask = node.querySelector('[data-ask]') as HTMLButtonElement
    expect(ask.textContent).toBe(GET_STARTED_WORDS.ask)
    act(() => ask.click())
    await flush()
    expect(asked).toEqual([
      { method: 'services.call', params: { service: 'agent.tasks', op: 'start', body: { brief: '$quiz-from-chapter', title: 'Run the quiz-from-chapter skill' } } },
    ])
    expect(node.querySelector('[data-said]')?.textContent).toBe(GET_STARTED_WORDS.asked)

    act(() => root?.unmount())
    const undeclared = mount(createElement(GetStarted, { manifest: { declares: { skills: MANIFEST.declares.skills } }, request }))
    expect(undeclared.querySelector('[data-ask]')).toBeNull()
    act(() => root?.unmount())
    const noWay = mount(createElement(GetStarted, { manifest: MANIFEST }))
    expect(noWay.querySelector('[data-ask]')).toBeNull()
  })

  test('while the host is asked, Ask keeps its focus (aria-disabled, never disabled) and a second press asks nothing', async () => {
    let calls = 0
    let answer: (value: unknown) => void = () => {}
    const request = () => {
      calls += 1
      return new Promise((done) => (answer = done))
    }
    const node = mount(createElement(GetStarted, { manifest: MANIFEST, request }))
    const ask = node.querySelector('[data-ask]') as HTMLButtonElement
    ask.focus()
    act(() => ask.click())
    expect(ask.getAttribute('aria-disabled')).toBe('true')
    expect(ask.disabled).toBe(false)
    expect(document.activeElement).toBe(ask)
    act(() => ask.click())
    expect(calls).toBe(1)
    answer({ outcome: 'asked', why: '', answer: null })
    await flush()
    expect(ask.hasAttribute('aria-disabled')).toBe(false)
  })

  test('a refused ask says the host’s sentence', async () => {
    const node = mount(createElement(GetStarted, { manifest: MANIFEST, request: () => Promise.reject(new Error('Nobody framing this page.')) }))
    act(() => (node.querySelector('[data-ask]') as HTMLButtonElement).click())
    await flush()
    expect(node.querySelector('[data-said]')?.textContent).toBe('Nobody framing this page.')
  })

  test('no starts skill: the sentence alone', () => {
    const node = mount(createElement(GetStarted, { manifest: { declares: { skills: [skill('other')] } } }))
    expect(node.querySelector('ul')).toBeNull()
    expect(node.querySelector('[data-how]')).toBeNull()
    expect(node.textContent).toBe(GET_STARTED_WORDS.lede)
  })

  test('2.154.0: drawn with shadcn’s Empty, an outline Item per skill, Kbd for the command and outline sm Buttons', () => {
    const node = mount(createElement(GetStarted, { manifest: MANIFEST, request: async () => null }))
    expect(node.querySelector('section > [data-slot=empty]')).not.toBeNull()
    const row = node.querySelector('[data-row]')!
    expect(row.getAttribute('data-slot')).toBe('item')
    expect(row.getAttribute('data-variant')).toBe('outline')
    const command = row.querySelector('[data-command]')!
    expect(command.tagName).toBe('KBD')
    expect(command.getAttribute('data-slot')).toBe('kbd')
    const [copy, ask] = [...row.querySelectorAll('button')]
    expect(copy!.getAttribute('data-slot')).toBe('button')
    expect(copy!.className).toContain('bg-background') // outline
    expect(copy!.className).toContain('h-8') // sm
    expect(ask!.getAttribute('data-ask')).toBe('')
    expect(ask!.className).toContain('bg-primary')
    /* No stylesheet of its own any more: the module's Tailwind draws it. */
    expect(document.getElementById(GET_STARTED_STYLE_ID)).toBeNull()
    expect(GET_STARTED_CSS).toBe('')
  })

  test('fits narrow containers through container queries on its own container, never the viewport', () => {
    const node = mount(createElement(GetStarted, { manifest: MANIFEST }))
    expect(node.querySelector('section')!.className).toContain('@container/get-started')
    /* Under 420 px a row's words take the whole line and its actions go under them. */
    expect(node.querySelector('[data-slot=item-content]')!.className).toContain('@max-[419px]/get-started:basis-full')
    /* Under 240 px each button takes the row's width, and the icon and the panel's border go. */
    expect(node.querySelector('[data-slot=empty]')!.className).toContain('@max-[239px]/get-started:border-0')
    expect(node.querySelector('[data-slot=item-actions]')!.className).toContain('@max-[239px]/get-started:[&>button]:flex-1')
    expect(node.querySelector('[data-slot=empty-icon]')!.className).toContain('@max-[239px]/get-started:hidden')
    /* A command and a summary wrap anywhere, so a long one never widens the panel. */
    expect(node.querySelector('[data-command]')!.className).toContain('[overflow-wrap:anywhere]')
    expect(node.querySelector('[data-slot=item-description]')!.className).toContain('[overflow-wrap:anywhere]')
    /* The command stays selectable, which is what "Could not copy" tells the person to do. */
    expect(node.querySelector('[data-command]')!.className).toContain('select-all')
    expect(node.querySelector('[data-command]')!.className).not.toContain('select-none')
    /* `Empty`'s viewport padding is undone: the panel answers its container. */
    expect(node.querySelector('[data-slot=empty]')!.className).not.toContain('md:p-12')
  })

  test('the how-to sentence draws each command as a Kbd, with the words unchanged', () => {
    const node = mount(createElement(GetStarted, { manifest: MANIFEST, agent: { name: 'Pal' } }))
    const how = node.querySelector('[data-how]')!
    expect(how.textContent).toBe('Type /quiz-from-chapter (or $quiz-from-chapter) in Pal.')
    expect([...how.querySelectorAll('kbd')].map((key) => key.textContent)).toEqual(['/quiz-from-chapter', '$quiz-from-chapter'])
  })

  test('the live region is always in the tree, out of the layout while it is empty', () => {
    const node = mount(createElement(GetStarted, { manifest: MANIFEST }))
    const said = node.querySelector('[data-said]')!
    expect(said.getAttribute('role')).toBe('status')
    expect(said.getAttribute('aria-live')).toBe('polite')
    expect(said.className).toContain('empty:sr-only')
  })

  test('every class is written out whole, so a module’s Tailwind finds it in dist', () => {
    const source = readFileSync(new URL('../src/client/ui/get-started.tsx', import.meta.url), 'utf8')
    expect(source).not.toMatch(/className=\{`/)
    const built = readFileSync(new URL('../dist/client/ui/get-started.js', import.meta.url), 'utf8')
    for (const name of ['@container/get-started', '@max-[419px]/get-started:basis-full', '@max-[239px]/get-started:[&>button]:flex-1']) {
      expect(built).toContain(name)
    }
  })

  test('a manifest that marks a skill starts still parses whole', () => {
    const parsed = manifestSchema.safeParse({
      kind: 'kehikot.module', protocol: 2, id: 'kehikot.example', name: 'Example', version: '1.0.0', entry: '/app',
      modes: [{ id: 'one', label: 'One', scope: 'epic' }], reacts: ['parts'],
      declares: { skills: [skill('example', { starts: true })] },
    })
    if (!parsed.success) console.error(parsed.error.issues)
    expect(parsed.success).toBe(true)
    expect(parsed.success && parsed.data.declares?.skills?.[0]?.starts).toBe(true)
  })
})
