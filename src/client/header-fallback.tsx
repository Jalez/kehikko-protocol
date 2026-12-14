import { Fragment, useEffect, useRef, useState, type ReactElement } from 'react'

import { HEADER_MENUS, HEADER_MENU_NAMES, optionSections, type HeaderItemInput, type HeaderMenu, type PressValue } from '../header.js'
import type { Where } from './host-store.js'

/**
 * 2.176.0. A module's declared header items, drawn by the page itself when no host draws them: the
 * page was opened by its address, or the host framing it says it draws no header, or says nothing
 * and has not pressed one yet. One rule and one look for every module; before this, twelve modules
 * carried a copy of the host's three menus (shown only unhosted, so a framed page on a host that
 * draws no header had no controls at all) and eight carried this control (shown by the rule below,
 * remembered per module in `localStorage`). See docs/header.md, "When the host does not draw it".
 *
 * ONE control, twenty pixels by sixteen, where it takes no row, so it fits a container of any width
 * and a folded one: the module places it (`className`) at the end of a line it already has or over
 * a corner. Behind it, the same items in the host's menus' order (View, Go, Run), each item's
 * `group` and each option's `group` as headings, and the same handler the host's presses reach.
 * No Radix and no portal: a plain panel under a button. More than four options are a native select,
 * the one control that holds sixty choices in a container 220 pixels wide. Every string is text,
 * never markup; an item's `icon` is not drawn — its label says what it is.
 *
 * Drawn with the module's Tailwind, like the rest of `client/`: the module's CSS reads this
 * package's `dist/client` as a source (`@source "../node_modules/kehikot-module-protocol/dist/client";`).
 */

/** What the page needs of the host's standing to decide: `useHost()` (or `hostStore().get()`) gives all three. */
export interface HeaderFallbackHost {
  where: Where
  /** Whether the host said it draws this module's header (1.4.0); `null` (or absent) when it did not say. */
  drawsHeader?: boolean | null
  /** Whether a host has pressed a header item on this page since it loaded (2.176.0). Absent: no. */
  headerPressed?: boolean
}

export interface HeaderFallbackShowsOptions {
  /**
   * Whether to draw it while the page still waits for a greeting (`listening`, at most
   * `GREETING_GRACE_MS`). Default `true`, as docs/header.md has said since 1.4.0: the control is
   * twenty pixels and takes no row. `false` for something that takes a row (a page's own title strip
   * around it), which a framed page would otherwise show and take away as the greeting arrives.
   */
  whileListening?: boolean
}

/**
 * Whether the page draws its own header control. The rule, written once (docs/header.md):
 * - nobody frames the page (`unhosted`): yes;
 * - no greeting yet (`listening`): yes, unless `whileListening: false`;
 * - the host said whether it draws the header (1.4.0): the opposite of what it said;
 * - the host said nothing (before 1.4.0): until its first header press, which only a host that draws
 *   the header sends. Kept for the page's life, not across loads.
 */
export function headerFallbackShows(host: HeaderFallbackHost, options: HeaderFallbackShowsOptions = {}): boolean {
  if (host.where === 'unhosted') return true
  if (host.where !== 'hosted') return options.whileListening ?? true
  return !(host.drawsHeader ?? host.headerPressed === true)
}

export type HeaderFallbackPress = (press: { item: string; value?: PressValue }) => unknown

export interface HeaderFallbackProps {
  /** The host's standing (`useHost()`); the control draws itself only when `headerFallbackShows` says so. */
  host: HeaderFallbackHost
  /** The items the page declares to the host (`host.header(items)`). None: nothing is drawn. */
  items: readonly HeaderItemInput[]
  /** The handler the host's presses reach (`onPress`), so a press here does what a press there does. */
  onPress: HeaderFallbackPress
  /** Which edge of the control its panel hangs from. Default `right`. */
  align?: 'left' | 'right'
  /** Where it stands: in a line (`relative shrink-0 ml-auto`) or laid over a corner (`absolute top-1 right-1`). */
  className?: string
}

