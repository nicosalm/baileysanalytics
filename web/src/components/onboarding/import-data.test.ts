import { describe, expect, it } from 'vitest'
import { importData, type ImportProgress } from './import-data'

const ok = (data: unknown) => ({ success: true, data })
const fail = (status: number) => ({ success: false, error: 'Bad Gateway', status })

// answers each path with the next item of its list, repeating the last one
const server = (answers: Record<string, unknown[]>) => {
  const asked: string[] = []
  const request = async (path: string) => {
    asked.push(path)
    const list = answers[path.split('?')[0]] ?? [ok({})]
    return list.length > 1 ? list.shift() : list[0]
  }
  return { asked, request: request as never }
}

const run = async (answers: Record<string, unknown[]>) => {
  const { asked, request } = server({ '/sync/status': [ok({ needed: true, completed: false })], ...answers })
  const seen: ImportProgress[] = []
  const pauses: number[] = []
  const finished = await importData(
    request,
    (progress) => seen.push(progress),
    async (ms) => {
      pauses.push(ms)
    },
  ).then(
    () => true,
    () => false,
  )
  return { asked, seen, pauses, finished }
}

const properties = [ok({ propertiesCount: 6 })]
const guests = [ok({ guestsCount: 830, next: null })]

describe('importData', () => {
  it('reads every part and adds up the counts', async () => {
    const { asked, seen, finished } = await run({
      '/sync/properties': properties,
      '/sync/bookings': [ok({ bookingsCount: 1000, blocksCount: 40, next: 'c:2' }), ok({ bookingsCount: 240, blocksCount: 3, next: null })],
      '/sync/guests': guests,
    })
    expect(finished).toBe(true)
    expect(asked).toEqual([
      '/sync/status',
      '/sync/properties',
      '/sync/bookings',
      '/sync/bookings?next=c%3A2',
      '/sync/guests',
      '/sync/inquiries',
      '/sync/complete',
    ])
    expect(seen.map(({ step, counts }) => [step, counts.bookings])).toEqual([
      ['properties', undefined],
      ['bookings', undefined],
      ['bookings', 1000],
      ['bookings', 1240],
      ['guests', 1240],
      ['guests', 1240],
    ])
    expect(seen[seen.length - 1].counts).toEqual({ properties: 6, bookings: 1240, guests: 830 })
  })

  it('waits longer each time OwnerRez is busy, then stops', async () => {
    const { pauses, finished } = await run({ '/sync/properties': properties, '/sync/bookings': [fail(503)] })
    expect(pauses).toEqual([3000, 6000])
    expect(finished).toBe(false)
  })

  it('stops at once when asking again would not help', async () => {
    const { pauses, finished, asked } = await run({ '/sync/properties': [fail(401)] })
    expect(pauses).toEqual([])
    expect(finished).toBe(false)
    expect(asked).not.toContain('/sync/bookings')
  })

  it('finishes without guests when only they fail', async () => {
    const { finished, asked } = await run({
      '/sync/properties': properties,
      '/sync/bookings': [ok({ bookingsCount: 12, blocksCount: 0, next: null })],
      '/sync/guests': [fail(400)],
    })
    expect(finished).toBe(true)
    expect(asked[asked.length - 1]).toBe('/sync/complete')
  })

  it('does nothing when the data is already here', async () => {
    const { asked, finished } = await run({ '/sync/status': [ok({ needed: false, completed: true })] })
    expect(asked).toEqual(['/sync/status'])
    expect(finished).toBe(true)
  })
})
