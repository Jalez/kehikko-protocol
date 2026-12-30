import { expect } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { connect } from '../../src/client/connect.ts'
import { AgentTile } from '../../src/client/tile.ts'
import { defineSteps } from '../../src/testing/gherkin.ts'
import type { World } from '../world.ts'

const labels = { primary: 'Primary', secondary: 'Secondary', tertiary: 'Tertiary' }

function checkTile(role: keyof typeof labels | null) {
  for (const [width, height] of [[40, 40], [40, 96], [72, 96], [108, 84], [108, 180]] as const) {
    const html = renderToStaticMarkup(createElement(AgentTile, {
      name: 'Agent', size: { width, height }, unread: 2, onExpand: () => true,
    }))
    expect(html.includes('data-tiny="true"')).toBe(role !== null && width === 40 && height === 40)
    if (role === null) {
      expect(html).not.toContain('kt-crown')
      expect(html).not.toContain('agent of this kehikko')
    } else {
      const icon = html.split('class="kehikot-tile-icon"')[1]!.split('</span>')[0]!
      expect(icon).toContain(`data-agent-role="${role}"`)
      expect(html.match(/kt-crown/g)).toHaveLength(1)
      expect(html).toContain(`${labels[role]} agent of this kehikko`)
    }
  }
}

export const agentRoleSteps = defineSteps<World>((define) => {
  define('a compact agent tile greeted as primary', (world) => {
    let receive: (event: MessageEvent) => void
    const host = { postMessage() {} }
    const connection = connect('example.agent', {}, {
      source: {
        addEventListener(_, fn) { receive = fn },
        removeEventListener() {},
      },
    }).listen()
    world.restore.push(() => connection.stop())
    const send = (data: object) => receive({ source: host, data: { protocol: 2, ...data } } as MessageEvent)
    world.changeRole = (agentRole) => send({ type: 'kehikot.context', ...(agentRole === undefined ? {} : { agentRole }) })
    send({ type: 'kehikot.hello', session: 'tile', context: {} })
    checkTile(null)
    send({ type: 'kehikot.hello', session: 'tile', context: { agentRole: 'primary' } })
    checkTile('primary')
  })
  define('the host changes the role to secondary and then tertiary', (world) => {
    world.changeRole!('secondary')
    checkTile('secondary')
    world.changeRole!('tertiary')
    checkTile('tertiary')
  })
  define('the crown clears on null, unknown and older contexts', (world) => {
    for (const empty of [null, 'future', undefined]) {
      world.changeRole!('tertiary')
      checkTile('tertiary')
      world.changeRole!(empty)
      checkTile(null)
    }
  })
})
