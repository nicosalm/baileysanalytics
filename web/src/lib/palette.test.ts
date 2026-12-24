import { describe, expect, it } from 'vitest'
import css from '../index.css?raw'

type Rgb = [number, number, number]
type Lch = [lightness: number, chroma: number, hue: number]

const readTokens = (selector: string): Record<string, Lch> => {
  const start = css.indexOf(`\n${selector} {`)
  const block = css.slice(start, css.indexOf('\n}', start))
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+): oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)/g)].map(([, name, l, c, h]) => [
      name,
      [Number(l), Number(c), Number(h)] as Lch,
    ]),
  )
}

const light = readTokens(':root')
const THEMES = { light, dark: { ...light, ...readTokens('.dark') } }

const toLab = ([l, c, h]: Lch): Rgb => [l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)]

const labToLinear = ([L, a, b]: Rgb): Rgb => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

const linearToLab = ([r, g, b]: Rgb): Rgb => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

const clip = (x: number) => Math.min(1, Math.max(0, x))
const toLinear = (color: Lch) => labToLinear(toLab(color)).map(clip) as Rgb

// how each kind of color vision sees linear rgb (Machado et al. 2009, full severity)
const VISION: Record<string, [Rgb, Rgb, Rgb]> = {
  normal: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritan: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
}

// OKLab distance times 100. about 2 is barely visible side by side
const distance = (a: Lch, b: Lch, vision: string) => {
  const seen = (color: Lch) => {
    const rgb = toLinear(color)
    return linearToLab(VISION[vision].map((row) => clip(row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2])) as Rgb)
  }
  const [x, y] = [seen(a), seen(b)]
  return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])
}

const luminance = (color: Lch) => {
  const [r, g, b] = toLinear(color)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: Lch, b: Lch) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const closest = (theme: Record<string, Lch>, names: string[], vision: string) => {
  let best = { distance: Number.POSITIVE_INFINITY, pair: '' }
  names.forEach((a, i) => {
    for (const b of names.slice(i + 1)) {
      const d = distance(theme[a], theme[b], vision)
      if (d < best.distance) best = { distance: d, pair: `${a} and ${b}` }
    }
  })
  return best
}

const SERIES = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `chart-series-${n}`)
// Vrbo, Airbnb, TripAdvisor, Google, Booking.com and Direct appear in any mix and any order
const PLATFORMS = SERIES.slice(0, 6)
const METRICS = ['metric-revenue', 'metric-occupancy', 'metric-profit', 'metric-tax']
const INFRASTRUCTURE = ['chart-goal', 'chart-reference', 'chart-comparison']
const HEATMAP = ['occ-low', 'occ-fair', 'occ-good', 'occ-great', 'occ-excellent']
const NEUTRALS = ['background', 'card', 'popover', 'muted', 'accent', 'secondary', 'border', 'input', 'foreground', 'muted-foreground']

const MIN_DISTANCE: Record<string, number> = { normal: 14, protan: 8, deutan: 8, tritan: 6 }
const MIN_MARK_CONTRAST = 3
const MIN_TEXT_CONTRAST = 4.5
const MIN_HEATMAP_STEP = 3
const MIN_GREY_STEP = 0.09
const GAMUT_ROUNDING = 0.002

describe.each(Object.entries(THEMES))('%s palette', (_, theme) => {
  it.each(Object.keys(VISION))('keeps any two platforms apart in %s vision', (vision) => {
    const { distance: nearest, pair } = closest(theme, PLATFORMS, vision)
    expect(nearest, pair).toBeGreaterThanOrEqual(MIN_DISTANCE[vision])
  })

  it.each(Object.keys(VISION))('keeps all eight series and revenue apart in %s vision', (vision) => {
    const { distance: nearest, pair } = closest(theme, SERIES, vision)
    expect(nearest, pair).toBeGreaterThanOrEqual(MIN_DISTANCE[vision])
    for (const name of PLATFORMS) {
      expect(distance(theme['metric-revenue'], theme[name], vision), name).toBeGreaterThanOrEqual(MIN_DISTANCE.tritan)
    }
  })

  it('draws every chart mark strongly enough on a card, in colors every screen can show', () => {
    for (const name of [...SERIES, ...METRICS, ...INFRASTRUCTURE]) {
      expect(contrast(theme[name], theme.card), name).toBeGreaterThanOrEqual(MIN_MARK_CONTRAST)
      for (const channel of labToLinear(toLab(theme[name]))) {
        expect(channel, name).toBeGreaterThan(-GAMUT_ROUNDING)
        expect(channel, name).toBeLessThan(1 + GAMUT_ROUNDING)
      }
    }
  })

  it('keeps profit apart from revenue and from costs when printed in grey', () => {
    for (const name of ['metric-revenue', 'chart-comparison']) {
      expect(Math.abs(theme['metric-profit'][0] - theme[name][0]), name).toBeGreaterThanOrEqual(MIN_GREY_STEP)
    }
  })

  it('steps the heatmap visibly from empty to full and keeps its numbers readable', () => {
    const scale = ['muted', ...HEATMAP]
    scale.slice(1).forEach((name, i) => {
      expect(distance(theme[scale[i]], theme[name], 'normal'), name).toBeGreaterThanOrEqual(MIN_HEATMAP_STEP)
      expect(contrast(theme.foreground, theme[name]), name).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST)
    })
  })

  it('keeps neutrals and reference lines free of a warm or violet cast', () => {
    for (const name of [...NEUTRALS, ...INFRASTRUCTURE]) {
      const [, chroma, hue] = theme[name]
      if (chroma > 0) expect(hue, name).toBeGreaterThanOrEqual(240)
      if (chroma > 0) expect(hue, name).toBeLessThanOrEqual(256)
      expect(chroma, name).toBeLessThanOrEqual(0.045)
    }
  })
})
