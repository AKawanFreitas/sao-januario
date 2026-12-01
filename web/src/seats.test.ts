import { describe, expect, it } from 'vitest'
import { parseSeatData, seatLabel } from './seats'

const raw = {
  sectors: [{ id: 'vip', name: 'VIP' }],
  stands: [{ id: 'curva', seated: false, rows: 24, frontLength: 135 }],
  seats: [{ id: 'vip-F3-L12', sector: 'vip', stand: 'curva', row: 3, number: 12, x: 0, y: 2.3, z: -44, eye: 3.5,
    rot: 0, along: 5 }],
}

describe('seats', () => {
  it('aceita o formato gerado', () => expect(parseSeatData(raw).seats).toHaveLength(1))
  it('recusa dados sem lugares', () => expect(() => parseSeatData({})).toThrow(/seats/))
  it('recusa dados sem arquibancadas', () =>
    expect(() => parseSeatData({ ...raw, stands: undefined })).toThrow(/stands/))
  it('monta o rótulo com o setor do ingresso', () =>
    expect(seatLabel(parseSeatData(raw), raw.seats[0])).toBe('VIP F3 L12'))
  it('chama o camarote pelo número', () => {
    const data = parseSeatData({ ...raw, sectors: [{ id: 'vip', name: 'Camarote', rowName: 'Camarote' }] })
    expect(seatLabel(data, raw.seats[0])).toBe('Camarote 3 · L12')
  })
})
