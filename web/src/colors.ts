import { armHalfWidth } from './cross'

export type SeatTone = 'black' | 'white' | 'red'

/** Cruz pátea em coordenadas de -1 a 1, com a mesma forma da cruz desenhada na intro. */
function cross(a: number, b: number): boolean {
  const arm = (long: number, short: number) => long <= 1 && short <= armHalfWidth(long)
  return arm(Math.abs(a), Math.abs(b)) || arm(Math.abs(b), Math.abs(a))
}

/** Nove blocos: cruz vermelha e retângulo preto se alternam, do sul para o norte. */
function social(u: number, v: number): SeatTone {
  const position = Math.min(u * 9, 8.999)
  const block = Math.floor(position)
  const a = (position - block - 0.5) / 0.38
  const b = (v - 0.5) / 0.38
  if (Math.abs(a) > 1 || Math.abs(b) > 1) return 'black'
  if (block % 2 === 0) return cross(a / 0.85, b / 0.85) ? 'red' : 'white'
  return Math.abs(a) < 0.45 && Math.abs(b) < 0.45 ? 'black' : 'white'
}

function curve(u: number, v: number, along: number, length: number): SeatTone {
  if (cross((along - length / 2) / 9, (v - 0.52) / 0.45)) return 'red'
  if (u < 0.38 - 0.14 * v) return 'black'
  const wedge = u > 0.58 + 0.08 * (1 - v) && v > 0.5 + (u - 0.62) * 1.4
  return wedge ? 'black' : 'white'
}

// Letras em grade de 5 x 7, de cima para baixo.
const LETTERS = [
  ['10001', '10001', '10001', '10001', '01010', '01010', '00100'], // V
  ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], // A
  ['11111', '10000', '10000', '11111', '00001', '00001', '11111'], // S
  ['11111', '10000', '10000', '10000', '10000', '10000', '11111'], // C
  ['11111', '10001', '10001', '10001', '10001', '10001', '11111'], // O
]

/** "VASCO" no lado leste; `along` cresce do norte para o sul, como na leitura a partir da Social. */
function east(along: number, row: number): SeatTone {
  if (along < 13) return 'white'
  const x = (along - 16) / 13
  const letter = Math.floor(x)
  const y = Math.floor((16 - row) / 2)
  if (x < 0 || letter >= LETTERS.length || y < 0 || y > 6) return 'black'
  const column = Math.floor((x - letter) * 6.5)
  return LETTERS[letter][y][column] === '1' ? 'white' : 'black'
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
