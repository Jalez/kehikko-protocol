import { z } from './zod.js'

import { LIMITS } from './limits.js'
import { plainWords } from './plain.js'

/**
 * 2.124.0. Sections CONTRIBUTED beside a step's record (its "inspector"), never named by the page that shows
 * them. A module says in its manifest which sections it adds (`sections`), each with an `order`, a `title` and
 * the `view` of its own page that draws it; the step's page lays every contribution out by `order` (for
 * example: whose turn 10, Done when 15, version control 20, links 30). Adding a section is a manifest line, not a
 * change to the page that shows it. The same shape is meant for the Inbox's sections, as a later `for`.
 * Design notes: docs/step-record.md.
 *
 * Imports nothing of the manifest, so the manifest can import it.
 */

/** Where a section goes. `step`: beside a step's record. A later version may add words; a section for one a reader does not know is left out. */
export const SECTION_PLACES = ['step'] as const
export type SectionPlace = (typeof SECTION_PLACES)[number]

/** Where the step's id goes in a section's `view`. Required. */
export const SECTION_STEP = '{step}'
/** Where the step's epic goes in a section's `view`. */
export const SECTION_EPIC = '{epic}'
/** Where the id of the module that publishes the step's plan goes in a section's `view`. */
export const SECTION_PROVIDER = '{provider}'

/** A section's id: lowercase letters, digits and dashes, starting with a letter. Unique within one module's sections. */
export const SECTION_ID = /^[a-z][a-z0-9-]{0,39}$/

/**
 * One section a module contributes. `order`: where it goes, the lowest first (0 to 1000; ties go by module id,
 * then section id). `title`: one line, drawn as text. `view`: the module's own page that draws it,
 * `/app?…{step}…`, with `{epic}` and `{provider}` where it wants those; a host fills them (`sectionView`) and
 * frames it as it frames the module, on the module's own origin.
 */
export const stepSectionSchema = z.object({
  id: z.string().regex(SECTION_ID),
  for: z.enum(SECTION_PLACES).default('step'),
  order: z.number().int().min(0).max(1000),
  title: z
    .string()
    .trim()
    .min(1)
    .max(LIMITS.SECTION_TITLE)
    .refine((title) => !/[\u0000-\u001f\u007f\u2028\u2029]/.test(title) && plainWords(title) === title, { message: 'one line of text, as it is read' }),
  view: z
    .string()
    .max(200)
    .regex(/^\/app(?:\?[A-Za-z0-9_\-.=&{}%]*)?$/, "the module's page, /app?…")
    .refine((view) => view.includes(SECTION_STEP), { message: 'the view says where the step goes: {step}' }),
})
export type StepSection = z.infer<typeof stepSectionSchema>

/**
 * A manifest's `sections`, read one at a time: one that does not parse costs that section, never the list or
 * the manifest; a second with an id already listed is left out; at most `LIMITS.SECTIONS`.
 */
export const sectionsSchema = z
  .array(z.unknown())
  .transform((list) => {
    const seen = new Set<string>()
    const out: StepSection[] = []
    for (const entry of list) {
      const read = stepSectionSchema.safeParse(entry)
      if (!read.success || seen.has(read.data.id)) continue
      seen.add(read.data.id)
      out.push(read.data)
    }
    return out.slice(0, LIMITS.SECTIONS)
  })

/** One section as a page lays it out: whose it is, and the section. */
export interface PlacedSection extends StepSection {
  module: string
}

/**
 * Every section the modules contribute to a place, in the order a page lays them out: by `order`, then module
 * id, then section id. `modules` are the modules that may contribute (the ones the host runs), with their
 * manifests' `sections` as read. Pure.
 */
export function sectionsFor(place: SectionPlace, modules: readonly { id: string; sections?: readonly StepSection[] | null | undefined }[]): PlacedSection[] {
  const out: PlacedSection[] = []
  for (const one of modules) for (const section of one.sections ?? []) if (section.for === place) out.push({ ...section, module: one.id })
  return out.sort((a, b) => a.order - b.order || (a.module < b.module ? -1 : a.module > b.module ? 1 : 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
}

/** A section's view for one step, with its placeholders filled, each URL-encoded. Pure. */
export function sectionView(view: string, step: { module: string; epic: string; id: string }): string {
  return view
    .split(SECTION_STEP).join(encodeURIComponent(step.id))
    .split(SECTION_EPIC).join(encodeURIComponent(step.epic))
    .split(SECTION_PROVIDER).join(encodeURIComponent(step.module))
}
