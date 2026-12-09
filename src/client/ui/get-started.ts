import { createElement, useCallback, useId, useInsertionEffect, useState, type ReactElement } from 'react'

import { GET_STARTED_WORDS, skillCommand, type ContextAgent } from '../../get-started.js'
import { servicesCallResult } from '../../service-calls.js'
import { startingSkills, type ModuleSkill } from '../../skills.js'

/**
 * 2.148.0. No blank module: the screen a module draws when it has nothing to show yet. One sentence,
 * then a row per skill that fills it (`starts` in `declares.skills`): what the skill does, the command
 * that runs it in the kehikko's agent (`context.agent`), and Copy. A module that may call services
 * (`services:call`) also gets "Ask the agent", which asks the host to start a conversation fed that
 * command — the host's own dialog asks the person every time. Built like `Cover`: one small unlayered
 * stylesheet under one class, so no module's Tailwind has to be told about this package. Fits at 380,
 * 280 and 200 pixels: the rows stack under 420. The words are `GET_STARTED_WORDS`.
 * Design notes: docs/client.md, "Get started".
 */

export const GET_STARTED_STYLE_ID = 'kehikot-get-started-style'

export const GET_STARTED_CSS = `
.kehikot-get-started{box-sizing:border-box;container-type:inline-size;width:100%;max-width:640px;margin:0 auto;padding:12px;display:flex;flex-direction:column;gap:8px;font:400 13px/1.45 ui-sans-serif,system-ui,sans-serif;color:var(--foreground,inherit)}
.kehikot-get-started *{box-sizing:border-box}
.kehikot-get-started>p{margin:0;color:var(--muted-foreground,oklch(0.5 0 0));overflow-wrap:anywhere}
.dark .kehikot-get-started>p{color:var(--muted-foreground,oklch(0.62 0 0))}
.kehikot-get-started ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.kehikot-get-started [data-row]{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--border,oklch(0.85 0 0));border-radius:6px;background:var(--card,transparent);min-width:0}
.kehikot-get-started [data-row] p{margin:0;min-width:0;overflow-wrap:anywhere}
.kehikot-get-started [data-acts]{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}
.kehikot-get-started code{font:500 12px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;padding:2px 6px;border-radius:4px;background:var(--muted,oklch(0.95 0 0));color:var(--foreground,inherit);user-select:all;overflow-wrap:anywhere;min-width:0;max-width:100%}
.kehikot-get-started button{font:inherit;font-size:12px;color:var(--foreground,inherit);background:transparent;border:1px solid var(--border,currentColor);border-radius:6px;padding:2px 10px;min-height:24px;cursor:pointer;white-space:nowrap}
.kehikot-get-started button:hover{background:var(--accent,transparent)}
.kehikot-get-started button:focus-visible{outline:2px solid var(--ring,currentColor);outline-offset:2px}
.kehikot-get-started button:disabled{opacity:.6;cursor:default}
.kehikot-get-started [data-said]{font-size:12px;color:var(--muted-foreground,oklch(0.5 0 0))}
.kehikot-get-started [data-said]:empty{display:none}
@container (min-width:420px){.kehikot-get-started [data-row]{flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between}.kehikot-get-started [data-row]>p:first-child{flex:1 1 40%}.kehikot-get-started [data-said]{flex-basis:100%}}
@container (max-width:240px){.kehikot-get-started{padding:6px}.kehikot-get-started [data-row]{padding:6px}.kehikot-get-started [data-acts] button{flex:1 1 auto}}
`

function style(): void {
  if (typeof document === 'undefined' || document.getElementById(GET_STARTED_STYLE_ID)) return
  const sheet = document.createElement('style')
  sheet.id = GET_STARTED_STYLE_ID
  sheet.textContent = GET_STARTED_CSS
  document.head.appendChild(sheet)
}

/** The least of a manifest `GetStarted` reads: its skills, and whether it may call services. */
export interface GetStartedManifest {
  declares?: { skills?: readonly ModuleSkill[] | null; uses?: readonly string[] | null } | null
}

export interface GetStartedProps {
  /** The module's own manifest, as built: its `starts` skills are the rows; `services:call` in `uses` offers "Ask the agent". */
  manifest: GetStartedManifest
  /** `context.agent`, as the host told it; absent or null shows both spellings. */
  agent?: ContextAgent | null
  /** The one sentence above the rows, when the module has a better one than "Nothing here yet." */
  children?: string
  /**
   * How the page asks the host (`useHost().request`). Without it there is no "Ask the agent", whatever
   * the manifest says. Called only from the person's press, which is what the host requires.
   */
  request?: (method: string, params: Record<string, unknown>) => Promise<unknown>
  /** Puts text on the clipboard. Default: `navigator.clipboard.writeText`. */
  copy?: (text: string) => Promise<void>
}

