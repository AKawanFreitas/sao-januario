import { describe, expect, it } from 'vitest'
import { drag, eyePosition, initialLook, isTap } from './view'

const seat = { id: 'social-F1-L1', sector: 'social', stand: 'social', row: 1, number: 1, x: 0, y: 1.5, z: -42.4, eye: 2.7, rot: 0, along: 0 }

describe('view', () => {
  it('coloca a câmera na altura dos olhos', () => expect(eyePosition(seat)).toEqual([0, 2.7, -42.4]))
  it('começa olhando para o centro do campo', () => {
    expect(Math.abs(initialLook(seat).yaw)).toBeCloseTo(Math.PI)
    expect(initialLook(seat).pitch).toBeLessThan(0)
  })
  it('não deixa a câmera virar de cabeça para baixo', () => {
    expect(drag({ yaw: 0, pitch: 0 }, 0, 100000).pitch).toBe(1.2)
    expect(drag({ yaw: 0, pitch: 0 }, 0, -100000).pitch).toBe(-1.2)
  })
  it('separa toque de arrasto', () => {
    expect(isTap(2, 2, 100)).toBe(true)
    expect(isTap(30, 0, 100)).toBe(false)
    expect(isTap(0, 0, 900)).toBe(false)
  })
})
