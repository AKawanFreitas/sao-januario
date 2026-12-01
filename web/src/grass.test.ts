import { describe, expect, it } from 'vitest'
import { grassColor } from './grass'

const pitch = { length: 104, width: 68 }
const brightness = ([r, g, b]: number[]) => r + g + b
// Média de uma pequena área, para o ruído não decidir o resultado.
const area = (x: number, z: number) => {
  let sum = 0
  for (let i = 0; i < 100; i++) sum += brightness(grassColor(x + (i % 10) * 0.2, z + Math.floor(i / 10) * 0.2, pitch))
  return sum / 100
}

describe('grassColor', () => {
  it('é sempre verde', () => {
    const [r, g, b] = grassColor(10, 10, pitch)
    expect(g).toBeGreaterThan(r)
    expect(g).toBeGreaterThan(b)
  })
  it('alterna faixas de corte ao longo do campo', () =>
    expect(Math.abs(area(-49, 20) - area(-43.5, 20))).toBeGreaterThan(8))
  it('desgasta a boca do gol', () => expect(grassColor(50.5, 0, pitch)[0]).toBeGreaterThan(grassColor(20, 20, pitch)[0]))
  it('repete o mesmo ponto igual', () => expect(grassColor(3, 4, pitch)).toEqual(grassColor(3, 4, pitch)))
})
