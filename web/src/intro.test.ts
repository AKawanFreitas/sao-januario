import { describe, expect, it } from 'vitest'
import { facadeStrokes, shouldShowIntro, VIEW } from './intro'

const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)

describe('desenho da fachada', () => {
  const strokes = facadeStrokes()
  it('tem traços suficientes para reconhecer o prédio', () => expect(strokes.length).toBeGreaterThan(40))
  it('cabe no quadro', () => {
    for (const { d } of strokes) {
      const values = numbers(d)
      values.forEach((v, i) => expect(v).toBeLessThanOrEqual(i % 2 === 0 ? VIEW.width : VIEW.height))
      values.forEach((v) => expect(v).toBeGreaterThanOrEqual(0))
    }
  })
  it('é desenhado de baixo para cima: o chão primeiro, as bandeiras por último', () => {
    const delays = strokes.map((s) => s.delay)
    expect(delays[0]).toBe(0)
    expect(Math.max(...delays)).toBeLessThanOrEqual(2.6)
    expect(strokes.at(-1)!.part).toBe('bandeira')
  })
})

describe('quando mostrar a intro', () => {
  it('aparece na primeira entrada pela página inicial', () => {
    expect(shouldShowIntro('', false)).toBe(true)
    expect(shouldShowIntro('#/', false)).toBe(true)
  })
  it('não atrapalha quem abre o endereço de um lugar nem quem já entrou', () => {
    expect(shouldShowIntro('#/lugar/vip-F1-L1', false)).toBe(false)
    expect(shouldShowIntro('', true)).toBe(false)
  })
})
