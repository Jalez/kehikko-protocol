import { Copy, Sparkles } from 'lucide-react'
import { useCallback, useId, useState, type ReactElement, type ReactNode } from 'react'

import { GET_STARTED_WORDS, skillCommand, type ContextAgent } from '../../get-started.js'
import { servicesCallResult } from '../../service-calls.js'
import { startingSkills, type ModuleSkill } from '../../skills.js'
import { Button } from './button.js'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from './empty.js'
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from './item.js'
import { Kbd } from './kbd.js'

/**
 * 2.149.0. No blank module: the screen a module draws when it has nothing to show yet. One sentence,
 * then a row per skill that fills it (`starts` in `declares.skills`): what the skill does, the command
 * that runs it in the kehikko's agent (`context.agent`), and Copy. A module that may call services
 * (`services:call`) also gets "Ask the agent", which asks the host to start a conversation fed that
 * command — the host's own dialog asks the person every time. The words are `GET_STARTED_WORDS`.
 *
 * 2.154.0: drawn with shadcn/ui's own pieces — `Empty` for the panel, an outline `Item` per skill, `Kbd`
 * for the command and `Button` (outline, sm) for Copy — in the module's theme tokens and nothing else,
 * so it is the module's look in light and dark. Like every component here, the module's Tailwind reads
 * this package as a source (`@source`). The layout answers its OWN width, never the viewport's: the
 * section is a named container (`get-started`) and every responsive class is a container query on it.
 * Under 420 px a row's actions go under its words; under 240 px the icon and the panel's own border go
 * and each button takes the row's width. A command wraps anywhere, so nothing overflows at 380, 280 or
 * 200 px; in the how-to sentence a command is a `Kbd` too, so it moves to the next line whole.
 * Design notes: docs/client.md, "Get started".
 */

/**
 * @deprecated 2.154.0: `GetStarted` no longer adds a stylesheet; it is drawn with the module's Tailwind.
 * Kept so 2.x stays additive; nothing reads it, and it goes at the next major.
 */
export const GET_STARTED_STYLE_ID = 'kehikot-get-started-style'

/** @deprecated 2.154.0: empty — `GetStarted` is drawn with the module's Tailwind (see `GET_STARTED_STYLE_ID`). */
export const GET_STARTED_CSS = ''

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

/*
 * The container queries: `@max-[419px]/get-started:` (narrow, a row's actions go under its words) and
 * `@max-[239px]/get-started:` (tiny). `get-started` is the section's container name, so a module whose own
 * body is a container (most are) does not change what they measure. Spelled out in full in every class
 * list, never built from a constant: Tailwind finds a class only by reading it whole in the source.
 */

/** A command in a sentence, with the punctuation touching it: `(or $name)` gives `(`, `$name`, `)`. */
const COMMAND = /(\S*?[/$][A-Za-z0-9](?:[\w-]*\w)?\S*)/
const PARTS = /^(\S*?)([/$][A-Za-z0-9](?:[\w-]*\w)?)(\S*)$/

/**
 * The how-to sentence with each command drawn as a `Kbd`: a chip moves to the next line whole, with the
 * bracket or stop that touches it, instead of breaking at its hyphens; it wraps inside only when it is
 * wider than the line. The words are the same.
 */
