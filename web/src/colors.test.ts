import { describe, expect, it } from 'vitest'
import { seatColor } from './colors'

// u: posição ao longo da frente (0 a 1); v: altura na arquibancada (0 frente, 1 fundo).
const at = (sector: string, length: number, rows: number) => (u: number, v: number) =>
  seatColor(sector, u * length, length, 1 + Math.round(v * (rows - 1)), rows)

describe('camarotes', () => {
  it('têm cadeiras vermelhas', () => expect(seatColor('curva_camarote', 10, 108, 3, 1)).toBe('red'))
})

describe('Social: nove blocos', () => {
  const social = at('social', 113.5, 18)
  const block = (n: number, across: number, v: number) => social((n + across) / 9, v)
  it('começa no sul com cruz vermelha sobre branco', () => {
    expect(block(0, 0.5, 0.5)).toBe('red')
    expect(block(0, 0.22, 0.75)).toBe('white')
  })
  it('alterna com um retângulo preto dentro do branco', () => {
    expect(block(1, 0.5, 0.5)).toBe('black')
    expect(block(1, 0.22, 0.5)).toBe('white')
  })
  it('separa os blocos com preto', () => expect(block(1, 0.03, 0.5)).toBe('black'))
})

describe('curva', () => {
  const curva = at('curva', 135.5, 24)
  it('tem a cruz no meio', () => {
    expect(curva(0.5, 0.52)).toBe('red')
    expect(curva(0.55, 0.52)).toBe('red')
  })
  it('é branca em volta da cruz', () => expect(curva(0.43, 0.9)).toBe('white'))
  it('é preta a oeste, com a borda em diagonal', () => {
    expect(curva(0.1, 0.5)).toBe('black')
    expect(curva(0.3, 0)).toBe('black')
    expect(curva(0.3, 1)).toBe('white')
  })
  it('tem a cunha preta só no alto do lado leste', () => {
    expect(curva(0.66, 0.9)).toBe('black')
    expect(curva(0.66, 0.2)).toBe('white')
    expect(curva(0.95, 0.5)).toBe('white')
  })
})

describe('leste', () => {
  const leste = (along: number, row: number) => seatColor('leste', along, 104.8, row, 22)
  it('é branca junto à curva e preta no sul', () => {
    expect(leste(5, 10)).toBe('white')
    expect(leste(95, 10)).toBe('black')
  })
  it('escreve VASCO: o V tem as duas pontas no alto e o vértice embaixo', () => {
    // O "V" ocupa de 16 m a 26 m; fileiras 3 a 16.
    expect(leste(17, 16)).toBe('white')
    expect(leste(25, 16)).toBe('white')
    expect(leste(21, 16)).toBe('black')
    expect(leste(21, 3)).toBe('white')
  })
})
