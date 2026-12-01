import { describe, expect, it } from 'vitest'
import { armHalfWidth, crossPath, PATEE } from './cross'

const points = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
const key = (x: number, y: number) => `${x.toFixed(3)},${y.toFixed(3)}`

describe('cruz pátea', () => {
  it('tem quatro braços iguais: o desenho se repete girado a cada 90 graus', () => {
    const set = new Set(PATEE.map(([x, y]) => key(x, y)))
    for (const [x, y] of PATEE) expect(set.has(key(-y, x))).toBe(true)
  })
  it('as pontas dos braços ficam a uma unidade do centro', () => {
    const reach = Math.max(...PATEE.flatMap(([x, y]) => [Math.abs(x), Math.abs(y)]))
    expect(reach).toBe(1)
  })
  it('as pontas são retas, sem o recorte em V da cruz de malta', () => {
    // Cada braço termina em dois cantos na mesma linha, e nenhum ponto da borda entra no meio da ponta.
    const top = PATEE.filter(([, y]) => y === -1)
    expect(top).toHaveLength(2)
    expect(top[0][0]).toBe(-top[1][0])
    expect(PATEE.some(([x, y]) => x === 0 && y !== 0)).toBe(false)
  })
  it('a cintura é estreita e a ponta quase tão larga quanto metade do quadrado', () => {
    const waist = Math.min(...PATEE.filter(([, y]) => y < 0 && y > -0.2).map(([x]) => Math.abs(x)))
    const tip = Math.max(...PATEE.filter(([, y]) => y === -1).map(([x]) => Math.abs(x)))
    expect(waist).toBeCloseTo(0.12, 2)
    expect(tip).toBeGreaterThan(0.4)
    expect(tip).toBeLessThan(0.55)
    expect(armHalfWidth(0)).toBeCloseTo(waist, 2)
    expect(armHalfWidth(1)).toBeCloseTo(tip, 2)
  })
  it('os lados são bem côncavos: perto do centro o braço continua fino e abre quase todo na ponta', () => {
    // Todo ponto do lado fica do lado do eixo em relação à reta entre a cintura e a ponta.
    const side = PATEE.filter(([x, y]) => x > 0 && y < 0 && -y > x).sort((a, b) => b[1] - a[1])
    const [waistPoint, tipPoint] = [side[0], side[side.length - 1]]
    for (const [x, y] of side.slice(1, -1)) {
      const straight = waistPoint[0] + ((y - waistPoint[1]) / (tipPoint[1] - waistPoint[1])) * (tipPoint[0] - waistPoint[0])
      expect(x).toBeLessThan(straight)
    }
    // No meio do braço a largura ainda é bem menor que metade da da ponta.
    expect(armHalfWidth(0.5)).toBeLessThan(armHalfWidth(1) / 1.6)
  })
  it('vira um caminho fechado na posição e no tamanho pedidos', () => {
    const d = crossPath(100, 50, 20)
    expect(d.startsWith('M')).toBe(true)
    expect(d.endsWith('Z')).toBe(true)
    const values = points(d)
    const xs = values.filter((_, i) => i % 2 === 0)
    const ys = values.filter((_, i) => i % 2 === 1)
    expect(Math.min(...xs)).toBeCloseTo(80)
    expect(Math.max(...xs)).toBeCloseTo(120)
    expect(Math.min(...ys)).toBeCloseTo(30)
    expect(Math.max(...ys)).toBeCloseTo(70)
  })
})
