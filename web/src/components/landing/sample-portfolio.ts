// the demo account's Peak Season 2026, so the preview and the demo show the same business.
// figures for several properties are added up from these, never stored
export const SEASON = 'April 25 to November 3, 2026'
export const MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'] as const

interface SampleProperty {
  id: string
  name: string
  revenueByMonth: readonly number[]
  bookedNights: number
  availableNights: number
  operatingProfit: number
}

export const PROPERTIES: readonly SampleProperty[] = [
  {
    id: 'eagle-bluff',
    name: 'Eagle Bluff House',
    revenueByMonth: [1348, 7937, 20740, 14512, 19181, 8689, 10071, 0],
    bookedNights: 115,
    availableNights: 193,
    operatingProfit: 63_100,
  },
  {
    id: 'bayview',
    name: 'Bayview Lodge',
    revenueByMonth: [0, 2698, 14925, 15844, 17484, 4741, 6947, 0],
    bookedNights: 91,
    availableNights: 187,
    operatingProfit: 47_800,
  },
  {
    id: 'sunset-ridge',
    name: 'Sunset Ridge Cabin',
    revenueByMonth: [0, 5970, 13826, 19739, 7889, 6960, 4132, 0],
    bookedNights: 98,
    availableNights: 193,
    operatingProfit: 45_100,
  },
  {
    id: 'harbor-light',
    name: 'Harbor Light Cottage',
    revenueByMonth: [0, 2647, 12880, 15133, 15086, 5910, 2438, 0],
    bookedNights: 101,
    availableNights: 193,
    operatingProfit: 42_300,
  },
  {
    id: 'cherry-lane',
    name: 'Cherry Lane Bungalow',
    revenueByMonth: [0, 3163, 14364, 12941, 13202, 7335, 1359, 733],
    bookedNights: 100,
    availableNights: 193,
    operatingProfit: 42_100,
  },
  {
    id: 'northwoods',
    name: 'Northwoods Retreat',
    revenueByMonth: [1180, 2545, 11864, 9870, 10523, 7378, 1764, 389],
    bookedNights: 80,
    availableNights: 193,
    operatingProfit: 33_800,
  },
]

export function summarize(properties: readonly SampleProperty[]) {
  const sum = (pick: (p: SampleProperty) => number) => properties.reduce((total, p) => total + pick(p), 0)
  const revenueByMonth = MONTHS.map((_, month) => sum((p) => p.revenueByMonth[month]))
  return {
    revenue: revenueByMonth.reduce((a, b) => a + b, 0),
    occupancy: (sum((p) => p.bookedNights) / sum((p) => p.availableNights)) * 100,
    operatingProfit: sum((p) => p.operatingProfit),
    revenueByMonth,
  }
}
