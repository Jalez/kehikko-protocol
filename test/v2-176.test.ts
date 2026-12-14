import { afterEach, describe, expect, test } from 'bun:test'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { MESSAGE, PROTOCOL, type HeaderItemInput } from '../src/index.js'
import { hostStore, type MessageSource } from '../src/client/index.js'
import { HeaderFallback, headerFallbackShows, type HeaderFallbackHost } from '../src/client/header-fallback.js'

/**
 * 2.176.0: the header fallback, once, in the package. The rule for when a page draws its own
 * control (`headerFallbackShows`), the store noting a host's header press (`headerPressed`), and
 * the control itself: one "⋯", the items behind it in the host's menus' order, a press reaching the
 * page's handler, a confirmed run armed by the first press, and every string drawn as text.
 */

const ID = 'kehikot.example'

describe('headerFallbackShows: one rule', () => {
  const at = (where: HeaderFallbackHost['where'], drawsHeader: boolean | null, headerPressed?: boolean) => headerFallbackShows({ where, drawsHeader, headerPressed })
  test('a page nobody frames draws it', () => {
    expect(at('unhosted', null)).toBe(true)
  })
  test('while the page waits for a greeting: drawn, unless what is drawn takes a row', () => {
    expect(at('listening', null)).toBe(true)
    expect(headerFallbackShows({ where: 'listening' }, { whileListening: false })).toBe(false)
    expect(headerFallbackShows({ where: 'unhosted' }, { whileListening: false })).toBe(true)
  })
  test('a host that says decides alone, pressed or not', () => {
    expect(at('hosted', true)).toBe(false)
    expect(at('hosted', false)).toBe(true)
    expect(at('hosted', false, true)).toBe(true)
  })
  test('a host that says nothing: drawn until its first header press', () => {
    expect(at('hosted', null)).toBe(true)
    expect(at('hosted', null, false)).toBe(true)
    expect(at('hosted', null, true)).toBe(false)
  })
})

function fakeWindow() {
  const listeners = new Set<(ev: MessageEvent) => void>()
  const source: MessageSource = {
    parent: {} as Window,
    addEventListener: (_type, fn) => void listeners.add(fn),
    removeEventListener: (_type, fn) => void listeners.delete(fn),
  }
  const deliver = (ev: { data: unknown; origin?: string; source?: unknown }) => {
    for (const fn of [...listeners]) fn(ev as unknown as MessageEvent)
  }
  return { source, deliver }
}
const speaker = () => ({ postMessage: () => {} })
const hello = (from: unknown) => ({
  data: { type: MESSAGE.HELLO, protocol: PROTOCOL, session: 's1', context: { epic: null, project: null, theme: 'light' } },
  origin: 'null',
  source: from,
})
const press = (from: unknown, id: string, item: string, extra: Record<string, unknown> = {}) => ({
  data: { type: MESSAGE.PRESS, protocol: PROTOCOL, id, item, ...extra },
  origin: 'null',
  source: from,
})

describe('hostStore: headerPressed', () => {
  test('false until a host presses a header item; then true, and the page still gets the press', () => {
    const { source, deliver } = fakeWindow()
    const host = speaker()
    const heard: unknown[] = []
    const store = hostStore(ID, { onPress: (pressed) => void heard.push(pressed) }, { source, grace: 0, applyTheme: false, reloadWhenStale: false }).start()
    store.header([{ kind: 'run', id: 'go', label: 'Go' }])
    deliver(hello(host))
    expect(store.get().headerPressed).toBe(false)
    expect(headerFallbackShows(store.get())).toBe(true)
    deliver(press(host, 'p1', 'go'))
    expect(heard).toEqual([{ item: 'go' }])
    expect(store.get().headerPressed).toBe(true)
    expect(headerFallbackShows(store.get())).toBe(false)
    store.stop()
  })
  test('a footer press says nothing about the header', () => {
    const { source, deliver } = fakeWindow()
    const host = speaker()
    const store = hostStore(ID, { onPress: () => {} }, { source, grace: 0, applyTheme: false, reloadWhenStale: false }).start()
    store.footer([{ kind: 'run', id: 'next', label: 'Next' }])
    deliver(hello(host))
    deliver(press(host, 'p1', 'next', { place: 'footer' }))
    expect(store.get().headerPressed).toBe(false)
    store.stop()
  })
})

