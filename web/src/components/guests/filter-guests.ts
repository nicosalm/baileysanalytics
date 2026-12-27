import type { GuestListItem } from '@/types/api'

export type GuestKind = 'all' | 'repeat' | 'new' | 'top'
export type StayCount = 'any' | '1' | '2-3' | '4+'

export interface GuestFilters {
  kind: GuestKind
  stays: StayCount
  search: string
  // the first of the chosen dates; a guest whose first visit is on or after it is new
  from: string
}

const TOP_SHARE = 0.2

const STAY_RANGES: Record<StayCount, [min: number, max: number]> = {
  any: [0, Number.POSITIVE_INFINITY],
  '1': [1, 1],
  '2-3': [2, 3],
  '4+': [4, Number.POSITIVE_INFINITY],
}

const spent = (guest: GuestListItem) => guest.periodSpent || guest.totalSpent

const ofKind = (guests: GuestListItem[], kind: GuestKind, from: string) => {
  if (kind === 'repeat') return guests.filter((guest) => guest.isRepeat)
  if (kind === 'new') return guests.filter((guest) => guest.firstVisit >= from)
  if (kind === 'all') return guests
  const least = guests.map(spent).sort((a, b) => b - a)[Math.floor(guests.length * TOP_SHARE)]
  return guests.filter((guest) => spent(guest) >= least)
}

// the kind is worked out from every guest first, so a search never changes who is in the top 20%
export const filterGuests = (guests: GuestListItem[], { kind, stays, search, from }: GuestFilters) => {
  const [min, max] = STAY_RANGES[stays]
  const needle = search.trim().toLowerCase()
  return ofKind(guests, kind, from).filter(
    ({ bookingCount, name, email }) =>
      bookingCount >= min &&
      bookingCount <= max &&
      (!needle || name?.toLowerCase().includes(needle) || email?.toLowerCase().includes(needle)),
  )
}
