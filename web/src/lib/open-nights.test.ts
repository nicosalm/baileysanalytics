import { describe, expect, it } from 'vitest'
import { getOpenNightsLeft } from './open-nights'

const june = { from: '2027-06-01', to: '2027-06-30' }

describe('getOpenNightsLeft', () => {
  it('counts every open night when the dates are ahead', () => {
    expect(getOpenNightsLeft(90, june, new Date(2027, 4, 1))).toBe(90)
  })

  it('counts only the days left when the dates have started', () => {
    expect(getOpenNightsLeft(90, june, new Date(2027, 5, 16))).toBe(45)
  })

  it('still counts the last day', () => {
    expect(getOpenNightsLeft(90, june, new Date(2027, 5, 30, 18))).toBe(3)
  })

  it('returns nothing for past dates or a full calendar', () => {
    expect(getOpenNightsLeft(90, june, new Date(2027, 6, 1))).toBe(0)
    expect(getOpenNightsLeft(0, june, new Date(2027, 4, 1))).toBe(0)
  })
})
