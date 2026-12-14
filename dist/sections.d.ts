import { z } from './zod.js';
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
export declare const SECTION_PLACES: readonly ["step"];
export type SectionPlace = (typeof SECTION_PLACES)[number];
/** Where the step's id goes in a section's `view`. Required. */
export declare const SECTION_STEP = "{step}";
/** Where the step's epic goes in a section's `view`. */
export declare const SECTION_EPIC = "{epic}";
/** Where the id of the module that publishes the step's plan goes in a section's `view`. */
export declare const SECTION_PROVIDER = "{provider}";
/** A section's id: lowercase letters, digits and dashes, starting with a letter. Unique within one module's sections. */
export declare const SECTION_ID: RegExp;
/**
 * One section a module contributes. `order`: where it goes, the lowest first (0 to 1000; ties go by module id,
 * then section id). `title`: one line, drawn as text. `view`: the module's own page that draws it,
 * `/app?…{step}…`, with `{epic}` and `{provider}` where it wants those; a host fills them (`sectionView`) and
 * frames it as it frames the module, on the module's own origin.
 */
export declare const stepSectionSchema: z.ZodObject<{
    id: z.ZodString;
    for: z.ZodDefault<z.ZodEnum<["step"]>>;
    order: z.ZodNumber;
    title: z.ZodEffects<z.ZodString, string, string>;
    view: z.ZodEffects<z.ZodString, string, string>;
}, "strip", z.ZodTypeAny, {
    id: string;
    title: string;
    view: string;
    for: "step";
    order: number;
}, {
    id: string;
    title: string;
    view: string;
    order: number;
    for?: "step" | undefined;
}>;
export type StepSection = z.infer<typeof stepSectionSchema>;
/**
 * A manifest's `sections`, read one at a time: one that does not parse costs that section, never the list or
 * the manifest; a second with an id already listed is left out; at most `LIMITS.SECTIONS`.
 */
export declare const sectionsSchema: z.ZodEffects<z.ZodArray<z.ZodUnknown, "many">, {
    id: string;
    title: string;
    view: string;
    for: "step";
    order: number;
}[], unknown[]>;
/** One section as a page lays it out: whose it is, and the section. */
export interface PlacedSection extends StepSection {
    module: string;
}
/**
 * Every section the modules contribute to a place, in the order a page lays them out: by `order`, then module
 * id, then section id. `modules` are the modules that may contribute (the ones the host runs), with their
 * manifests' `sections` as read. Pure.
 */
export declare function sectionsFor(place: SectionPlace, modules: readonly {
    id: string;
    sections?: readonly StepSection[] | null | undefined;
}[]): PlacedSection[];
/** A section's view for one step, with its placeholders filled, each URL-encoded. Pure. */
export declare function sectionView(view: string, step: {
    module: string;
    epic: string;
    id: string;
}): string;
