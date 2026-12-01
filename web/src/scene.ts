import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { seatColor } from './colors'
import type { Seat, SeatData } from './seats'

export const SELECTED_COLOR = new THREE.Color(0xffd21f)
const TONES = {
  black: new THREE.Color(0x1c1c1c),
  white: new THREE.Color(0xd8d8d8),
  red: new THREE.Color(0xb01818),
}

/** Cadeira com encosto voltado para +Z local (para fora do campo). */
function chair(): THREE.BufferGeometry {
  const pan = new THREE.BoxGeometry(0.42, 0.06, 0.36).translate(0, 0.42, 0.04)
  const back = new THREE.BoxGeometry(0.42, 0.34, 0.05).translate(0, 0.62, 0.24)
  return mergeGeometries([pan, back])
}

/** Lugar em pé: faixa pintada no degrau. */
function stepMark(): THREE.BufferGeometry {
  return new THREE.BoxGeometry(0.6, 0.04, 0.72).translate(0, 0.02, 0)
}

function buildSeats(data: SeatData) {
  const colors: THREE.Color[] = new Array(data.seats.length)
  const meshes: THREE.InstancedMesh[] = []
  const indexOf = new Map<THREE.Object3D, number[]>()
  const place: { mesh: THREE.InstancedMesh; slot: number }[] = new Array(data.seats.length)
  const matrix = new THREE.Matrix4()

  for (const sector of data.sectors) {
    const own = data.seats.map((seat, i) => [seat, i] as [Seat, number]).filter(([s]) => s.sector === sector.id)
    const mesh = new THREE.InstancedMesh(
      sector.seated ? chair() : stepMark(), new THREE.MeshLambertMaterial(), own.length)
    own.forEach(([seat, index], slot) => {
      matrix.makeRotationY(seat.rot).setPosition(seat.x, seat.y, seat.z)
      mesh.setMatrixAt(slot, matrix)
      const tone = seatColor(seat.sector, seat.along, sector.frontLength ?? 100, seat.row, sector.rows ?? 20)
      colors[index] = TONES[tone]
      mesh.setColorAt(slot, colors[index])
      place[index] = { mesh, slot }
    })
    mesh.computeBoundingSphere()
    indexOf.set(mesh, own.map(([, i]) => i))
    meshes.push(mesh)
  }

  const setColor = (index: number, color: THREE.Color) => {
    const { mesh, slot } = place[index]
    mesh.setColorAt(slot, color)
    mesh.instanceColor!.needsUpdate = true
  }
  return {
    meshes,
    highlight: (index: number, on: boolean) => setColor(index, on ? SELECTED_COLOR : colors[index]),
    seatIndex: (object: THREE.Object3D, instance: number) => indexOf.get(object)?.[instance],
  }
}
