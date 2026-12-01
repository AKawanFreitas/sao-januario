import { describe, expect, it } from 'vitest'
import { assemble, facadeStrokes, shouldShowIntro, VIEW } from './intro'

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
})

describe('montagem pelos lados', () => {
  const strokes = facadeStrokes()
  const pieces = assemble(strokes)
  const left = pieces.filter((p) => p.side === -1)
  const right = pieces.filter((p) => p.side === 1)
  const delayOf = (side: -1 | 1, d: string) => pieces.find((p) => p.side === side && p.d === d)!.delay

  it('cada traço tem a metade que vem da esquerda e a que vem da direita', () => {
    expect(left).toHaveLength(strokes.length)
    expect(right).toHaveLength(strokes.length)
  })
  it('as pontas chegam antes do meio, dos dois lados', () => {
    const outerLeft = strokes.find((s) => s.d.startsWith('M95 745'))!.d
    const outerRight = strokes.find((s) => s.d.startsWith('M961 745'))!.d
    const axis = strokes.find((s) => s.part === 'azulejo')!.d
    expect(delayOf(-1, outerLeft)).toBeLessThan(delayOf(-1, axis))
    expect(delayOf(1, outerRight)).toBeLessThan(delayOf(1, axis))
  })
  it('os dois lados andam juntos', () =>
    expect(Math.max(...left.map((p) => p.delay))).toBeCloseTo(Math.max(...right.map((p) => p.delay)), 1))
  it('termina em poucos segundos', () => expect(Math.max(...pieces.map((p) => p.delay))).toBeLessThanOrEqual(2))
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
