// one definition per metric, shown in the (?) tooltip wherever the metric appears
export const METRIC_DEFINITIONS = {
  revenue: 'Revenue from nights in the selected dates. If a stay is only partly inside the dates, only those nights count.',
  bookings: 'Bookings with at least one night in the selected dates. Canceled bookings are not included.',
  occupancy: 'The share of available nights that are booked. Nights you blocked are not counted as available.',
  adr: 'Revenue divided by booked nights.',
  guests: 'The number of different guests who stayed in the selected dates.',
  avgStay: 'The average number of nights per booking.',
  revenuePerGuest: 'Revenue divided by the number of guests.',
  netRevenue: 'Revenue after platform fees and taxes.',
  operatingProfit:
    'Revenue after platform fees, taxes, and your operating expenses. If the dates cover part of a month, its expenses count by the day.',
  costs:
    'Platform fees you pay plus your operating expenses, which count by the day for part of a month. Fees that guests pay to the platform are not included.',
  taxCollected: 'Lodging tax on bookings that arrive in the selected dates.',
  taxOwnerRemitted:
    'Tax you pay to the tax authorities yourself. This is an estimate based on the booking platform. Check it with your tax advisor.',
  taxPlatformRemitted:
    'Tax the booking platform pays for you. This is an estimate based on the booking platform. Check it with your tax advisor.',
  collected: 'Revenue from stays that have already started.',
  pending: 'Revenue from confirmed stays that have not started yet, including stays after the selected dates.',
  pipeline30: 'The full value of stays that start in the next 30 days. Filters do not change this number.',
  pipeline90: 'The full value of stays that start in the next 90 days. Filters do not change this number.',
} as const