const clipboard = (text: string): Promise<void> =>
  typeof navigator !== 'undefined' && navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject(new Error('no clipboard'))

/** What one call of `agent.tasks.start` came to, in the sentence a row shows. Pure. */
export function askSaid(answer: unknown): string {
  const said = servicesCallResult.safeParse(answer)
  if (!said.success) return GET_STARTED_WORDS.notStarted('')
  const { outcome, why, answer: given } = said.data
  if (outcome === 'asked') return GET_STARTED_WORDS.asked
  if (outcome === 'answered') {
    const started = given?.outcome === 'started'
    return started ? GET_STARTED_WORDS.started : GET_STARTED_WORDS.notStarted(typeof given?.why === 'string' ? given.why : '')
  }
  return GET_STARTED_WORDS.notStarted(why)
}

function Row({
  skill,
  agent,
  ask,
  copy,
}: {
  skill: Pick<ModuleSkill, 'name' | 'summary'>
  agent: ContextAgent | null
  ask: ((brief: string, title: string) => Promise<string>) | null
  copy: (text: string) => Promise<void>
}): ReactElement {
  const command = skillCommand(skill.name, agent)
  const [said, setSaid] = useState('')
  const [asking, setAsking] = useState(false)
  const label = GET_STARTED_WORDS.row(skill.summary, command)

  const onCopy = useCallback(() => {
    copy(command).then(
      () => setSaid(GET_STARTED_WORDS.copied),
      () => setSaid(GET_STARTED_WORDS.notCopied),
    )
  }, [copy, command])

  const onAsk = useCallback(() => {
    if (!ask) return
    setAsking(true)
    ask(command, GET_STARTED_WORDS.title(skill.name))
      .then(setSaid, (error: unknown) => setSaid(GET_STARTED_WORDS.notStarted(error instanceof Error ? error.message : '')))
      .finally(() => setAsking(false))
  }, [ask, command, skill.name])

  return createElement(
    'li',
    { 'data-skill': skill.name },
    createElement(
      'div',
      { role: 'group', 'aria-label': label, 'data-row': '' },
      createElement('p', null, skill.summary),
      createElement(
        'div',
        { 'data-acts': '' },
        createElement('code', null, command),
        createElement('button', { type: 'button', onClick: onCopy, 'aria-label': `${GET_STARTED_WORDS.copy} ${command}` }, GET_STARTED_WORDS.copy),
        ask
          ? createElement(
            'button',
            { type: 'button', onClick: onAsk, disabled: asking, 'aria-label': `${GET_STARTED_WORDS.ask}: ${command}`, 'data-ask': '' },
            GET_STARTED_WORDS.ask,
          )
          : null,
      ),
      createElement('p', { 'data-said': '', role: 'status', 'aria-live': 'polite' }, said),
    ),
  )
}

/**
 * Draw "get started": the sentence, a row per `starts` skill, and how to run one. With no such skill it
 * is the sentence alone. Never moves focus and never scrolls; every control is a native button.
 */
export function GetStarted({ manifest, agent = null, children, request, copy = clipboard }: GetStartedProps): ReactElement {
  /* Before layout and paint, so the first frame is already styled. */
  useInsertionEffect(style, [])
  const lede = useId()
  const skills = startingSkills(manifest)
  const mayCall = (manifest.declares?.uses ?? []).includes('services:call') && typeof request === 'function'
  const ask = useCallback(
    async (brief: string, title: string): Promise<string> =>
      askSaid(await request!('services.call', { service: 'agent.tasks', op: 'start', body: { brief, title } })),
    [request],
  )

  return createElement(
    'section',
    { className: 'kehikot-get-started', 'aria-labelledby': lede, 'data-get-started': '' },
    createElement('p', { id: lede }, children ?? GET_STARTED_WORDS.lede),
    skills.length
      ? createElement(
        'ul',
        null,
        ...skills.map((skill) => createElement(Row, { key: skill.name, skill, agent, ask: mayCall ? ask : null, copy })),
      )
      : null,
    skills.length ? createElement('p', { 'data-how': '' }, GET_STARTED_WORDS.how(agent, skills[0]!.name)) : null,
  )
}
