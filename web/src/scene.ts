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
