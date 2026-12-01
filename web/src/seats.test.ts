import { describe, expect, it } from 'vitest'
import { parseSeatData, seatLabel } from './seats'

const raw = {
  sectors: [{ id: 'social', name: 'Social', seated: true }],
  seats: [{ id: 'social-F3-L12', sector: 'social', row: 3, number: 12, x: 0, y: 2.3, z: -44, eye: 3.5, rot: 0, along: 5 }],
}

describe('seats', () => {
  it('aceita o formato gerado', () => expect(parseSeatData(raw).seats).toHaveLength(1))
  it('recusa dados sem lugares', () => expect(() => parseSeatData({})).toThrow(/seats/))
  it('monta o rótulo', () => expect(seatLabel(parseSeatData(raw), raw.seats[0])).toBe('Social F3 L12'))
})
