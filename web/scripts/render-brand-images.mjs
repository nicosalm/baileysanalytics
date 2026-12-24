// draws public/og-image.png, the picture shown when someone shares a link to the site, and
// public/email-wordmark.png, the wordmark at the top of every email.
// colors come from index.css and the wordmark from the app, so rerun it when either changes:
//   pnpm --filter web render-brand-images
// needs Google Chrome.
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { WORDMARK_SHAPES } from '../src/components/wordmark-shapes.ts'

const WIDTH = 1200
const HEIGHT = 630
const SCALE = 2
const HEADLINE = 'Know your real numbers.'

// the half sun inside the wordmark's letters, drawn large on its horizon
const HORIZON = 452
const SUN = { x: 868, radius: 236 }

// shown at this size in api/src/services/email-layout.ts
const EMAIL_WORDMARK = { width: 160, height: 24, scale: 3 }

const TOKENS = ['--harbor', '--primary', '--primary-foreground', '--logo-water']

const path = (relative) => new URL(relative, import.meta.url)

const lightTokens = (css) => {
  const palette = [...css.matchAll(/^:root \{([^}]*)\}/gm)].map(([, body]) => body).find((body) => body.includes('--background:'))
  const missing = TOKENS.filter((token) => !palette?.includes(`${token}:`))
  if (missing.length) throw new Error(`index.css has no light value for ${missing.join(', ')}`)
  return palette
}

const tokens = lightTokens(await readFile(path('../src/index.css'), 'utf8'))
const font = (await readFile(path('../public/fonts/DMSans-Medium.woff2'))).toString('base64')
const { viewBox, path: wordmark } = WORDMARK_SHAPES.full

const html = `<!doctype html>
<meta charset="utf-8">
<style>
  @font-face { font-family: "DM Sans"; font-weight: 500; src: url(data:font/woff2;base64,${font}) format("woff2") }
  :root {${tokens}}
  body { margin: 0; width: ${WIDTH}px; height: ${HEIGHT}px; position: relative; overflow: hidden; background: var(--primary) }
  .scene { position: absolute; inset: 0; fill: var(--logo-water) }
  .wordmark { position: absolute; left: 88px; top: 78px; width: 660px; fill: var(--primary-foreground) }
  p { position: absolute; left: 90px; bottom: 62px; margin: 0; font: 500 38px/1.2 "DM Sans"; color: var(--primary-foreground) }
</style>
<svg class="scene" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <path d="M${SUN.x - SUN.radius} ${HORIZON}a${SUN.radius} ${SUN.radius} 0 0 1 ${SUN.radius * 2} 0z" />
  <rect y="${HORIZON}" width="${WIDTH}" height="${HEIGHT - HORIZON}" opacity="0.16" />
</svg>
<svg class="wordmark" viewBox="${viewBox}"><path d="${wordmark}" /></svg>
<p>${HEADLINE}</p>`

const emailWordmark = `<!doctype html>
<style>
  :root {${tokens}}
  body { margin: 0; background: var(--harbor) }
  svg { display: block; width: ${EMAIL_WORDMARK.width}px; height: ${EMAIL_WORDMARK.height}px; fill: var(--primary-foreground) }
</style>
<svg viewBox="${viewBox}" preserveAspectRatio="xMinYMid meet"><path d="${wordmark}" /></svg>`

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: SCALE })
  await page.setContent(html)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: path('../public/og-image.png').pathname })

  const { width, height, scale } = EMAIL_WORDMARK
  const email = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale })
  await email.setContent(emailWordmark)
  await email.screenshot({ path: path('../public/email-wordmark.png').pathname })
} finally {
  await browser.close()
}
