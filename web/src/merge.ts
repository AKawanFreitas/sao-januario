import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const SPECIAL = ['_cobertura', '_grade'] as const

/** Sufixo que o site usa para esconder (cobertura) ou ignorar no toque (grade). */
function suffixOf(object: THREE.Object3D): string {
  for (let node: THREE.Object3D | null = object; node; node = node.parent) {
    const found = SPECIAL.find((s) => node.name.endsWith(s))
    if (found) return found
  }
  return ''
}

/** Junta as peças paradas por material: muito menos chamadas de desenho. */
export function mergeStatic(root: THREE.Object3D): THREE.Group {
  root.updateMatrixWorld(true)
  const groups = new Map<string, { material: THREE.Material; suffix: string; parts: THREE.BufferGeometry[] }>()
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    const material = object.material as THREE.Material
    const suffix = suffixOf(object)
    const key = `${material.uuid}${suffix}`
    const group = groups.get(key) ?? { material, suffix, parts: [] }
    // Só posição e normal: as peças não usam textura e precisam ter os mesmos atributos.
    const source = (object.geometry as THREE.BufferGeometry).clone()
    const part = new THREE.BufferGeometry()
    part.setAttribute('position', source.getAttribute('position'))
    part.setAttribute('normal', source.getAttribute('normal'))
    part.setIndex(source.index ?? [...Array(source.getAttribute('position').count).keys()])
    group.parts.push(part.applyMatrix4(object.matrixWorld))
    groups.set(key, group)
  })
  const merged = new THREE.Group()
  for (const { material, suffix, parts } of groups.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(parts), material)
    mesh.name = `fixo_${merged.children.length}${suffix}`
    mesh.matrixAutoUpdate = false
    merged.add(mesh)
  }
  return merged
}
