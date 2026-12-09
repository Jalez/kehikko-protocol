import { createRoot } from 'react-dom/client'

import { GetStarted } from '../dist/client/ui/index.js'

/*
 * The fixture page `shoot.mjs` photographs: `GetStarted` alone in a page as wide as the window, which is
 * how a module's frame holds it. `?skills=1|3`, `?ask=1` (the module declares `services:call` and passes
 * `request`), `?agent=1` (the host named the agent and its spelling), `?theme=dark` (the `dark` class on
 * <html>, set before the first draw, as a module's page sets it from the host's theme).
 */

const SKILLS = [
  {
    name: 'quiz-from-chapter',
    summary: 'Writes multiple-choice questions about a chapter you name, each citing the passage it rests on.',
    version: '1',
    starts: true,
  },
  { name: 'review-answers', summary: 'Goes over what you got wrong and explains each option.', version: '1', starts: true },
  {
    name: 'questions-from-a-very-long-skill-name-that-has-to-wrap',
    summary: 'A skill with a long name, to show a command wraps instead of pushing the panel wider.',
    version: '1',
    starts: true,
  },
]

const params = new URLSearchParams(location.search)
document.documentElement.classList.toggle('dark', params.get('theme') === 'dark')
const count = Number(params.get('skills') ?? '1')
const ask = params.get('ask') === '1'
const agent = params.get('agent') === '1' ? { name: 'Pal', skillPrefix: '$' as const } : null

const manifest = { declares: { skills: SKILLS.slice(0, count), uses: ask ? ['services:call'] : [] } }
const request = async () => ({ outcome: 'asked', why: '', answer: null })
const copy = async () => {}

createRoot(document.getElementById('root')!).render(
  <GetStarted manifest={manifest} agent={agent} request={ask ? request : undefined} copy={copy}>
    {count === 1 ? 'No questions yet. An agent writes them from a chapter:' : undefined}
  </GetStarted>,
)
