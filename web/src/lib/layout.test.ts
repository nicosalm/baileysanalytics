import { describe, expect, it } from 'vitest'

const SOURCES = import.meta.glob<string>(
  ['../components/**/*.tsx', '../pages/**/*.tsx', '!../components/ui/**', '!../pages/Branding.tsx'],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
)

const classStrings = (source: string) => source.match(/(["'`])(?:(?!\1)[^\n])*\1/g) ?? []
const has = (classes: string, ...names: string[]) => names.every((name) => classes.split(/[\s"'`]+/).includes(name))

const findOffenders = (isOffender: (classes: string) => boolean) =>
  Object.entries(SOURCES).flatMap(([file, source]) =>
    classStrings(source)
      .filter(isOffender)
      .map((classes) => `${file}: ${classes}`),
  )

describe('shared styles', () => {
  it('draws every card from lib/layout, so frames and edges match on every page', () => {
    // a tooltip floats on shadow-lg and is not a card
    expect(findOffenders((classes) => has(classes, 'bg-card', 'rounded-lg', 'border') && !has(classes, 'shadow-lg'))).toEqual([])
  })

  it('draws every filled button from components/ui/button, so each looks and presses the same', () => {
    // small marks such as step numbers and checkboxes are filled too, but have no height or padding of a button
    const isButtonSized = (classes: string) => /(?<![\w-])(?:h-(?:8|9|10|11|12)|px-(?:3|4|5|6))(?![\w.])/.test(classes)
    expect(findOffenders((classes) => has(classes, 'bg-primary', 'text-primary-foreground') && isButtonSized(classes))).toEqual([])
  })

  it('shows one loading symbol everywhere', () => {
    const offenders = Object.keys(SOURCES).filter((file) => !file.endsWith('/Spinner.tsx') && /Loader2|animate-spin/.test(SOURCES[file]))
    expect(offenders).toEqual([])
  })

  it('draws every dot from components/Dot, so tags, platforms, statuses and chart keys are marked at one size', () => {
    // a small square with rounded-sm corners comes out as a circle too
    const isDot = (classes: string) =>
      /(?<![\w-])(?:size-[123](?:\.5)?|w-[123](?:\.5)? h-[23](?:\.5)?|h-[23](?:\.5)? w-[123](?:\.5)?)(?![\w.])/.test(classes) &&
      (has(classes, 'rounded-full') || has(classes, 'rounded-sm'))
    expect(findOffenders((classes) => isDot(classes)).filter((o) => !o.includes('/Dot.tsx'))).toEqual([])
  })
})
