import { armHalfWidth } from './cross'
import { filled } from './letters'

export type SeatTone = 'black' | 'white' | 'red'

/** Cruz pátea em coordenadas de -1 a 1, com a mesma forma da cruz desenhada na intro. */
function cross(a: number, b: number): boolean {
  const arm = (long: number, short: number) => long <= 1 && short <= armHalfWidth(long)
  return arm(Math.abs(a), Math.abs(b)) || arm(Math.abs(b), Math.abs(a))
}

/** Blocos da frente da Social, do sul para o norte, como na foto: CRVG entre as cruzes. */
const SOCIAL_BLOCKS = ['cruz', 'C', 'cruz', 'R', 'V', 'cruz', 'G', 'cruz']
const BLOCK_WIDTH_M = 14.19
const LOWER_TIER = 0.5 // até a metade das fileiras é a parte de baixo
const LOWER_DEPTH_M = 7.2

function social(u: number, v: number): SeatTone {
  const position = Math.min(u * SOCIAL_BLOCKS.length, SOCIAL_BLOCKS.length - 0.001)
  const block = Math.floor(position)
  const a = (position - block - 0.5) * 2 // -1 a 1 ao longo do bloco
  if (v > LOWER_TIER) return Math.abs(a) > 0.82 ? 'white' : 'black' // parte de cima: escura, com faixas brancas
  const lower = v / LOWER_TIER
  const kind = SOCIAL_BLOCKS[block]
  if (kind === 'cruz') {
    if (Math.abs(a) > 0.88 || lower < 0.06 || lower > 0.94) return 'white' // moldura
    // Em metros, para a cruz ficar quadrada.
    return cross((a * BLOCK_WIDTH_M) / 2 / 3.2, ((lower - 0.5) * LOWER_DEPTH_M) / 3.2) ? 'red' : 'black'
  }
  // Letra preta em fundo branco, centrada no bloco.
  const col = Math.floor(((a + 0.4) / 0.8) * 5)
  const line = Math.floor(((0.9 - lower) / 0.8) * 7)
  return filled(kind, col, line) && a > -0.4 && a < 0.4 && lower > 0.1 && lower < 0.9 ? 'black' : 'white'
}

function curve(u: number, v: number, along: number, length: number): SeatTone {
  if (cross((along - length / 2) / 9, (v - 0.52) / 0.45)) return 'red'
  if (u < 0.38 - 0.14 * v) return 'black'
  const wedge = u > 0.58 + 0.08 * (1 - v) && v > 0.5 + (u - 0.62) * 1.4
  return wedge ? 'black' : 'white'
}

/** "VASCO" no lado leste; `along` cresce do norte para o sul, como na leitura a partir da Social. */
const WORD = ['V', 'A', 'S', 'C', 'O']

function east(along: number, row: number): SeatTone {
  if (along < 13) return 'white'
  const x = (along - 16) / 13
  const letter = Math.floor(x)
  const y = Math.floor((16 - row) / 2)
  if (x < 0 || letter >= WORD.length || y < 0 || y > 6) return 'black'
  const column = Math.floor((x - letter) * 6.5)
  return filled(WORD[letter], column, y) ? 'white' : 'black'
}

/** Desenhos copiados da foto aérea. `along` é a posição em metros ao longo da frente do setor. */
export function seatColor(sector: string, along: number, length: number, row: number, rows: number): SeatTone {
  if (sector.endsWith('_camarote')) return 'red'
  const u = along / length
  const v = rows > 1 ? (row - 1) / (rows - 1) : 0
  if (sector === 'curva') return curve(u, v, along, length)
  if (sector === 'leste') return east(along, row)
  return social(u, v)
}
