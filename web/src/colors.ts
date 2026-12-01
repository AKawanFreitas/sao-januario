export type SeatTone = 'black' | 'white' | 'red'

const BLOCK = 14

/** Padrões aproximados da foto aérea. `along` é a posição em metros ao longo da frente do setor. */
export function seatColor(sector: string, along: number, length: number, row: number, rows: number): SeatTone {
  if (sector === 'curva') {
    const dx = Math.abs(along - length / 2)
    const dy = Math.abs(row - rows / 2) * 0.8
    const size = 9
    const arm = (long: number, short: number) => long <= size && short <= 1.2 + 0.5 * long
    if (arm(dx, dy) || arm(dy, dx)) return 'red'
    return dx <= 30 ? 'white' : 'black'
  }
  if (sector === 'leste') return (along + row * 1.5) % 12 < 4 ? 'white' : 'black'
  const inBlock = along % BLOCK
  if (inBlock < 1.4 || inBlock > BLOCK - 1.4) return 'white'
  const across = Math.abs(inBlock - BLOCK / 2)
  const up = Math.abs(row - rows / 2)
  const cross = (across <= 0.75 && up <= 5) || (up <= 1 && across <= 3)
  return cross ? 'red' : 'black'
}
