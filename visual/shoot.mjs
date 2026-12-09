// Photographs the GetStarted fixture at the widths a module's frame is drawn at (380, 280 and 200 px, and
// one wide frame for the side-by-side row), light and dark, with one skill (no agent named, no "Ask the
// agent") and with three (agent named, "Ask the agent", the first row's Copy pressed). Writes PNGs to
// visual/shots/ and fails when the page is wider than its window: nothing may overflow sideways.
//
//   node visual/shoot.mjs        (after building dist/ and visual/out/; see .github/workflows/visual.yml)

import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { chromium } from 'playwright'

const here = dirname(fileURLToPath(import.meta.url))
const shots = join(here, 'shots')
mkdirSync(shots, { recursive: true })
const page0 = pathToFileURL(join(here, 'index.html')).href

const WIDTHS = [380, 280, 200, 640]
const THEMES = ['light', 'dark']
const CASES = [
  { name: '1-skill', query: 'skills=1' },
  { name: '3-skills', query: 'skills=3&agent=1&ask=1', press: true },
]

const browser = await chromium.launch()
const overflowed = []
try {
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      for (const shot of CASES) {
        const context = await browser.newContext({ viewport: { width, height: 200 }, deviceScaleFactor: 2, colorScheme: theme })
        const page = await context.newPage()
        const errors = []
        page.on('pageerror', (error) => errors.push(String(error)))
        await page.addInitScript((dark) => {
          document.documentElement.classList.toggle('dark', dark)
        }, theme === 'dark')
        await page.goto(`${page0}?${shot.query}`)
        await page.waitForSelector('[data-get-started]')
        if (shot.press) {
          await page.locator('[data-skill] button').first().click()
          await page.waitForSelector('[data-said]:not(:empty)')
        }
        if (errors.length) throw new Error(`${shot.name} ${width} ${theme}: ${errors.join('; ')}`)
        const wide = await page.evaluate(() => document.documentElement.scrollWidth)
        if (wide > width) overflowed.push(`${shot.name} at ${width}px ${theme}: ${wide}px wide`)
        const file = join(shots, `get-started-${shot.name}-${width}-${theme}.png`)
        await page.screenshot({ path: file, fullPage: true })
        console.log(file)
        await context.close()
      }
    }
  }
} finally {
  await browser.close()
}
if (overflowed.length) {
  console.error(`Overflows sideways:\n${overflowed.join('\n')}`)
  process.exit(1)
}
