import { describe, expect, it } from 'vitest'
import data from '../../data/stadium.json'
import { sectorColor } from './theme'

describe('cores dos setores', () => {
  const ids = data.ticketSectors.map((s) => s.id)
  it('cada setor tem uma cor própria', () => {
    expect(new Set(ids.map(sectorColor)).size).toBe(ids.length)
  })
  it('setor desconhecido ainda recebe uma cor', () => expect(sectorColor('x')).toMatch(/^#[0-9a-f]{6}$/))
})
