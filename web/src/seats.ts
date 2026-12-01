export type Seat = {
  id: string; sector: string; stand: string; row: number; number: number
  x: number; y: number; z: number; eye: number
  rot: number; along: number
}
/** Setor do ingresso. */
export type Sector = { id: string; name: string; rowName?: string }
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
  const sector = data.sectors.find((s) => s.id === seat.sector)
  // Onde a "fileira" é outra coisa (camarote), o rótulo usa o nome dela.
  if (sector?.rowName) return `${sector.rowName} ${seat.row} · L${seat.number}`
  return `${sector?.name ?? seat.sector} F${seat.row} L${seat.number}`
}
