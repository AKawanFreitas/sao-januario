import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { seatColor } from './colors'
import { grassCanvas } from './grass'
import { mergeStatic } from './merge'
import type { Seat, SeatData } from './seats'

/** Lugar sob o mouse: branco não é a cor de nenhum setor. */
export const SELECTED_COLOR = new THREE.Color(0xffffff)
const TONES = {
  black: new THREE.Color(0x151515),
  white: new THREE.Color(0xe6e6e6),
  red: new THREE.Color(0xb01818),
}

/** Cadeira com encosto voltado para +Z local (para fora do campo). */
function chair(): THREE.BufferGeometry {
  const pan = new THREE.BoxGeometry(0.42, 0.06, 0.36).translate(0, 0.42, 0.04)
  const back = new THREE.BoxGeometry(0.42, 0.34, 0.05).translate(0, 0.62, 0.24)
  return mergeGeometries([pan, back])
}

/** Lugar em pé: a pintura cobre o piso e o espelho do degrau, como no estádio. */
function stepMark(): THREE.BufferGeometry {
  const tread = new THREE.BoxGeometry(0.61, 0.03, 0.8).translate(0, 0.015, 0)
  const riser = new THREE.BoxGeometry(0.61, 0.4, 0.03).translate(0, -0.18, -0.41)
  return mergeGeometries([tread, riser])
}

export function buildSeats(data: SeatData) {
  const colors: THREE.Color[] = new Array(data.seats.length)
  const meshes: THREE.InstancedMesh[] = []
  const indexOf = new Map<THREE.Object3D, number[]>()
  const place: { mesh: THREE.InstancedMesh; slot: number }[] = new Array(data.seats.length)
  const matrix = new THREE.Matrix4()

  for (const stand of data.stands) {
    const own = data.seats.map((seat, i) => [seat, i] as [Seat, number]).filter(([s]) => s.stand === stand.id)
    const mesh = new THREE.InstancedMesh(
      stand.seated ? chair() : stepMark(), new THREE.MeshLambertMaterial(), own.length)
    own.forEach(([seat, index], slot) => {
      matrix.makeRotationY(seat.rot).setPosition(seat.x, seat.y, seat.z)
      mesh.setMatrixAt(slot, matrix)
      const tone = seatColor(seat.stand, seat.along, stand.frontLength, seat.row, stand.rows)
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
  /** Cor de cada lugar agora: a pintura ou a do setor escolhido. */
  const shown = [...colors]
  /** Tinge os lugares do setor escolhido com a cor dele; `null` volta à pintura normal. */
  const focus = (sector: string | null, tint = '#ffffff') => {
    const color = new THREE.Color(tint)
    data.seats.forEach((seat, i) => {
      const { mesh, slot } = place[i]
      const chosen = sector !== null && seat.sector === sector
      shown[i] = chosen ? colors[i].clone().lerp(color, 0.72) : colors[i]
      mesh.setColorAt(slot, shown[i])
    })
    for (const mesh of meshes) mesh.instanceColor!.needsUpdate = true
  }
  return {
    meshes,
    focus,
    highlight: (index: number, on: boolean) => setColor(index, on ? SELECTED_COLOR : shown[index]),
    seatIndex: (object: THREE.Object3D, instance: number) => indexOf.get(object)?.[instance],
  }
}

/** Céu em degradê, mais claro no horizonte. */
function skyTexture(): THREE.Texture {
  const canvas = document.createElement('canvas')
  canvas.width = 2
  canvas.height = 256
  const context = canvas.getContext('2d')!
  const gradient = context.createLinearGradient(0, 0, 0, 256)
  gradient.addColorStop(0, '#4f8fd0')
  gradient.addColorStop(0.55, '#a9cdea')
  gradient.addColorStop(1, '#e3edf4')
  context.fillStyle = gradient
  context.fillRect(0, 0, 2, 256)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

// Área gramada do modelo (a mesma de model/build.py).
const FIELD = { x0: -78, z0: -50, width: 172, depth: 96 }

/** Gramado com faixas, grão e desgaste, desenhado no navegador para não pesar o modelo. */
function buildGrass(renderer: THREE.WebGLRenderer): THREE.Mesh {
  const { x0, z0, width, depth } = FIELD
  const pixels = Math.min(1536, renderer.capabilities.maxTextureSize)
  const texture = new THREE.CanvasTexture(grassCanvas({ length: 104, width: 68 }, x0, z0, width, depth, pixels))
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
  const geometry = new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2)
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ map: texture }))
  mesh.position.set(x0 + width / 2, 0.02, z0 + depth / 2)
  return mesh
}

export async function createScene(
  canvas: HTMLCanvasElement, data: SeatData, onProgress: (fraction: number) => void,
) {
  const gltf = await new GLTFLoader().loadAsync('stadium.glb', (e) => { if (e.total) onProgress(e.loaded / e.total) })
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))

  const scene = new THREE.Scene()
  scene.background = skyTexture()
  // A névoa tem a cor do horizonte do céu: o chão cinza some nela, sem formar uma borda.
  scene.fog = new THREE.Fog(0xe3edf4, 500, 1100)
  const sun = new THREE.DirectionalLight(0xffffff, 1.8)
  sun.position.set(-40, 90, 60)
  // Luz do lado da rua, para a fachada não ficar na sombra.
  const street = new THREE.DirectionalLight(0xfff2dd, 1.5)
  street.position.set(-20, 45, -90)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x666660, 1.6), sun, street, mergeStatic(gltf.scene))

  scene.add(buildGrass(renderer))

  const seats = buildSeats(data)
  scene.add(...seats.meshes)

  const camera = new THREE.PerspectiveCamera(40, 1, 0.3, 1200)
  return { scene, camera, renderer, seats }
}
