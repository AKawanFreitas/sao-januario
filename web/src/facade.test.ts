import { describe, expect, it } from 'vitest'
import { assemble, facadeStrokes, FLAG_COLORS, PALETTE, VIEW } from './facade'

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

describe('cores da fachada', () => {
  const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
  it('usa o creme da parede, o branco das molduras e o azul dos azulejos', () => {
    const [r, g, b] = hex(PALETTE.wall)
    expect(r).toBeGreaterThan(g)
    expect(g).toBeGreaterThan(b)
    const [, , blue] = hex(PALETTE.tile)
    expect(blue).toBeGreaterThan(hex(PALETTE.tile)[0] * 2)
  })
  it('não tem vermelho em nenhuma cor', () => {
    for (const color of Object.values(PALETTE)) {
      const [r, g, b] = hex(color)
      expect(r > g * 1.35 && r > b * 1.8, color).toBe(false)
    }
  })
  it('pinta as paredes, os vidros e o painel de azulejos com formas fechadas', () => {
    const filled = facadeStrokes().filter((s) => s.fill)
    const kinds = new Set(filled.map((s) => s.fill))
    for (const kind of ['parede', 'vidro', 'azulejo']) expect(kinds.has(kind as never)).toBe(true)
    for (const { d } of filled) expect(d.endsWith('Z'), d).toBe(true)
  })
  it('traz o brasão sobre o painel de azulejos, com escudo, navio e cruz', () => {
    const crest = facadeStrokes().filter((s) => s.part === 'brasao')
    expect(crest.length).toBeGreaterThanOrEqual(6)
    expect(crest.some((s) => s.fill === 'preto')).toBe(true)
    expect(crest.some((s) => s.fill === 'rubro')).toBe(true)
    // Fica sobre o painel (x de 475 a 581, y de 168 a 330).
    for (const { d } of crest) {
      const values = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
      values.forEach((v, i) => (i % 2 === 0 ? expect(v).toBeGreaterThan(470) : expect(v).toBeGreaterThan(160)))
      values.forEach((v, i) => (i % 2 === 0 ? expect(v).toBeLessThan(586) : expect(v).toBeLessThan(335)))
    }
  })
  it('desenha as três bandeiras com as cores de verdade', () => {
    const flags = facadeStrokes().filter((s) => s.part === 'bandeira' && s.fill)
    const kinds = new Set(flags.map((s) => s.fill))
    for (const kind of ['verde', 'ouro', 'mar', 'rubro', 'preto', 'branco']) expect(kinds.has(kind as never)).toBe(true)
    expect(Object.keys(FLAG_COLORS).sort()).toEqual(['branco', 'mar', 'ouro', 'preto', 'rubro', 'verde'])
  })
  it('desenha as formas pintadas antes das linhas, para as linhas ficarem por cima', () => {
    const strokes = facadeStrokes()
    const lastFill = strokes.map((s) => !!s.fill).lastIndexOf(true)
    const firstLine = strokes.findIndex((s) => !s.fill)
    expect(lastFill).toBeLessThan(firstLine)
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
