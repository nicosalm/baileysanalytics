import { describe, expect, it } from 'vitest'

// text customers read: the app and site, emails, and the plan features
const SOURCES = import.meta.glob<string>(
  [
    '../**/*.{ts,tsx}',
    '../../../api/src/services/*.ts',
    '../../../packages/constants/src/*.ts',
    '!../**/*.test.ts',
    '!../../../api/src/services/*.test.ts',
    '!../types/database.types.ts',
    '!../pages/{Branding,Admin}.tsx',
    '!../components/admin/**',
  ],
  { query: '?raw', import: 'default', eager: true },
)

// one name per thing, in words an owner would use
const RETIRED_TERMS: [RegExp, string][] = [
  [/\bRevPA[NR]\b/, 'Revenue per available night'],
  [/\bADR\b/, 'Average nightly rate'],
  [/\b(Total|Gross) [Rr]evenue\b/, 'Revenue'],
  [/\bhost (service )?fees?\b/i, 'Platform fees'],
  [/\bSellable\b|owner-blocked/, 'Available nights, blocked by you'],
  [/\bRemits?\b|\bRemitted\b/, 'Paid by you, Paid by platforms'],
  [/\bCancelled\b/, 'Canceled'],
  [/\(est\.\)/, '(estimate)'],
  [/\bAvg\b/, 'Average'],
  [/[Rr]e-sync/, 'Sync all data'],
  [/\bP&L\b/, 'Profit and loss'],
  [/\bsuccessful(ly)?\b/i, 'what happened, as in "Expenses saved"'],
  [/Something went wrong|unexpected error|Component error/i, 'what did not load'],
  [/\bFailed to\b/, 'what did not happen, as in "The season wasn\'t saved"'],
  [/[a-z] · [a-zA-Z]/, 'a comma or a full sentence'],
  [/—(?=[^'"`]*[a-z])/, 'a comma or a full sentence'],
]

// comments and identifiers are for developers; only quoted strings and text between tags reach customers
const visibleText = (source: string) => {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/(^|\s)\/\/.*$/gm, '')
  return code.split('\n').map((line) => {
    if (/console\.|new \w*Error\(/.test(line)) return ''
    const strings = line.match(/'[^']*'|"[^"]*"|`[^`]*`/g)?.filter((s) => /\s|^.[A-Z]/.test(s) && !/^['"`][./@]/.test(s)) ?? []
    const isProse = !/[;={]|=>|^\s*(import|export|const|type)\b/.test(line)
    return [...strings, ...(line.match(/>[^<>{}]+</g) ?? []), ...(isProse ? [line] : [])].join('\n')
  })
}

describe('customer-facing language', () => {
  it('uses one plain name for each thing', () => {
    const found = Object.entries(SOURCES).flatMap(([file, source]) =>
      visibleText(source).flatMap((text, i) =>
        RETIRED_TERMS.filter(([term]) => term.test(text)).map(([term, instead]) => `${file}:${i + 1} matches ${term}, use "${instead}"`),
      ),
    )
    expect(Object.keys(SOURCES).length).toBeGreaterThan(100)
    expect(found).toEqual([])
  })
})
