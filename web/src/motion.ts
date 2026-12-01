/** Aproxima `current` de `target`, igual em qualquer taxa de quadros. `dt` em segundos. */
export function damp(current: number, target: number, dt: number, speed = 16): number {
  return target + (current - target) * Math.exp(-speed * dt)
}

/** Duração do voo da câmera conforme a distância em metros. */
export const flightMs = (distance: number): number => Math.min(1100, Math.max(350, 350 + distance * 5))

/** Altura extra no meio de um voo longo; `t` vai de 0 a 1. */
export function flightLift(distance: number, t: number): number {
  if (distance < 20) return 0
  return Math.min(16, distance * 0.12) * Math.sin(Math.PI * t)
}

/** Velocidade que sobra do giro depois de soltar, `seconds` mais tarde. */
export function glide(velocity: number, seconds: number): number {
  const next = velocity * Math.exp(-6 * seconds)
  return Math.abs(next) < 0.02 ? 0 : next
}