const TITLES: Record<HeaderMenu, string> = { view: 'View', go: 'Go', run: 'Run' }

/** More options than this are a select rather than a row each. */
export const HEADER_FALLBACK_INLINE = 4

const ROW = 'hover:bg-accent flex w-full min-w-0 items-center gap-1.5 rounded px-1.5 py-0.5 text-left disabled:opacity-50'
const HEADING = 'text-muted-foreground truncate px-1.5 pt-0.5 text-[0.65rem]'

function join(...names: (string | false | null | undefined)[]): string {
  return names.filter(Boolean).join(' ')
}

export function HeaderFallback({ host, items, onPress, align = 'right', className }: HeaderFallbackProps): ReactElement | null {
  const [open, setOpen] = useState(false)
  const [armed, setArmed] = useState<string | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const shows = headerFallbackShows(host) && items.length > 0
  useEffect(() => {
    if (!open) {
      setArmed(null)
      return
    }
    const away = (event: Event) => {
      if (box.current && event.target instanceof Node && box.current.contains(event.target)) return
      setOpen(false)
    }
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', away, true)
    window.addEventListener('keydown', key)
    window.addEventListener('blur', away)
    return () => {
      window.removeEventListener('pointerdown', away, true)
      window.removeEventListener('keydown', key)
      window.removeEventListener('blur', away)
    }
  }, [open])
  /* Hidden while open (a host greeted, or pressed): closed, so it does not come back open. */
  useEffect(() => {
    if (!shows) setOpen(false)
  }, [shows])

  if (!shows) return null
  const busy = items.some((item) => item.kind === 'run' && item.state === 'busy')
  const failed = !busy && items.some((item) => item.kind === 'run' && item.state === 'failed')

  return (
    <div ref={box} className={join('z-40 text-[0.72rem] whitespace-normal', className)} data-header-fallback>
      <button
        type="button"
        aria-label={`Menu${busy ? ' — running' : failed ? ' — the last run failed' : ''}`}
        aria-expanded={open}
        aria-haspopup="menu"
        title="View, go and run"
        className={join(
          /* As tall as a line of the words it stands among, so the line is no taller for it. */
          'bg-background/90 hover:bg-accent relative flex h-4 w-5 items-center justify-center rounded border leading-none',
          failed && 'text-destructive',
        )}
        onClick={() => setOpen((was) => !was)}
      >
        ⋯
        {busy || failed ? (
          <span className={join('absolute -top-0.5 -right-0.5 size-1.5 rounded-full', failed ? 'bg-destructive' : 'bg-foreground animate-pulse')} aria-hidden />
        ) : null}
      </button>
      {open && (
        <div
          role="menu"
          className={join(
            'bg-background absolute top-full mt-0.5 max-h-[80cqh] w-56 max-w-[calc(100cqw-1rem)] overflow-auto rounded border p-1 shadow-md',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {HEADER_MENU_NAMES.map((menu) => {
            const mine = items.filter((item) => HEADER_MENUS[item.kind] === menu)
            if (!mine.length) return null
            return (
              <div key={menu} role="group" aria-label={TITLES[menu]} className="border-b py-0.5 last:border-b-0">
                <p className="text-muted-foreground px-1.5 text-[0.65rem]">{TITLES[menu]}</p>
                {grouped(mine).map((item, at, all) => (
                  <Fragment key={item.id}>
                    {item.group && item.group !== all[at - 1]?.group ? (
                      <p className={HEADING} data-group={item.group}>
                        {item.group}
                      </p>
                    ) : null}
                    <Rows
                      item={item}
                      armed={armed === item.id}
                      onArm={setArmed}
                      onPress={(press, stay) => {
                        setArmed(null)
                        if (!stay) setOpen(false)
                        void onPress(press)
                      }}
                    />
                  </Fragment>
                ))}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/** Items naming the same group drawn together, in the order the first of each group came (as the host does). */
function grouped(items: readonly HeaderItemInput[]): HeaderItemInput[] {
  const groups: { name: string | null; items: HeaderItemInput[] }[] = []
  for (const item of items) {
    const name = item.group ?? null
    const group = groups.find((one) => one.name === name)
    if (group) group.items.push(item)
    else groups.push({ name, items: [item] })
  }
  return groups.flatMap((group) => group.items)
}

function Rows({
  item,
  armed,
  onArm,
  onPress,
}: {
  item: HeaderItemInput
  armed: boolean
  onArm(id: string | null): void
  onPress(press: { item: string; value?: PressValue }, stay?: boolean): void
}) {
  const hint = item.shortcut ? <span className="text-muted-foreground shrink-0 text-[0.65rem]">{item.shortcut}</span> : null
  if (item.kind === 'toggle') {
    return (
      <button type="button" role="menuitemcheckbox" aria-checked={item.checked} className={ROW} data-item={item.id} onClick={() => onPress({ item: item.id, value: !item.checked }, true)}>
        <span className="w-3 shrink-0">{item.checked ? '✓' : ''}</span>
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        {hint}
      </button>
    )
  }
  if (item.kind === 'run') {
    const busy = item.state === 'busy'
    return (
      <button
        type="button"
        role="menuitem"
        className={join(ROW, armed && 'text-destructive')}
        data-item={item.id}
        disabled={busy || Boolean(item.disabled)}
        title={item.disabled ?? undefined}
        onClick={() => {
          if (item.confirm && !armed) onArm(item.id)
          else onPress({ item: item.id })
        }}
      >
        <span className="min-w-0 flex-1 truncate">{armed ? 'Press again to confirm' : busy ? `${item.label}…` : item.label}</span>
        {item.result && !armed ? (
          <span className={join('max-w-28 shrink-0 truncate text-[0.65rem]', item.state === 'failed' ? 'text-destructive' : 'text-muted-foreground')} title={item.result}>
            {item.result}
          </span>
        ) : null}
        {hint}
      </button>
    )
  }
  const on = item.kind === 'switch' ? item.value : null
  if (item.options.length > HEADER_FALLBACK_INLINE) {
    return (
      <label className="flex min-w-0 items-center gap-1.5 px-1.5 py-0.5">
        <span className="text-muted-foreground max-w-[45%] shrink-0 truncate" title={item.label}>
          {item.label}
        </span>
        <select
          className="border-input bg-background min-w-0 flex-1 rounded border px-1 py-0.5"
          aria-label={item.label}
          data-item={item.id}
          value={on ?? ''}
          onChange={(event) => event.target.value && onPress({ item: item.id, value: event.target.value }, item.kind === 'switch')}
        >
          {on === null && <option value="">…</option>}
          {optionSections(item.options).map((section, at) => {
            const options = section.options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))
            return section.group ? (
              <optgroup key={`${at}:${section.group}`} label={section.group}>
                {options}
              </optgroup>
            ) : (
              <Fragment key={`${at}:`}>{options}</Fragment>
            )
          })}
        </select>
      </label>
    )
  }
  return (
    <>
      <p className={HEADING} title={item.label}>
        {item.label}
      </p>
      {optionSections(item.options).map((section, at) => (
        <Fragment key={`${at}:${section.group ?? ''}`}>
          {section.group ? (
            <p className={join(HEADING, 'pl-5')} data-group={section.group}>
              {section.group}
            </p>
          ) : null}
          {section.options.map((option) => (
            <button
              key={option.id}
              type="button"
              role={on === null ? 'menuitem' : 'menuitemradio'}
              aria-checked={on === null ? undefined : option.id === on}
              className={ROW}
              data-item={item.id}
              data-option={option.id}
              title={option.detail}
              onClick={() => onPress({ item: item.id, value: option.id }, item.kind === 'switch')}
            >
              {on !== null && <span className="w-3 shrink-0">{option.id === on ? '✓' : ''}</span>}
              <span className="min-w-0 flex-1 truncate">{option.label}</span>
            </button>
          ))}
        </Fragment>
      ))}
    </>
  )
}