function commandsAsKeys(sentence: string): ReactNode[] {
  return sentence.split(COMMAND).map((part, at) => {
    const [, before = '', command = part, after = ''] = at % 2 ? (PARTS.exec(part) ?? []) : []
    return at % 2 ? (
      <span key={at} className="whitespace-nowrap">
        {before}
        <Kbd className="pointer-events-auto h-auto px-1 font-mono text-[0.7rem] whitespace-normal text-foreground [overflow-wrap:anywhere] select-all">
          {command}
        </Kbd>
        {after}
      </span>
    ) : (
      part
    )
  })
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

  const onCopy = useCallback(() => {
    copy(command).then(
      () => setSaid(GET_STARTED_WORDS.copied),
      () => setSaid(GET_STARTED_WORDS.notCopied),
    )
  }, [copy, command])

  const onAsk = useCallback(() => {
    if (!ask || asking) return
    setAsking(true)
    ask(command, GET_STARTED_WORDS.title(skill.name))
      .then(setSaid, (error: unknown) => setSaid(GET_STARTED_WORDS.notStarted(error instanceof Error ? error.message : '')))
      .finally(() => setAsking(false))
  }, [ask, asking, command, skill.name])

  return (
    <li data-skill={skill.name} className="min-w-0">
      <Item
        role="group"
        aria-label={GET_STARTED_WORDS.row(skill.summary, command)}
        data-row=""
        variant="outline"
        size="sm"
        className="min-w-0 gap-x-3 gap-y-2 bg-card px-3 text-card-foreground @max-[239px]/get-started:px-2.5 @max-[239px]/get-started:py-2"
      >
        <ItemContent className="min-w-0 @max-[419px]/get-started:basis-full">
          <ItemTitle className="w-auto max-w-full min-w-0">
            {/* The command, selectable: when the clipboard says no, the person selects it here. */}
            <Kbd
              data-command=""
              className="pointer-events-auto h-auto max-w-full justify-start px-1.5 py-0.5 text-left font-mono text-foreground [overflow-wrap:anywhere] select-all"
            >
              {command}
            </Kbd>
          </ItemTitle>
          <ItemDescription className="line-clamp-none text-pretty [overflow-wrap:anywhere]">{skill.summary}</ItemDescription>
        </ItemContent>
        <ItemActions className="flex-wrap @max-[239px]/get-started:w-full @max-[239px]/get-started:[&>button]:flex-1">
          <Button type="button" variant="outline" size="sm" onClick={onCopy} aria-label={`${GET_STARTED_WORDS.copy} ${command}`}>
            <Copy aria-hidden="true" />
            {GET_STARTED_WORDS.copy}
          </Button>
          {ask ? (
            /*
             * `aria-disabled`, not `disabled`, while the host is asked: a disabled button drops the focus the
             * person's press put on it, and nothing here moves focus.
             */
            <Button
              type="button"
              size="sm"
              onClick={onAsk}
              aria-disabled={asking || undefined}
              aria-label={`${GET_STARTED_WORDS.ask}: ${command}`}
              data-ask=""
              className="aria-disabled:cursor-default aria-disabled:opacity-50"
            >
              {GET_STARTED_WORDS.ask}
            </Button>
          ) : null}
        </ItemActions>
        {/* Always in the tree, so a screen reader hears what lands in it; out of the layout while empty. */}
        <p data-said="" role="status" aria-live="polite" className="basis-full text-xs text-muted-foreground empty:sr-only">
          {said}
        </p>
      </Item>
    </li>
  )
}

/**
 * Draw "get started": the sentence, a row per `starts` skill, and how to run one. With no such skill it
 * is the sentence alone. Never moves focus and never scrolls; every control is a native button.
 */
export function GetStarted({ manifest, agent = null, children, request, copy = clipboard }: GetStartedProps): ReactElement {
  const lede = useId()
  const skills = startingSkills(manifest)
  const mayCall = (manifest.declares?.uses ?? []).includes('services:call') && typeof request === 'function'
  const ask = useCallback(
    async (brief: string, title: string): Promise<string> =>
      askSaid(await request!('services.call', { service: 'agent.tasks', op: 'start', body: { brief, title } })),
    [request],
  )

  return (
    <section aria-labelledby={lede} data-get-started="" className="@container/get-started w-full min-w-0">
      {/* `md:p-4` undoes `Empty`'s viewport padding: this answers its container, not the screen. */}
      {/* Under 240 px the panel's own border and padding go: the rows keep theirs, and the words get the width. */}
      <Empty className="mx-auto w-full max-w-xl gap-4 border p-4 md:p-4 @max-[239px]/get-started:gap-3 @max-[239px]/get-started:border-0 @max-[239px]/get-started:p-0">
        <EmptyHeader className="max-w-md">
          <EmptyMedia variant="icon" aria-hidden="true" className="@max-[239px]/get-started:hidden">
            <Sparkles />
          </EmptyMedia>
          <EmptyTitle id={lede} className="text-base [overflow-wrap:anywhere] @max-[239px]/get-started:text-sm">
            {children ?? GET_STARTED_WORDS.lede}
          </EmptyTitle>
        </EmptyHeader>
        {skills.length ? (
          <EmptyContent className="max-w-none items-stretch gap-3 text-left">
            <ul className="flex min-w-0 flex-col gap-2">
              {skills.map((skill) => (
                <Row key={skill.name} skill={skill} agent={agent} ask={mayCall ? ask : null} copy={copy} />
              ))}
            </ul>
            <EmptyDescription data-how="" className="text-center text-xs [overflow-wrap:anywhere]">
              {commandsAsKeys(GET_STARTED_WORDS.how(agent, skills[0]!.name))}
            </EmptyDescription>
          </EmptyContent>
        ) : null}
      </Empty>
    </section>
  )
}
