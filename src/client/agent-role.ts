import type { ModuleContext } from '../context.js'

/** One module page per iframe. Keep the latest accepted role even while the tile is unmounted. */
type Role = ModuleContext['agentRole']
let owner: symbol | undefined
let current: Role = null
const listeners = new Set<() => void>()

export function pageRole() {
  return current
}

export function observeRole(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function setPageRole(connection: symbol, role: Role) {
  owner = connection
  const next = role ?? null
  if (current === next) return
  current = next
  for (const listener of listeners) listener()
}

export function forgetPageRole(connection: symbol) {
  if (owner !== connection) return
  setPageRole(connection, null)
  owner = undefined
}
