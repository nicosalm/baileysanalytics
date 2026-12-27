export interface SameDatesStay {
  id: string
  // left out of answers cached before the server sent it
  guestId?: string
  guestName: string
  propertyName: string
  arrival: string
  departure: string
  amount: number
}

export interface SameDatesYear {
  year: number
  bookings: SameDatesStay[]
  totalRevenue: number
}

export interface ReturningGuest {
  key: string
  guestId?: string
  name: string
  years: number[]
}

// guests with a stay in more than one of the years, most years first. two guests who share a name stay apart
export const findReturningGuests = (results: SameDatesYear[]): ReturningGuest[] => {
  const guests = new Map<string, ReturningGuest>()
  for (const { year, bookings } of results) {
    for (const { guestId, guestName } of bookings) {
      const key = guestId ?? guestName
      const guest = guests.get(key) ?? { key, guestId, name: guestName, years: [] }
      if (!guest.years.includes(year)) guest.years.push(year)
      guests.set(key, guest)
    }
  }
  return [...guests.values()]
    .filter(({ years }) => years.length > 1)
    .map((guest) => ({ ...guest, years: guest.years.sort((a, b) => a - b) }))
    .sort((a, b) => b.years.length - a.years.length || a.name.localeCompare(b.name))
}
