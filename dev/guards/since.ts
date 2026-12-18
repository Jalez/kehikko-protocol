/**
 * The SINCE tables (`src/since.ts`): which version each piece of the protocol arrived in, what `needsOf` and `fitOf`
 * read to say whether a module and a host fit. Was test/v2-22.test.ts ("SINCE"), with the field tables' checks in
 * test/v2-26, v2-36, v2-98, v2-109, v2-111, v2-112, v2-113, v2-115 and v2-120.
 *
 * - Every version a table says is one the CHANGELOG has, and that version's section names the piece.
 * - The tables agree with each other: they name every method, capability, server method and declaration there is
 *   and no other; a capability arrived with its oldest method; a server could ask a method no earlier than a page.
 *   (That every `*_FIELD_SINCE` names a real field is the typecheck's: each `satisfies` the shapes it dates.)
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import * as protocol from '../../src/index.ts'
import type { Guard } from './guard.ts'

const {
  CAPABILITIES, CAPABILITY_SINCE, DECLARATION_NAMES, DECLARATION_SINCE, METHODS, METHOD_SINCE, PIECE_SAID, SERVER_METHODS,
  SERVER_METHOD_SINCE, SINCE, SINCE_FLOOR, compareVersions,
} = protocol

/** How the changelog section that added a declaration says it. */
const DECLARATION_MENTION: Record<string, string> = {
  'mcp.subjects': '`mcp.subjects`',
  'mcp.as': '`mcp.as`',
  'declares.skills': '`declares.skills',
  'declares.scopes': 'declares.scopes',
  'skills.needs': 'needs?: string[]',
  'declares.settings': '`declares.settings`',
  'declares.provides': '`declares.provides`',
  'declares.agentSessions': '`declares.agentSessions',
  'skills.needs.object': '`needs` holds an object',
  'skills.needs.service': '`skills.needs.service`',
  'agentSessions.installsSkills': '`agentSessions.installsSkills`',
  'declares.navigates': '`declares.navigates`',
  'modes.scope': '`modes[].scope`',
}

/** The field tables, by the name a person finds them under: each version is in the CHANGELOG and its section names the field. */
const FIELD_TABLES = [
  'TRACKER_FIELD_SINCE', 'TRACKER_DETAIL_FIELD_SINCE', 'TRACKER_COMMENT_FIELD_SINCE', 'TRACKER_ACTIVITY_FIELD_SINCE',
  'PROPOSAL_FIELD_SINCE', 'INBOX_ITEM_FIELD_SINCE', 'INBOX_LOG_ROW_FIELD_SINCE', 'INBOX_NEXT_FIELD_SINCE',
  'ACTIVITY_FIELD_SINCE', 'SESSION_FIELD_SINCE', 'WIRE_SINCE',
] as const

