/** Azulejos do fundo que acendem sob o mouse e apagam devagar. */
export type LitCell = { cx: number; cy: number; value: number }

const FADE_PER_SECOND = 0.9
const NEIGHBOR = 0.4

export class Trail {
  private lit = new Map<string, LitCell>()

  constructor(private readonly size: number) {}

  private light(cx: number, cy: number, value: number) {
    const key = `${cx},${cy}`
    const current = this.lit.get(key)
    if (!current || current.value < value) this.lit.set(key, { cx, cy, value })
  }

  /** O ponto (x, y), em pixels, acende o azulejo em que cai e, mais fraco, os de volta. */
  touch(x: number, y: number) {
    const cx = Math.floor(x / this.size)
    const cy = Math.floor(y / this.size)
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) this.light(cx + dx, cy + dy, dx === 0 && dy === 0 ? 1 : NEIGHBOR)
    }
  }

  step(seconds: number) {
    for (const [key, cell] of this.lit) {
      cell.value -= seconds * FADE_PER_SECOND
      if (cell.value <= 0) this.lit.delete(key)
    }
  }

  cells(): LitCell[] {
    return [...this.lit.values()]
  }

  active(): boolean {
    return this.lit.size > 0
  }
}
