export const IMPORT_STEPS = ['properties', 'bookings', 'guests'] as const
export type ImportStep = (typeof IMPORT_STEPS)[number]

export interface ImportProgress {
  step: ImportStep
  counts: Partial<Record<ImportStep, number>>
}

type Answer<T> = { success: true; data: T } | { success: false; error: string; status?: number }
type Request = <T>(path: string, options?: RequestInit) => Promise<Answer<T>>

interface Chunk {
  bookingsCount?: number
  blocksCount?: number
  guestsCount?: number
  // where the next part starts; null means there is none
  next: string | null
}

const ATTEMPTS = 3
const FIRST_WAIT_MS = 3000
const POST = { method: 'POST' } as const

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// OwnerRez limits how fast it can be read and sometimes times out, so those answers are asked for again
const canRetry = (status = 0) => status === 429 || status >= 500

const withRetry = async <T>(ask: () => Promise<Answer<T>>, pause: typeof wait): Promise<Answer<T>> => {
  let answer = await ask()
  for (let attempt = 1; attempt < ATTEMPTS && !answer.success && canRetry(answer.status); attempt++) {
    await pause(FIRST_WAIT_MS * 2 ** (attempt - 1))
    answer = await ask()
  }
  return answer
}

const unwrap = <T>(answer: Answer<T>): T => {
  if (!answer.success) throw new Error(answer.error)
  return answer.data
}

// brings in four years of history, one part at a time, and reports the running counts.
// it throws when properties or bookings can't be read. guests and inquiries only add detail, so the import goes on without them
export const importData = async (request: Request, onProgress: (progress: ImportProgress) => void, pause = wait) => {
  const status = unwrap(await withRetry(() => request<{ needed: boolean; completed: boolean }>('/sync/status'), pause))
  if (!status.needed || status.completed) return

  const counts: ImportProgress['counts'] = {}
  const report = (step: ImportStep) => onProgress({ step, counts: { ...counts } })

  const readParts = async (path: string, onPart: (part: Chunk) => void) => {
    let next: string | null = null
    do {
      const query: string = next ? `?next=${encodeURIComponent(next)}` : ''
      const part: Chunk = unwrap(await withRetry(() => request<Chunk>(`${path}${query}`, POST), pause))
      onPart(part)
      next = part.next
    } while (next)
  }

  report('properties')
  const { propertiesCount } = unwrap(await withRetry(() => request<{ propertiesCount: number }>('/sync/properties', POST), pause))
  counts.properties = propertiesCount

  report('bookings')
  let totalBookings = 0
  let totalBlocks = 0
  await readParts('/sync/bookings', ({ bookingsCount = 0, blocksCount = 0 }) => {
    totalBookings += bookingsCount
    totalBlocks += blocksCount
    counts.bookings = totalBookings
    report('bookings')
  })

  report('guests')
  let totalGuests = 0
  await readParts('/sync/guests', ({ guestsCount = 0 }) => {
    totalGuests += guestsCount
    counts.guests = totalGuests
    report('guests')
  }).catch(() => {})
  await withRetry(() => request('/sync/inquiries', POST), pause)

  await withRetry(
    () =>
      request('/sync/complete', {
        ...POST,
        body: JSON.stringify({ totalProperties: propertiesCount, totalBookings, totalBlocks, totalGuests }),
      }),
    pause,
  )
}