/** Each `## x.y.z` section of the changelog, by version. */
function changelogSections(): Map<string, string> {
  const text = readFileSync(join(import.meta.dir, '..', '..', 'CHANGELOG.md'), 'utf8')
  const out = new Map<string, string>()
  for (const part of text.split(/^## /m).slice(1)) {
    const version = /^(\d+\.\d+\.\d+)/.exec(part)?.[1]
    if (version) out.set(version, part)
  }
  return out
}

export const sinceChangelogGuard: Guard = {
  name: 'every SINCE version is in the CHANGELOG, naming its piece',
  replaces: 'test/v2-22.test.ts ("every version is one the changelog has"), v2-26, v2-36 and the field tables\' tests',
  check() {
    const sections = changelogSections()
    const wrong: string[] = []
    const said = (table: string, piece: string, version: string, ...needles: string[]) => {
      if (version === SINCE_FLOOR) return
      const section = sections.get(version)
      if (section === undefined) wrong.push(`${table}: ${piece} says ${version}, which has no "## ${version}" in CHANGELOG.md.`)
      else if (!needles.some((needle) => section.includes(needle))) wrong.push(`${table}: ${piece} says ${version}, whose CHANGELOG section does not name it (${needles.join(' or ')}).`)
    }
    for (const [method, version] of Object.entries(METHOD_SINCE)) said('METHOD_SINCE', method, version, `\`${method}`)
    for (const [capability, version] of Object.entries(CAPABILITY_SINCE)) said('CAPABILITY_SINCE', capability, version, capability)
    for (const [method, version] of Object.entries(SERVER_METHOD_SINCE)) {
      said('SERVER_METHOD_SINCE', method, version, method)
      said('SERVER_METHOD_SINCE', method, version, 'SERVER_METHODS')
    }
    for (const [declaration, version] of Object.entries(DECLARATION_SINCE)) said('DECLARATION_SINCE', declaration, version, DECLARATION_MENTION[declaration] ?? '\u0000')
    for (const table of FIELD_TABLES) {
      for (const [field, version] of Object.entries(protocol[table] as Record<string, string>)) said(table, field, version, field, field.split('.').at(-1)!)
    }
    return wrong
  },
}

const sameKeys = (what: string, table: object, there: Iterable<string>): string[] => {
  const have = Object.keys(table).sort()
  const want = [...there].sort()
  const missing = want.filter((one) => !have.includes(one))
  const extra = have.filter((one) => !want.includes(one))
  return missing.length || extra.length ? [`${what}${missing.length ? ` lacks ${missing.join(', ')}` : ''}${extra.length ? ` names ${extra.join(', ')}, which there is not` : ''}.`] : []
}

export const sinceTablesGuard: Guard = {
  name: 'the SINCE tables agree with each other',
  replaces: 'test/v2-22.test.ts ("SINCE names every method…", "agrees with METHODS", "a server could ask…")',
  check() {
    const wrong = [
      ...sameKeys('METHOD_SINCE', METHOD_SINCE, Object.keys(METHODS)),
      ...sameKeys('CAPABILITY_SINCE', CAPABILITY_SINCE, Object.keys(CAPABILITIES)),
      ...sameKeys('SERVER_METHOD_SINCE', SERVER_METHOD_SINCE, SERVER_METHODS),
      ...sameKeys('PIECE_SAID.capabilities', PIECE_SAID.capabilities, Object.keys(CAPABILITIES)),
      ...sameKeys('PIECE_SAID.declarations', PIECE_SAID.declarations, DECLARATION_NAMES),
    ]
    for (const capability of Object.keys(CAPABILITIES) as (keyof typeof CAPABILITIES)[]) {
      const methods = (Object.keys(METHODS) as (keyof typeof METHODS)[]).filter((method) => METHODS[method] === capability)
      const oldest = methods.map((method) => METHOD_SINCE[method]).sort(compareVersions)[0]
      if (oldest !== undefined && oldest !== CAPABILITY_SINCE[capability]) wrong.push(`CAPABILITY_SINCE says ${capability} arrived in ${CAPABILITY_SINCE[capability]}; its oldest method arrived in ${oldest}.`)
    }
    for (const method of SERVER_METHODS) {
      if (compareVersions(SERVER_METHOD_SINCE[method], METHOD_SINCE[method]) < 0) wrong.push(`SERVER_METHOD_SINCE says a server could ask ${method} in ${SERVER_METHOD_SINCE[method]}, before a page could (${METHOD_SINCE[method]}).`)
    }
    const tables = {
      methods: METHOD_SINCE, capabilities: CAPABILITY_SINCE, serverMethods: SERVER_METHOD_SINCE, declarations: DECLARATION_SINCE,
      trackerFields: protocol.TRACKER_FIELD_SINCE, activityFields: protocol.ACTIVITY_FIELD_SINCE, sessionFields: protocol.SESSION_FIELD_SINCE, wire: protocol.WIRE_SINCE,
    }
    for (const [key, table] of Object.entries(tables)) if (SINCE[key as keyof typeof SINCE] !== table) wrong.push(`SINCE.${key} is not the table it names.`)
    return wrong
  },
}
