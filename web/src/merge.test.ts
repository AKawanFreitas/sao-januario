import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { mergeStatic } from './merge'

const box = (name: string, material: THREE.Material, x: number) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material)
  mesh.name = name
  mesh.position.x = x
  return mesh
}

describe('mergeStatic', () => {
  const red = new THREE.MeshStandardMaterial()
  const white = new THREE.MeshStandardMaterial()
  const root = new THREE.Group()
  root.add(box('jogador_0', red, 0), box('jogador_1', red, 5), box('campo', white, 0),
    box('social_cobertura', white, 0), box('social_grade', white, 0))
  const merged = mergeStatic(root)

  it('junta peças do mesmo material', () => expect(merged.children).toHaveLength(4))
  it('mantém as posições', () => {
    const mesh = merged.children.find((m) => (m as THREE.Mesh).material === red) as THREE.Mesh
    mesh.geometry.computeBoundingBox()
    expect(mesh.geometry.boundingBox!.max.x).toBeCloseTo(5.5)
  })
  it('mantém separadas as coberturas e as grades, que o site esconde ou ignora', () => {
    const names = merged.children.map((m) => m.name)
    expect(names.filter((n) => n.endsWith('_cobertura'))).toHaveLength(1)
    expect(names.filter((n) => n.endsWith('_grade'))).toHaveLength(1)
  })
})
