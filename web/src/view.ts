import type { Seat } from './seats'

export type Look = { yaw: number; pitch: number }

const SPEED = 0.005
const MAX_PITCH = 1.2

export const eyePosition = (seat: Seat): [number, number, number] => [seat.x, seat.eye, seat.z]

/** Direção inicial: do olho até o centro do campo. */
export function initialLook(seat: Seat): Look {
  const distance = Math.hypot(seat.x, seat.eye, seat.z)
  return { yaw: Math.atan2(seat.x, seat.z), pitch: Math.asin(-seat.eye / distance) }
}

export function drag(look: Look, dx: number, dy: number): Look {
  const pitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, look.pitch + dy * SPEED))
  return { yaw: look.yaw + dx * SPEED, pitch }
}

export const isTap = (dx: number, dy: number, ms: number): boolean => Math.hypot(dx, dy) < 8 && ms < 400
