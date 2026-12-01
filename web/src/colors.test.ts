import { describe, expect, it } from 'vitest'
import { seatColor } from './colors'

// u: posição ao longo da frente (0 a 1); v: altura na arquibancada (0 frente, 1 fundo).
const at = (sector: string, length: number, rows: number) => (u: number, v: number) =>
  seatColor(sector, u * length, length, 1 + Math.round(v * (rows - 1)), rows)

describe('camarotes', () => {
  it('têm cadeiras vermelhas', () => expect(seatColor('curva_camarote', 10, 108, 3, 1)).toBe('red'))
})

describe('Social como na foto: 8 blocos, CRVG e cruzes', () => {
  // Lado do campo: da esquerda para a direita, do sul para o norte.
  const ORDER = ['cruz', 'C', 'cruz', 'R', 'V', 'cruz', 'G', 'cruz']
  const social = (along: number, row: number) => seatColor('social', along, 113.5, row, 18)
  const at = (block: number, a: number, row: number) => social(((block + 0.5 + a / 2) / 8) * 113.5, row)
  /** Casa (coluna, linha de cima para baixo) de uma letra de 5 x 7, na parte de baixo do bloco (fileiras 2 a 8). */
  const cell = (block: number, col: number, line: number) => at(block, -0.4 + (0.8 * (col + 0.5)) / 5, 8 - line)

  it('tem as quatro letras, na ordem do nome do clube, entre as cruzes', () => {
    expect(ORDER.filter((b) => b !== 'cruz').join('')).toBe('CRVG')
    // C: o traço de cima é cheio e o miolo é branco.
    expect(cell(1, 2, 0)).toBe('black')
    expect(cell(1, 0, 3)).toBe('black')
    expect(cell(1, 3, 3)).toBe('white')
    // R, V e G também desenham seus traços.
    expect(cell(3, 0, 0)).toBe('black')
    expect(cell(3, 4, 6)).toBe('black') // a perna do R
    expect(cell(4, 0, 0)).toBe('black') // o braço do V
    expect(cell(4, 2, 6)).toBe('black') // a ponta do V
    expect(cell(6, 4, 3)).toBe('black') // o gancho do G
  })
  it('as letras ficam em fundo branco', () => {
    for (const block of [1, 3, 4, 6]) expect(at(block, 0.9, 5)).toBe('white')
  })
  it('os blocos de cruz têm fundo preto, cruz vermelha no meio e moldura branca', () => {
    for (const block of [0, 2, 5, 7]) {
      expect(at(block, 0, 5)).toBe('red')
      expect(at(block, 0.65, 3)).toBe('black')
      expect(at(block, 0.95, 5)).toBe('white')
    }
  })
  it('a parte de cima é escura, com faixas brancas entre os blocos', () => {
    expect(at(2, 0, 14)).toBe('black')
    expect(at(2, 0.95, 14)).toBe('white')
  })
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
