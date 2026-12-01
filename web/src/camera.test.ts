import { describe, expect, it } from 'vitest'
import { ease, fovFor, nearestSeat, neighbor } from './camera'
import type { Seat } from './seats'

const horizontal = (vertical: number, aspect: number) =>
  (2 * Math.atan(Math.tan((vertical * Math.PI) / 360) * aspect) * 180) / Math.PI

const seat = (row: number, number: number, along: number): Seat =>
  ({ id: `a-F${row}-L${number}`, sector: 'a', stand: 'a', row, number, along, x: 0, y: 0, z: 0, eye: 1, rot: 0 })
const seats = [seat(1, 1, 0), seat(1, 2, 1), seat(2, 1, 0.1), seat(2, 2, 0.8)]

describe('camera', () => {
  it('limita a abertura horizontal em tela larga, para não distorcer', () =>
    expect(horizontal(fovFor('seat', 2), 2)).toBeCloseTo(75))
  it('limita a abertura vertical em tela alta', () => expect(fovFor('seat', 0.4)).toBe(70))
  it('começa e termina o voo parado', () => {
    expect([ease(0), ease(0.5), ease(1), ease(2)]).toEqual([0, 0.5, 1, 1])
  })
  it('vai para o lugar ao lado e para a fileira de cima', () => {
    expect(neighbor(seats, seats[0], 0, 1)?.id).toBe('a-F1-L2')
    expect(neighbor(seats, seats[1], 1, 0)?.id).toBe('a-F2-L2')
    expect(neighbor(seats, seats[0], -1, 0)).toBeUndefined()
  })
})

describe('nearestSeat', () => {
  const at = (x: number, z: number, number: number): Seat => ({ ...seat(1, number, 0), x, z })
  const list = [at(0, 0, 1), at(0.6, 0, 2)]
  it('escolhe o lugar mais perto do ponto tocado', () => expect(nearestSeat(list, { x: 0.5, y: 0.2, z: 0.3 })).toBe(1))
  it('ignora toques longe de qualquer lugar', () => expect(nearestSeat(list, { x: 5, y: 0, z: 0 })).toBeUndefined())
})
