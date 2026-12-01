import { describe, expect, it } from 'vitest'
import { seatColor } from './colors'

const social = (along: number, row: number) => seatColor('social', along, 114, row, 18)
const curva = (along: number, row: number) => seatColor('curva', along, 150, row, 24)

describe('seatColor', () => {
  it('pinta cruzes nos blocos da Social, com divisões brancas', () => {
    expect(social(7, 9)).toBe('red')
    expect(social(1, 9)).toBe('white')
    expect(social(3, 4)).toBe('black')
  })
  it('põe uma cruz grande no meio da curva, sobre fundo branco', () => {
    expect(curva(75, 12)).toBe('red')
    expect(curva(75 + 8, 12)).toBe('red')
    expect(curva(75 + 8, 22)).toBe('white')
    expect(curva(5, 12)).toBe('black')
  })
  it('faz listras diagonais no lado leste', () => {
    expect(seatColor('leste', 1, 105, 1, 22)).toBe('white')
    expect(seatColor('leste', 7, 105, 1, 22)).toBe('black')
  })
})
