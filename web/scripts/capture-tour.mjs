// retakes the landing page's product pictures from the demo account, in both themes.
//   pnpm --filter web build && API_URL=https://baileysanalytics.com pnpm --filter web exec vite preview
//   pnpm --filter web capture-tour
// needs Google Chrome. SITE_URL points it at another address.
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import sharp from 'sharp'

const SITE_URL = process.env.SITE_URL ?? 'http://localhost:4173'
const OUT = new URL('../public/tour/', import.meta.url).pathname
const SEASON = 'from=2026-04-25&to=2026-11-03'

// each picture is one widget, drawn at about the size the page shows it, so its text stays readable
const SIZES = {
  desktop: { suffix: '', window: { width: 848, height: 1000 }, frame: { width: 800, height: 500 }, scale: 2 },
  phone: { suffix: '-phone', window: { width: 390, height: 900 }, frame: { width: 358, height: 447 }, scale: 3 },
}

const card = (page, heading) =>
  page
    .locator('main .bg-card')
    .filter({ has: page.getByRole('heading', { name: heading, exact: true }) })
    .last()

const SHOTS = [
  { id: 'financials', tab: 'financial', desktop: 'Where your revenue goes', phone: 'What guests paid' },
  {
    id: 'properties',
    tab: 'properties',
    desktop: 'All properties',
    // the table has more columns than the other widgets have room for
    desktopWidth: 940,
    phone: 'Profit by property',
    find: (page, sizeName) =>
      sizeName === 'desktop'
        ? page.locator('main section').filter({ hasText: 'All properties' }).first()
        : card(page, 'Profit by property'),
  },
  {
    id: 'occupancy',
    tab: 'occupancy',
    desktop: 'Booking pace',
    phone: 'Booking pace',
    find: (page) => page.locator('main section.bg-card').filter({ hasText: 'Booking pace' }).first(),
  },
  { id: 'guests', tab: 'guests', desktop: /^Guest list/, phone: 'Guests by platform' },
]

const browser = await chromium.launch({ channel: 'chrome' })
try {
  await mkdir(OUT, { recursive: true })
  const session = await browser.newContext()
  const entry = await session.newPage()
  await entry.goto(SITE_URL)
  await entry.getByRole('button', { name: 'Try the demo' }).first().click()
  await entry.waitForURL('**/dashboard/**')
  await entry.waitForLoadState('networkidle')
  const storageState = await session.storageState()

  const capture = async (shot, theme, sizeName) => {
    const size = SIZES[sizeName]
    const context = await browser.newContext({
      storageState,
      viewport: sizeName === 'desktop' && shot.desktopWidth ? { ...size.window, width: shot.desktopWidth } : size.window,
      deviceScaleFactor: size.scale,
      colorScheme: theme,
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    await page.goto(`${SITE_URL}/dashboard/${shot.tab}?${SEASON}`)
    const target = shot.find?.(page, sizeName) ?? card(page, shot[sizeName])
    await target.waitFor()
    await page.waitForLoadState('networkidle')
    // the app's own bars would cover the widget once it is scrolled into view
    await page.addStyleTag({
      content:
        'header, header + * { position: static !important } main .bg-card:not([data-slot]):not([role=radio]) { box-shadow: none !important; border-color: transparent !important; border-radius: 0 !important } main { background: var(--card) } main section > h2 { padding-inline: 1rem }',
    })
    const ground = await page.evaluate(() => {
      const canvas = document.createElement('canvas').getContext('2d')
      canvas.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--card')
      canvas.fillRect(0, 0, 1, 1)
      const [r, g, b] = canvas.getImageData(0, 0, 1, 1).data
      return { r, g, b }
    })
    await page.mouse.move(0, 0)
    const image = sharp(await target.screenshot())
    const { width, height } = await image.metadata()
    const frame = { width: size.frame.width * size.scale, height: size.frame.height * size.scale }
    // a tall widget is cut at the frame's foot; a short one is centered on its own ground
    const visible = Math.min(height, Math.round((width * frame.height) / frame.width))
    const framed = image.extract({ left: 0, top: 0, width, height: visible }).resize({ ...frame, fit: 'contain', background: ground })
    const name = `${OUT}${shot.id}-${theme}${size.suffix}`
    await Promise.all([
      framed.clone().webp({ quality: 84 }).toFile(`${name}.webp`),
      framed.clone().avif({ quality: 58 }).toFile(`${name}.avif`),
    ])
    await context.close()
    console.log(`${shot.id} ${theme} ${sizeName}: ${width}x${height}`)
  }

  for (const theme of ['light', 'dark']) {
    await Promise.all(SHOTS.flatMap((shot) => Object.keys(SIZES).map((sizeName) => capture(shot, theme, sizeName))))
  }
} finally {
  await browser.close()
}
