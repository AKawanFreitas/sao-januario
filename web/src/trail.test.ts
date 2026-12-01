import { describe, expect, it } from 'vitest'
import { Trail } from './trail'

describe('rastro do mouse no azulejo', () => {
  it('acende o azulejo sob o mouse e, mais fraco, os vizinhos', () => {
    const trail = new Trail(72)
    trail.touch(100, 100)
    const cells = trail.cells()
    const under = cells.find((c) => c.cx === 1 && c.cy === 1)!
    const next = cells.find((c) => c.cx === 2 && c.cy === 1)!
    expect(under.value).toBe(1)
    expect(next.value).toBeGreaterThan(0)
    expect(next.value).toBeLessThan(under.value)
  })
  it('apaga devagar e some sozinho', () => {
    const trail = new Trail(72)
    trail.touch(100, 100)
    trail.step(0.5)
    const half = trail.cells().find((c) => c.cx === 1 && c.cy === 1)!.value
    expect(half).toBeGreaterThan(0)
    expect(half).toBeLessThan(1)
    trail.step(3)
    expect(trail.cells()).toHaveLength(0)
    expect(trail.active()).toBe(false)
  })
  it('passar de novo pelo mesmo azulejo reacende por inteiro', () => {
    const trail = new Trail(72)
    trail.touch(100, 100)
    trail.step(0.6)
    trail.touch(110, 90)
    expect(trail.cells().find((c) => c.cx === 1 && c.cy === 1)!.value).toBe(1)
  })
})
