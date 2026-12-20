/** What a scenario of the protocol's own holds while it plays (`behaviour/behaviour.test.ts`). */
import type { GherkinWorld } from '../src/testing/gherkin.ts'
import type { FooterItem, FooterLayout } from '../src/index.ts'

/** What a released copy's schema answers. */
export interface ReleasedSchema {
  safeParse(data: unknown): { success: boolean; data?: Record<string, unknown> }
}

/** What of a released copy's entry the scenarios read. */
export interface ReleasedFront {
  PACKAGE_VERSION?: string
  LIMITS: { ANSWERS?: number }
  METHOD_NAMES?: readonly string[]
  MESSAGE: { READY: string }
  helloSchema: ReleasedSchema
  hostMessageSchema: ReleasedSchema
}

/** What of a released copy's client the scenarios drive: its page's connection. */
export interface ReleasedClient {
  connect(module: string, handlers: { onHello?: (context: unknown, state: unknown, host?: { answers?: readonly string[] | null }) => void }, options: { source: unknown }): { listen(): void; stop?(): void }
}

/** A copy of the package as released, loaded from its tag. */
export interface Released {
  version: string
  front: ReleasedFront
  client: ReleasedClient | null
}

export interface World extends GherkinWorld {
  changeRole?: (role?: string | null) => void
  decision?: import('../src/index.ts').InboxItem
  version: string
  said: { PACKAGE_VERSION: string; protocol: string } | null
  released: Released | null
  /** What the released copy made of the greeting it was handed last. */
  read: { schema: string; success: boolean; answers?: unknown; kept: string[] }[]
  /** The module `kehikot-create` made, and the scratch folder it is in. */
  made: { dir: string; files: string[] } | null
  scratch: string[]
  restore: (() => void)[]
  /** A stand-in host holding its reads to the launch key, the environment a module server has, and what was vouched. */
  vouch?: { origin: string; secret: string; env: Record<string, string>; vouched: boolean | null }
  /** A footer as this package reads it, how it was laid out, and what an older host made of it (`footer-menu.feature`). */
  footer?: FooterItem[]
  laid?: FooterLayout
  old?: { kept: Record<string, unknown>[]; row: string[] }
}
