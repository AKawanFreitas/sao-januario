import type { Seat } from './seats'

export type Mode = 'orbit' | 'seat'

const degrees = (radians: number) => (radians * 180) / Math.PI
const radians = (deg: number) => (deg * Math.PI) / 180

/** Abertura vertical da câmera. Na vista do lugar, a horizontal não passa de 75°. */
export function fovFor(mode: Mode, aspect: number): number {
  if (mode === 'orbit') return aspect < 1 ? 50 : 38
  const vertical = degrees(2 * Math.atan(Math.tan(radians(75 / 2)) / aspect))
  return Math.min(70, Math.max(30, vertical))
}

/** Aceleração e freada suaves, de 0 a 1. */
export function ease(t: number): number {
  const c = Math.min(1, Math.max(0, t))
  return c < 0.5 ? 4 * c * c * c : 1 - (-2 * c + 2) ** 3 / 2
}

/** Lugar vizinho: `rows` fileiras acima/abaixo ou `steps` números ao lado. */
export function neighbor(seats: Seat[], from: Seat, rows: number, steps: number): Seat | undefined {
  const row = seats.filter((s) => s.sector === from.sector && s.row === from.row + rows)
  if (rows === 0) return row.find((s) => s.number === from.number + steps)
  return row.sort((a, b) => Math.abs(a.along - from.along) - Math.abs(b.along - from.along))[0]
}
