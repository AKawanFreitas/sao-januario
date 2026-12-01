export type Seat = {
  id: string; sector: string; stand: string; row: number; number: number
  x: number; y: number; z: number; eye: number
  rot: number; along: number
}
/** Setor do ingresso. */
export type Sector = { id: string; name: string }
/** Arquibancada física, onde o lugar está. */
export type Stand = { id: string; seated: boolean; rows: number; frontLength: number }
export type SeatData = { sectors: Sector[]; stands: Stand[]; seats: Seat[] }

export function parseSeatData(raw: unknown): SeatData {
  const data = raw as Partial<SeatData> | null
  if (!Array.isArray(data?.seats) || !data.seats.length) throw new Error('seats ausente')
  if (!Array.isArray(data.sectors) || !data.sectors.length) throw new Error('sectors ausente')
  if (!Array.isArray(data.stands) || !data.stands.length) throw new Error('stands ausente')
  return data as SeatData
}

export function seatLabel(data: SeatData, seat: Seat): string {
  const name = data.sectors.find((s) => s.id === seat.sector)?.name ?? seat.sector
  return `${name} F${seat.row} L${seat.number}`
}
