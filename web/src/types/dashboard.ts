export type DateRange = {
  from: string
  to: string
}

export type Tag = {
  id: string
  name: string
  type: 'property' | 'booking' | 'payment' | 'guest' | 'custom'
  color?: string
  usageCount?: number
}

export type FilterState = {
  dateRange: DateRange
  selectedTags: Tag[]
  selectedProperties: string[]
}

export type DashboardTab = 'overview' | 'financial' | 'properties' | 'occupancy' | 'guests'
