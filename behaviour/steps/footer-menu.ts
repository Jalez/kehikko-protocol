/** A footer item can live in the footer's ⋯ at every width (`footer-menu.feature`, 2.206.0). */
import { footerItemsSchema, footerLayout, type FooterItemInput, type FooterLayout } from '../../src/index.ts'
import { defineSteps } from '../../src/testing/gherkin.ts'
import type { World } from '../world.ts'

const MARKED = ['tick-a', 'tick-b', 'copy']

const ITEMS: FooterItemInput[] = [
  { kind: 'text', id: 'count', text: '12 references' },
  { kind: 'toggle', id: 'tick-a', label: 'By space', checked: true, align: 'end', optional: true, menu: true },
  { kind: 'toggle', id: 'tick-b', label: 'Titles and links', checked: false, align: 'end', optional: true, menu: true },
  { kind: 'run', id: 'copy', label: 'Copy', align: 'end', optional: true, menu: true },
  { kind: 'run', id: 'clear', label: 'Clear selection', align: 'end' },
]

const rowOf = (laid: Pick<FooterLayout, 'start' | 'center' | 'end'>) => [...laid.start, ...laid.center, ...laid.end].map((one) => one.id)

function same(what: string, got: unknown, want: unknown): void {
  if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`)
}

export const footerMenuSteps = defineSteps<World>((define) => {
  define('a footer of a count, two ticks and a Copy marked for the menu, and a Clear that is not', (world) => {
    const read = footerItemsSchema.safeParse(ITEMS)
    if (!read.success) throw new Error(`the footer does not parse: ${read.error.message}`)
    world.footer = read.data
  })
  define('the footer is laid out at {int} pixels', (world, width) => {
    world.laid = footerLayout(world.footer!, Number(width))
  })
  define('⋯ holds the two ticks and then Copy, in that order', (world) => {
    same('what ⋯ holds of the marked', world.laid!.overflow.map((one) => one.id).filter((id) => MARKED.includes(id)), MARKED)
  })
  define('the row holds none of them', (world) => {
    for (const id of MARKED) if (rowOf(world.laid!).includes(id)) throw new Error(`${id} is in the row`)
  })
  define('the row holds Clear and the count', (world) => {
    for (const id of ['count', 'clear']) if (!rowOf(world.laid!).includes(id)) throw new Error(`${id} is not in the row`)
  })
  define('a text marked for the menu is read without the mark', () => {
    const read = footerItemsSchema.safeParse([{ kind: 'text', id: 'count', text: '12', menu: true }])
    if (!read.success) throw new Error('a text with the mark is refused')
    if ('menu' in read.data[0]!) throw new Error('a text kept the mark')
  })
  define('that host reads the footer and lays it out at {int} pixels', (world, width) => {
    const front = world.released!.front as unknown as {
      footerItemsSchema: { safeParse(data: unknown): { success: boolean; data?: Record<string, unknown>[] } }
      footerLayout(items: unknown[], width: number): Pick<FooterLayout, 'start' | 'center' | 'end'>
    }
    const read = front.footerItemsSchema.safeParse(ITEMS)
    if (!read.success || !read.data) throw new Error('the older host refuses the footer')
    world.old = { kept: read.data, row: rowOf(front.footerLayout(read.data, Number(width))) }
  })
  define('it takes the footer, without the mark', (world) => {
    for (const item of world.old!.kept) if ('menu' in item) throw new Error(`${String(item.id)} kept the mark`)
  })
  define('its row holds the two ticks and Copy, as it holds any item', (world) => {
    for (const id of MARKED) if (!world.old!.row.includes(id)) throw new Error(`${id} is not in the older host's row`)
  })
})
