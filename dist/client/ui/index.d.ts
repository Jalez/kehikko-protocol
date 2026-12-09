/**
 * shadcn/ui components, vendored once for every module (2.72.0): the standard new-york sources on
 * Radix primitives, the same class names and CSS variables a module's own `components/ui` uses,
 * so a protocol component looks like the module's. A module's Tailwind reads this package's
 * `dist/client` as a source (`@source`), and its theme (`--primary`, `--border`, `--ring`…) is the
 * theme they draw with. `kehikot-module-protocol/client/proposals` is built from them.
 */
export { cn } from './utils.js';
export { Button, buttonVariants } from './button.js';
export { Badge, badgeVariants } from './badge.js';
export { Textarea } from './textarea.js';
export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip.js';
export { ScrollArea, ScrollBar } from './scroll-area.js';
export { Separator } from './separator.js';
export { Collapsible, CollapsibleContent, CollapsibleTrigger } from './collapsible.js';
export { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from './empty.js';
export { Item, ItemActions, ItemContent, ItemDescription, ItemFooter, ItemGroup, ItemHeader, ItemMedia, ItemSeparator, ItemTitle } from './item.js';
export { Kbd, KbdGroup } from './kbd.js';
export { GetStarted, askSaid, GET_STARTED_CSS, GET_STARTED_STYLE_ID, type GetStartedProps, type GetStartedManifest } from './get-started.js';
export { GET_STARTED_WORDS, skillCommand, type ContextAgent, type SkillPrefix } from '../../get-started.js';
export { startingSkills } from '../../skills.js';
