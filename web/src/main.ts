import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { ease, fovFor, nearestSeat, neighbor } from './camera'
import { createScene } from './scene'
import { parseSeatData, seatLabel, type Seat } from './seats'
import { drag, eyePosition, initialLook, isTap, type Look } from './view'

type Screen = 'stadium' | 'sector' | 'seat' | 'facade'
type Flight = {
  from: THREE.Vector3; to: THREE.Vector3; fromQ: THREE.Quaternion; toQ: THREE.Quaternion
  start: number; ms: number; done: () => void
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const canvas = $<HTMLCanvasElement>('canvas')
const title = $('title')
const back = $<HTMLButtonElement>('back')
const sectorList = $('sectors')
const picker = $<HTMLFormElement>('picker')
const moves = $('moves')
const rowSelect = $<HTMLSelectElement>('row')
const numberSelect = $<HTMLSelectElement>('number')

async function start() {
  const response = await fetch('seats.json')
  if (!response.ok) throw new Error(`seats.json: ${response.status}`)
  const data = parseSeatData(await response.json())
  const { scene, camera, renderer, seats } = await createScene(canvas, data)

  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.09
  controls.minDistance = 12
  controls.maxDistance = 320
  controls.maxPolarAngle = 1.45
  controls.screenSpacePanning = false
  // O controle aplica zoom e arrasto dentro dos próprios eventos: é aqui que se sabe que mudou.
  controls.addEventListener('change', () => { dirty = true })

  let screen: Screen = 'stadium'
  let sectorId = data.sectors[0].id
  let current: Seat | null = null
  let selected: number | null = null
  let look: Look = { yaw: 0, pitch: 0 }
  let shown: Look = { yaw: 0, pitch: 0 }
  let zoom = 1
  let flight: Flight | null = null
  let dirty = true

  const seatsOf = (id: string) => data.seats.filter((s) => s.sector === id)
  const showRoofs = (visible: boolean) => {
    scene.traverse((o) => { if (o.name.endsWith('_cobertura')) o.visible = visible })
    dirty = true
  }

  function highlight(index: number | null) {
    if (selected !== null) seats.highlight(selected, false)
    if (index !== null) seats.highlight(index, true)
    selected = index
    dirty = true
  }

  function updateLens() {
    camera.fov = fovFor(screen === 'seat' ? 'seat' : 'orbit', camera.aspect) / (screen === 'seat' ? zoom : 1)
    camera.updateProjectionMatrix()
    dirty = true
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    updateLens()
  }

  /** Voa até `position`, terminando virado para `rotation`. */
  function fly(position: THREE.Vector3, rotation: THREE.Quaternion, done: () => void, ms = 900) {
    controls.enabled = false
    flight = {
      from: camera.position.clone(), to: position, fromQ: camera.quaternion.clone(), toQ: rotation,
      start: performance.now(), ms, done,
    }
  }

  function flyToOrbit(position: THREE.Vector3, target: THREE.Vector3) {
    // Na fachada o giro fica na frente do prédio, sem entrar nele.
    const front = screen === 'facade'
    controls.minAzimuthAngle = front ? Math.PI - 1 : -Infinity
    controls.maxAzimuthAngle = front ? -Math.PI + 1 : Infinity
    const aim = new THREE.PerspectiveCamera()
    aim.position.copy(position)
    aim.lookAt(target)
    fly(position, aim.quaternion.clone(), () => {
      controls.target.copy(target)
      controls.enabled = true
      controls.update()
    })
  }

  /** Telas estreitas precisam de mais distância para caber a mesma largura. */
  const widen = () => Math.max(1, 1.3 / camera.aspect)

  function showStadium() {
    screen = 'stadium'
    highlight(null)
    seats.focus(null)
    showRoofs(true)
    updateLens()
    title.textContent = 'Arraste para girar, role ou pince para aproximar. Toque num setor.'
    sectorList.hidden = false
    picker.hidden = moves.hidden = back.hidden = true
    const target = new THREE.Vector3(8, 0, 0)
    const offset = new THREE.Vector3(-185, 108, 0).multiplyScalar(widen())
    flyToOrbit(target.clone().add(offset), target)
  }

  /** A fachada fica na rua, atrás da Social (oeste). */
  function showFacade() {
    screen = 'facade'
    highlight(null)
    seats.focus(null)
    showRoofs(true)
    updateLens()
    title.textContent = 'Fachada · arraste para girar, role ou pince para aproximar'
    sectorList.hidden = picker.hidden = moves.hidden = true
    back.hidden = false
    const distance = 62 * Math.max(1, 1.5 / camera.aspect)
    const target = new THREE.Vector3(3, 9, -77)
    flyToOrbit(new THREE.Vector3(3, 9 + distance * 0.16, -77 - distance), target)
  }

  function showSector(id: string) {
    screen = 'sector'
    sectorId = id
    highlight(null)
    seats.focus(id)
    showRoofs(false)
    updateLens()
    const name = data.sectors.find((s) => s.id === id)!.name
    title.textContent = `${name}: toque num lugar ou escolha abaixo`
    sectorList.hidden = moves.hidden = true
    picker.hidden = back.hidden = false

    const own = seatsOf(id)
    const rowName = data.sectors.find((s) => s.id === id)!.rowName ?? 'Fileira'
    rowSelect.replaceChildren(...[...new Set(own.map((s) => s.row))].map((r) => new Option(`${rowName} ${r}`, String(r))))
    fillNumbers()

    const box = new THREE.Box3()
    const outward = new THREE.Vector3()
    for (const s of own) {
      box.expandByPoint(new THREE.Vector3(s.x, s.y, s.z))
      outward.add(new THREE.Vector3(Math.sin(s.rot), 0, Math.cos(s.rot)))
    }
    outward.normalize()
    const center = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    const distance = Math.max(48, Math.max(size.x, size.z) * 0.62) * widen()
    const position = center.clone().addScaledVector(outward, -distance)
    position.y = distance * 0.7
    flyToOrbit(position, center)
  }

  function fillNumbers() {
    const row = Number(rowSelect.value)
    const own = seatsOf(sectorId).filter((s) => s.row === row)
    numberSelect.replaceChildren(...own.map((s) => new Option(`Lugar ${s.number}`, String(s.number))))
  }

  function showSeat(seat: Seat) {
    screen = 'seat'
    sectorId = seat.sector
    current = seat
    highlight(null)
    seats.focus(null)
    showRoofs(true)
    zoom = 1
    updateLens()
    title.textContent = `${seatLabel(data, seat)} · arraste para olhar`
    sectorList.hidden = picker.hidden = true
    moves.hidden = back.hidden = false
    // Subir/descer fileira vira trocar de camarote.
    const rowName = data.sectors.find((s) => s.id === seat.sector)!.rowName
    $('up').textContent = rowName ? `Próximo ${rowName.toLowerCase()}` : 'Subir fileira'
    $('down').textContent = rowName ? `${rowName} anterior` : 'Descer fileira'
    look = initialLook(seat)
    shown = { ...look }
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ'))
    fly(new THREE.Vector3(...eyePosition(seat)), rotation, () => {}, 700)
  }

  function move(rows: number, steps: number) {
    if (!current) return
    const next = neighbor(data.seats, current, rows, steps)
    if (next) showSeat(next)
  }

  function pick(event: PointerEvent) {
    const box = canvas.getBoundingClientRect()
    const point = new THREE.Vector2(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      -((event.clientY - box.top) / box.height) * 2 + 1,
    )
    const ray = new THREE.Raycaster()
    ray.setFromCamera(point, camera)
    // O primeiro objeto visível no caminho; a grade é vazada e não conta.
    const hit = ray.intersectObjects(scene.children, true)
      .find((h) => h.object.visible && !h.object.name.includes('_grade') && !h.object.parent?.name.endsWith('_grade'))
    if (!hit) return
    // Toque numa cadeira vale o próprio lugar; no degrau, o lugar mais próximo.
    const index = hit.instanceId !== undefined
      ? seats.seatIndex(hit.object, hit.instanceId)
      : nearestSeat(data.seats, hit.point)
    if (index === undefined) return
    const seat = data.seats[index]
    if (screen === 'stadium') showSector(seat.sector)
    else {
      highlight(index)
      showSeat(seat)
    }
  }

  const pointers = new Map<number, { x: number; y: number }>()
  let down: { x: number; y: number; time: number } | null = null
  const spread = () => {
    const [a, b] = [...pointers.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  const setZoom = (value: number) => {
    zoom = Math.min(4, Math.max(1, value))
    updateLens()
  }

  canvas.addEventListener('pointerdown', (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    down = pointers.size === 1 ? { x: e.clientX, y: e.clientY, time: e.timeStamp } : null
  })
  canvas.addEventListener('pointermove', (e) => {
    const last = pointers.get(e.pointerId)
    if (!last) return
    const before = pointers.size === 2 ? spread() : 0
    const dx = e.clientX - last.x
    const dy = e.clientY - last.y
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (screen !== 'seat' || flight) return
    if (pointers.size === 2) setZoom((zoom * spread()) / before)
    else look = drag(look, dx / zoom, dy / zoom)
  })
  canvas.addEventListener('pointerup', (e) => {
    pointers.delete(e.pointerId)
    if (down && (screen === 'stadium' || screen === 'sector') && !flight
      && isTap(e.clientX - down.x, e.clientY - down.y, e.timeStamp - down.time)) pick(e)
    down = null
  })
  canvas.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); down = null })
  canvas.addEventListener('wheel', (e) => {
    if (screen !== 'seat') return
    e.preventDefault()
    setZoom(zoom * Math.exp(-e.deltaY * 0.0015))
  }, { passive: false })

  const keys: Record<string, [number, number]> = {
    ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, 1], ArrowRight: [0, -1],
  }
  window.addEventListener('keydown', (e) => {
    const step = keys[e.key]
    if (!step || screen !== 'seat' || e.target instanceof HTMLSelectElement) return
    e.preventDefault()
    move(...step)
  })
  moves.querySelectorAll<HTMLButtonElement>('button').forEach((button) =>
    button.addEventListener('click', () => move(Number(button.dataset.rows), Number(button.dataset.steps))))

  const menuButton = (label: string, action: () => void) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.addEventListener('click', action)
    return button
  }
  sectorList.replaceChildren(
    ...data.sectors.map((s) => menuButton(s.name, () => showSector(s.id))),
    menuButton('Fachada', showFacade),
  )
  rowSelect.addEventListener('change', fillNumbers)
  picker.addEventListener('submit', (e) => {
    e.preventDefault()
    const seat = seatsOf(sectorId).find(
      (s) => s.row === Number(rowSelect.value) && s.number === Number(numberSelect.value))
    if (seat) showSeat(seat)
  })
  back.addEventListener('click', () => (screen === 'seat' ? showSector(sectorId) : showStadium()))
  new ResizeObserver(resize).observe(canvas)

  resize()
  camera.position.set(-260, 170, 60)
  camera.lookAt(8, 0, 0)
  showStadium()

  const meter = $('fps')
  const measuring = new URLSearchParams(location.search).has('fps')
  meter.hidden = !measuring
  let frames = 0
  let since = performance.now()

  renderer.setAnimationLoop(() => {
    const now = performance.now()
    if (flight) {
      const t = ease((now - flight.start) / flight.ms)
      camera.position.lerpVectors(flight.from, flight.to, t)
      camera.quaternion.slerpQuaternions(flight.fromQ, flight.toQ, t)
      dirty = true
      if (t >= 1) {
        const { done } = flight
        flight = null
        done()
      }
    } else if (screen === 'seat') {
      const dyaw = look.yaw - shown.yaw
      const dpitch = look.pitch - shown.pitch
      if (Math.abs(dyaw) + Math.abs(dpitch) > 1e-4) {
        shown = { yaw: shown.yaw + dyaw * 0.25, pitch: shown.pitch + dpitch * 0.25 }
        camera.rotation.set(shown.pitch, shown.yaw, 0, 'YXZ')
        dirty = true
      }
    } else if (controls.update()) dirty = true

    // Só desenha quando algo muda; com ?fps desenha sempre, para medir.
    if (dirty || measuring) {
      renderer.render(scene, camera)
      dirty = false
      frames++
    }
    if (measuring && now - since >= 1000) {
      meter.textContent = `${Math.round((frames * 1000) / (now - since))} fps`
      frames = 0
      since = now
    }
  })
}

start().catch((error) => {
  console.error(error)
  title.textContent = 'Não foi possível carregar o estádio. Recarregue a página.'
})
