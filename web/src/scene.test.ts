import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { buildSeats, SELECTED_COLOR } from './scene'
import type { SeatData } from './seats'

const seat = (number: number) => ({
  id: `social-F1-L${number}`, sector: 'social', stand: 'social', row: 1, number,
  x: number, y: 0, z: 0, eye: 1.2, rot: 0, along: number,
})
const data: SeatData = {
  sectors: [{ id: 'social', name: 'Social' }],
  stands: [{ id: 'social', seated: true, rows: 3, frontLength: 20 }],
  seats: [seat(1), seat(2)],
}

const colorOf = (mesh: THREE.InstancedMesh, i: number) => {
  const color = new THREE.Color()
  mesh.getColorAt(i, color)
  return color.getHexString()
}

describe('lugar sob o mouse', () => {
  it('volta para a cor do setor quando o mouse sai, sem deixar rastro', () => {
    const seats = buildSeats(data)
    const mesh = seats.meshes[0]
    seats.focus('social', '#2f80ed')
    const tinted = colorOf(mesh, 0)
    seats.highlight(0, true)
    expect(colorOf(mesh, 0)).toBe(SELECTED_COLOR.getHexString())
    seats.highlight(0, false)
    expect(colorOf(mesh, 0)).toBe(tinted)
  })

  it('sem setor escolhido, volta para a pintura da arquibancada', () => {
    const seats = buildSeats(data)
    const mesh = seats.meshes[0]
    const paint = colorOf(mesh, 1)
    seats.focus('social', '#2f80ed')
    seats.focus(null)
    seats.highlight(1, true)
    seats.highlight(1, false)
    expect(colorOf(mesh, 1)).toBe(paint)
  })

  it('usa uma cor que não é a de nenhum setor', () => {
    expect(['2f80ed', 'f2780c', 'f2c100', '14a3a3', 'd6a35c', '9b6dd6']).not.toContain(SELECTED_COLOR.getHexString())
    expect(SELECTED_COLOR.getHexString()).toBe('ffffff')
  })
})
