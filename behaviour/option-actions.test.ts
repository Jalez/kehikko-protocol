import { expect, test } from 'bun:test'
import { headerItemsSchema, headerOptionSchema, pressRefusal } from '../src/header.js'
import { hostMessageSchema, pressSchema } from '../src/messages.js'
import { MESSAGE, PROTOCOL } from '../src/constants.js'
import { pressPassResult } from '../src/press-pass.js'

const option = { id: 'b', label: 'Second', token: 'revision', edit: { text: '' }, remove: { confirm: 'Keep history.' } }
const header = headerItemsSchema.parse([{ kind: 'switch', id: 'view', label: 'View', value: 'a', options: [{ id: 'a', label: 'First' }, option] }])
const edit = { item: 'view', value: 'b', optionAction: 'edit' as const, token: 'revision', text: 'New' }
const wire = { ...edit, type: MESSAGE.OPTION_PRESS, id: 'p1', protocol: PROTOCOL, pass: 'x'.repeat(32) }

test('only an opted-in, current option accepts its action, independent of selection', () => {
  expect(pressRefusal(header, edit)).toBeNull()
  expect(pressRefusal(header, { ...edit, optionAction: 'delete', text: undefined })).toBeNull()
  expect(pressRefusal(header, { item: 'view', value: 'a' })).toBeNull()
  for (const change of [{ value: 'a' }, { token: 'old' }, { text: '' }, { text: ' ' }, { text: 'a'.repeat(201) }, { optionAction: 'delete' as const }]) {
    expect(pressRefusal(header, { ...edit, ...change })).toBeTruthy()
  }
  for (const token of [undefined, ' ', 't'.repeat(257)]) expect(headerOptionSchema.safeParse({ ...option, token }).success).toBe(false)
})
test('wire cannot degrade to selection and the voucher preserves the exact binding', () => {
  expect(hostMessageSchema.parse(wire)).toEqual(wire)
  expect(pressSchema.safeParse(wire).success).toBe(false)
  expect(hostMessageSchema.safeParse({ ...wire, pass: undefined }).success).toBe(false)
  const result = { person: true, module: 'example', ...edit }
  expect(pressPassResult.parse(result)).toEqual(result)
})

test('client rechecks before callback and answers asynchronous refusal exactly once', async () => {
  const { connect } = await import('../src/client/connect.js')
  const seen: unknown[] = []
  const replies: unknown[] = []
  const host = { postMessage(message: { type: string }) { if (message.type === MESSAGE.PRESSED) replies.push(message) } }
  let receive = (_event: MessageEvent) => {}
  const source = { addEventListener(_: string, handler: typeof receive) { receive = handler }, removeEventListener() {} }
  const send = (data: unknown) => receive({ data, origin: 'null', source: host } as unknown as MessageEvent)
  const client = connect('example', { onPress: async press => { seen.push(press); return 'Unavailable' } },
    { source, appearance: false, pointerTarget: false }).listen()
  try {
    send({ type: MESSAGE.HELLO, protocol: PROTOCOL, session: 's', context: { project: 'p', projectPath: null, epic: null, theme: 'light' } })
    client.header(header)
    send(wire)
    await Promise.resolve()
    expect(seen).toEqual([{ ...edit, pass: wire.pass }])
    expect(replies).toHaveLength(1)
    expect(replies[0]).toMatchObject({ id: wire.id, ok: false, why: 'Unavailable' })
    client.header([])
    send({ ...wire, id: 'p2' })
    expect(seen).toHaveLength(1)
    expect(replies[1]).toMatchObject({ id: 'p2', ok: false })
  } finally {
    client.stop()
  }
})