const items: HeaderItemInput[] = [
  { kind: 'run', id: 'commit', label: 'Commit', confirm: true },
  { kind: 'toggle', id: 'auto', label: 'Auto', checked: false },
  { kind: 'go', id: 'to', label: 'Sections', options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B', group: 'Later' }] },
  { kind: 'switch', id: 'pane', label: 'Pane', value: 'pdf', options: [{ id: 'source', label: 'Source' }, { id: 'pdf', label: 'PDF' }] },
  { kind: 'run', id: 'compile', label: '<b>Compile</b>', result: '<i>1 s</i>' },
]

let mounted: { root: Root; container: HTMLElement } | null = null
afterEach(async () => {
  const live = mounted
  mounted = null
  if (live) {
    await act(async () => live.root.unmount())
    live.container.remove()
  }
})
async function draw(host: HeaderFallbackHost, onPress = (_: unknown) => {}, list = items, width = 380): Promise<HTMLElement> {
  const container = document.createElement('div')
  container.style.width = `${width}px`
  document.body.append(container)
  const root = createRoot(container)
  mounted = { root, container }
  await act(async () => root.render(createElement(HeaderFallback, { host, items: list, onPress })))
  return container
}
const click = async (element: Element | null | undefined) => {
  expect(element).toBeTruthy()
  await act(async () => (element as HTMLElement).click())
}
const unhosted: HeaderFallbackHost = { where: 'unhosted', drawsHeader: null }

describe('HeaderFallback', () => {
  test('draws nothing where the rule says no, or with no items', async () => {
    expect((await draw({ where: 'hosted', drawsHeader: true })).innerHTML).toBe('')
    expect((await draw(unhosted, () => {}, [])).innerHTML).toBe('')
  })

  for (const width of [380, 280, 200]) {
    test(`one control of its own size, whatever the width (${width})`, async () => {
      const page = await draw(unhosted, () => {}, items, width)
      const buttons = page.querySelectorAll('button')
      expect(buttons.length).toBe(1)
      expect(buttons[0]!.className).toContain('h-4 w-5')
      expect(page.querySelector('[role="menu"]')).toBeNull()
    })
  }

  test('opens on View, Go, Run in the host’s order, with groups as headings', async () => {
    const page = await draw(unhosted)
    await click(page.querySelector('button'))
    const groups = [...page.querySelectorAll('[role="group"]')].map((g) => g.getAttribute('aria-label'))
    expect(groups).toEqual(['View', 'Go', 'Run'])
    expect(page.querySelector('[data-group="Later"]')?.textContent).toBe('Later')
    expect(page.querySelector('[data-option="pdf"]')?.getAttribute('aria-checked')).toBe('true')
  })

  test('a module’s strings are text, never markup', async () => {
    const page = await draw(unhosted)
    await click(page.querySelector('button'))
    expect(page.querySelector('b')).toBeNull()
    expect(page.querySelector('i')).toBeNull()
    expect(page.querySelector('[data-item="compile"]')?.textContent).toContain('<b>Compile</b>')
  })

  test('a press reaches the handler; a toggle stays open, a go closes', async () => {
    const heard: unknown[] = []
    const page = await draw(unhosted, (p) => void heard.push(p))
    await click(page.querySelector('button'))
    await click(page.querySelector('[data-item="auto"]'))
    expect(heard).toEqual([{ item: 'auto', value: true }])
    expect(page.querySelector('[role="menu"]')).not.toBeNull()
    await click(page.querySelector('[data-option="b"]'))
    expect(heard.at(-1)).toEqual({ item: 'to', value: 'b' })
    expect(page.querySelector('[role="menu"]')).toBeNull()
  })

  test('a confirmed run is armed by the first press and run by the second', async () => {
    const heard: unknown[] = []
    const page = await draw(unhosted, (p) => void heard.push(p))
    await click(page.querySelector('button'))
    await click(page.querySelector('[data-item="commit"]'))
    expect(heard).toEqual([])
    expect(page.querySelector('[data-item="commit"]')?.textContent).toBe('Press again to confirm')
    await click(page.querySelector('[data-item="commit"]'))
    expect(heard).toEqual([{ item: 'commit' }])
  })

  test('more options than four are a select', async () => {
    const many: HeaderItemInput[] = [{ kind: 'go', id: 'to', label: 'To', options: ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, label: id.toUpperCase(), ...(id > 'c' ? { group: 'Late' } : {}) })) }]
    const heard: unknown[] = []
    const page = await draw(unhosted, (p) => void heard.push(p), many)
    await click(page.querySelector('button'))
    const select = page.querySelector('select') as HTMLSelectElement
    expect(select).not.toBeNull()
    expect(select.querySelector('optgroup')?.getAttribute('label')).toBe('Late')
    await act(async () => {
      select.value = 'd'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(heard).toEqual([{ item: 'to', value: 'd' }])
  })
})
