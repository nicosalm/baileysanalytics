export interface GuestSpendInput {
  grossRevenue: number
  guestFees: number
  taxes: number
  fees: number
  discounts: number
  cleaningAndLinens: number
  petFees: number
  creditCardFees: number
  otherSurcharges: number
}

// splits what guests paid into rows that add up to the total once the discount is taken off
export const splitGuestSpend = (input: GuestSpendInput) => {
  const { grossRevenue, guestFees, taxes, fees, cleaningAndLinens, petFees, creditCardFees, otherSurcharges } = input
  // discounts are recorded as negative charges; the size is what matters here, whichever sign arrives
  const discount = Math.abs(input.discounts)
  const rent = grossRevenue + discount - taxes - fees - cleaningAndLinens - petFees - creditCardFees - otherSurcharges
  const charged = grossRevenue + discount + guestFees

  const segments = [
    { name: 'Rent', value: rent },
    { name: 'Taxes', value: taxes },
    { name: 'Cleaning and linens', value: cleaningAndLinens },
    { name: 'Pet fees', value: petFees },
    { name: 'Credit card fees', value: creditCardFees },
    { name: 'Platform fees', value: fees },
    { name: 'Guest fees (estimate)', value: guestFees },
    { name: 'Other', value: otherSurcharges },
  ]
    .filter((segment) => segment.value > 0)
    .sort((a, b) => b.value - a.value)
    .map((segment) => ({ ...segment, percentage: charged > 0 ? (segment.value / charged) * 100 : 0 }))

  return { segments, discount, total: grossRevenue + guestFees }
}
