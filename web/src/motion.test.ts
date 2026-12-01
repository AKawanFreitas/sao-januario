import { describe, expect, it } from 'vitest'
import { damp, flightLift, flightMs, glide } from './motion'

describe('damp', () => {
  it('dá o mesmo resultado a 30 ou 60 quadros por segundo', () => {
    const at60 = damp(damp(0, 10, 1 / 60), 10, 1 / 60)
    expect(damp(0, 10, 1 / 30)).toBeCloseTo(at60, 6)
  })
  it('chega no alvo sem passar', () => {
    expect(damp(0, 10, 1)).toBeGreaterThan(9.9)
    expect(damp(0, 10, 10)).toBeLessThanOrEqual(10)
  })
})

describe('voo', () => {
  it('é curto para perto e tem teto para longe', () => {
    expect(flightMs(0)).toBe(350)
    expect(flightMs(1000)).toBe(1100)
    expect(flightMs(50)).toBeGreaterThan(flightMs(10))
  })
  it('sobe no meio só em voos longos, para não atravessar o estádio', () => {
    expect(flightLift(3, 0.5)).toBe(0)
    expect(flightLift(100, 0.5)).toBeGreaterThan(8)
    expect(flightLift(100, 0)).toBeCloseTo(0)
    expect(flightLift(100, 1)).toBeCloseTo(0)
  })
})

describe('glide', () => {
  it('perde velocidade até parar', () => {
    expect(Math.abs(glide(2, 0.1))).toBeLessThan(2)
    expect(glide(2, 2)).toBe(0)
  })
})
