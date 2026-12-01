import '@fontsource-variable/archivo'
import '@fontsource/yeseva-one'
import './style.css'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { fovFor, ease, nearestSeat, neighbor } from './camera'
import { createIntro } from './intro'
import { damp, flightLift, flightMs, glide } from './motion'
import { backLabel, formatRoute, menuTarget, parseRoute, type Route } from './route'
import { createScene } from './scene'
import { parseSeatData, seatLabel, type Seat } from './seats'
import { sectorColor } from './theme'
import { drag, eyePosition, initialLook, isTap, type Look } from './view'

type Screen = Route['screen']
type Flight = {
  from: THREE.Vector3; to: THREE.Vector3; fromQ: THREE.Quaternion; toQ: THREE.Quaternion
  distance: number; start: number; ms: number; done: () => void
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const canvas = $<HTMLCanvasElement>('canvas')
const title = $('title')
const hint = $('hint')
const bar = $('bar')
const dock = $('dock')
const back = $<HTMLButtonElement>('back')
const sectorList = $('sectors')
const picker = $<HTMLFormElement>('picker')
const moves = $('moves')
const tip = $('tip')
const rowSelect = $<HTMLSelectElement>('row')
const numberSelect = $<HTMLSelectElement>('number')
const introScreen = $('intro')
const intro = createIntro(introScreen, [canvas, bar, dock])

/** Nome do lugar em destaque e, embaixo, o que dá para fazer. */
function setTitle(name: string, help: string) {
  title.textContent = name
  hint.textContent = help
}

async function start() {
  const response = await fetch('seats.json')
  if (!response.ok) throw new Error(`seats.json: ${response.status}`)
  const data = parseSeatData(await response.json())
  const { scene, camera, renderer, seats } = await createScene(canvas, data, (fraction) => {
    hint.textContent = `Carregando o estádio, ${Math.round(fraction * 100)}%`
    intro.progress(fraction)
  })

  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.12
  controls.rotateSpeed = 0.8
  controls.zoomSpeed = 1.2
  controls.zoomToCursor = true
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
  let spin = { yaw: 0, pitch: 0 } // velocidade que sobra depois de soltar (rad/s)
  let zoom = 1
  let shownZoom = 1
  let flight: Flight | null = null
  let dirty = true
  let depth = 0 // quantas telas dá para voltar sem sair do site

  const seatById = new Map(data.seats.map((s) => [s.id, s]))
  const seatsOf = (id: string) => data.seats.filter((s) => s.sector === id)
  const sectorOf = (id: string) => data.sectors.find((s) => s.id === id)
  const showRoofs = (visible: boolean) => {
    scene.traverse((o) => { if (o.name.endsWith('_cobertura')) o.visible = visible })
    dirty = true
  }

  function highlight(index: number | null) {
    if (selected === index) return
    if (selected !== null) seats.highlight(selected, false)
    if (index !== null) seats.highlight(index, true)
    selected = index
    dirty = true
  }

  function updateLens() {
    camera.fov = fovFor(screen === 'seat' ? 'seat' : 'orbit', camera.aspect) / (screen === 'seat' ? shownZoom : 1)
    camera.updateProjectionMatrix()
    dirty = true
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    // O menu cobre o pé da tela: sobe o centro da imagem para o que importa ficar à vista.
    camera.setViewOffset(width, height, 0, dock.offsetHeight / 2.4, width, height)
    updateLens()
  }

  /** Termina o voo na hora: o toque seguinte já vale, sem esperar a animação. */
  function land() {
    if (!flight) return
    const { to, toQ, done } = flight
    flight = null
    camera.position.copy(to)
    camera.quaternion.copy(toQ)
    done()
    dirty = true
  }

  function fly(position: THREE.Vector3, rotation: THREE.Quaternion, done: () => void) {
    controls.enabled = false
    const distance = camera.position.distanceTo(position)
    flight = {
      from: camera.position.clone(), to: position, fromQ: camera.quaternion.clone(), toQ: rotation,
      distance, start: performance.now(), ms: flightMs(distance), done,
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

  /** Mostra os controles da tela e marca o setor atual no menu. */
  function showControls(next: Screen) {
    screen = next
    tip.hidden = true
    const label = backLabel(next)
    back.hidden = label === null
    $('back-label').textContent = label ?? ''
    back.setAttribute('aria-label', label ? `Voltar para ${label === 'Setor' ? 'o setor' : 'o estádio'}` : 'Voltar')
    sectorList.hidden = next === 'seat'
    picker.hidden = next !== 'sector'
    moves.hidden = next !== 'seat'
    sectorList.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
      const active = next === 'sector' ? b.dataset.id === sectorId : b.dataset.id === next
      b.setAttribute('aria-pressed', String(active))
      // No celular o menu desliza: mantém o setor atual visível.
      if (active) b.scrollIntoView({ block: 'nearest', inline: 'center' })
    })
  }

  function showStadium() {
    showControls('stadium')
    highlight(null)
    seats.focus(null)
    showRoofs(true)
    resize()
    setTitle('São Januário', 'Arraste para girar e toque num setor')
    resize()
    const target = new THREE.Vector3(8, 0, 0)
    const offset = new THREE.Vector3(-185, 108, 0).multiplyScalar(widen())
    flyToOrbit(target.clone().add(offset), target)
  }

  /** A fachada fica na rua, atrás da Social (oeste). */
  function showFacade() {
    showControls('facade')
    highlight(null)
    seats.focus(null)
    showRoofs(true)
    resize()
    setTitle('Fachada', 'Arraste para girar, role ou pince para aproximar')
    const distance = 62 * Math.max(1, 1.5 / camera.aspect)
    const target = new THREE.Vector3(3, 9, -77)
    flyToOrbit(new THREE.Vector3(3, 9 + distance * 0.16, -77 - distance), target)
  }

  function fillNumbers(preferred?: number) {
    const row = Number(rowSelect.value)
    const own = seatsOf(sectorId).filter((s) => s.row === row)
    numberSelect.replaceChildren(...own.map((s) => new Option(`Lugar ${s.number}`, String(s.number))))
    const middle = own[Math.floor(own.length / 2)]?.number
    numberSelect.value = String(own.some((s) => s.number === preferred) ? preferred : middle)
  }

  function showSector(id: string) {
    sectorId = id
    showControls('sector')
    highlight(null)
    seats.focus(id, sectorColor(id))
    showRoofs(false)
    resize()
    const sector = sectorOf(id)!
    setTitle(sector.name, 'Toque num lugar ou escolha abaixo')

    const own = seatsOf(id)
    const rows = [...new Set(own.map((s) => s.row))]
    const rowName = sector.rowName ?? 'Fileira'
    rowSelect.replaceChildren(...rows.map((r) => new Option(`${rowName} ${r}`, String(r))))
    // Começa no lugar de onde veio ou, se não houver, no meio do setor.
    const last = current?.sector === id ? current : null
    rowSelect.value = String(last?.row ?? rows[Math.floor(rows.length / 2)])
    fillNumbers(last?.number)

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

  function showSeat(seat: Seat) {
    sectorId = seat.sector
    current = seat
    showControls('seat')
    highlight(null)
    seats.focus(null)
    showRoofs(true)
    zoom = shownZoom = 1
    spin = { yaw: 0, pitch: 0 }
    resize()
    setTitle(seatLabel(data, seat), 'Sua vista. Arraste para olhar em volta')
    // Subir/descer fileira vira trocar de camarote.
    const rowName = sectorOf(seat.sector)!.rowName
    $('up').textContent = rowName ? `Próximo ${rowName.toLowerCase()}` : 'Subir fileira'
    $('down').textContent = rowName ? `${rowName} anterior` : 'Descer fileira'
    look = initialLook(seat)
    shown = { ...look }
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ'))
    fly(new THREE.Vector3(...eyePosition(seat)), rotation, () => {})
  }

  /** Desenha a tela do endereço atual. */
  function render() {
    const route = parseRoute(location.hash)
    const seat = route.screen === 'seat' ? seatById.get(route.id) : undefined
    if (seat) showSeat(seat)
    else if (route.screen === 'sector' && sectorOf(route.id)) showSector(route.id)
    else if (route.screen === 'facade') showFacade()
    else showStadium()
  }

  function go(route: Route, replace = false) {
    const hash = formatRoute(route)
    if (hash === location.hash) return
    if (replace) history.replaceState({ depth }, '', hash)
    else history.pushState({ depth: ++depth }, '', hash)
    render()
  }

  function goBack() {
    if (depth > 0) history.back()
    // Quem abriu direto um endereço volta um nível sem sair do site.
    else if (screen === 'seat') go({ screen: 'sector', id: sectorId }, true)
    else go({ screen: 'stadium' }, true)
  }
  window.addEventListener('popstate', () => {
    depth = (history.state as { depth?: number } | null)?.depth ?? 0
    render()
  })

  function move(rows: number, steps: number) {
    if (!current) return
    const next = neighbor(data.seats, current, rows, steps)
    // Passar de um lugar a outro não enche o histórico.
    if (next) go({ screen: 'seat', id: next.id }, true)
  }

  const ray = new THREE.Raycaster()
  function aimAt(event: PointerEvent) {
    const box = canvas.getBoundingClientRect()
    ray.setFromCamera(new THREE.Vector2(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      -((event.clientY - box.top) / box.height) * 2 + 1,
    ), camera)
  }

  /** Lugar apontado: a regra é a mesma para o destaque do mouse e para o clique. */
  function seatUnder(event: PointerEvent): number | undefined {
    aimAt(event)
    // O primeiro objeto visível no caminho; a grade é vazada e não conta.
    const hit = ray.intersectObjects(scene.children, true)
      .find((h) => h.object.visible && !h.object.name.endsWith('_grade'))
    if (!hit) return undefined
    // Numa cadeira vale o próprio lugar; no vão ou no degrau, o lugar mais próximo.
    return hit.instanceId !== undefined
      ? seats.seatIndex(hit.object, hit.instanceId)
      : nearestSeat(data.seats, hit.point)
  }

  function pick(event: PointerEvent) {
    const index = seatUnder(event)
    if (index === undefined) return
    const seat = data.seats[index]
    if (screen === 'stadium') go({ screen: 'sector', id: seat.sector })
    else go({ screen: 'seat', id: seat.id })
  }

  /** No computador, mostra qual lugar está sob o mouse antes de clicar. */
  let hover: PointerEvent | null = null
  function showTip(event: PointerEvent) {
    const index = seatUnder(event)
    highlight(index ?? null)
    tip.hidden = index === undefined
    if (index === undefined) return
    tip.textContent = seatLabel(data, data.seats[index])
    tip.style.transform = `translate(${event.clientX + 14}px, ${event.clientY + 14}px)`
  }

  const pointers = new Map<number, { x: number; y: number }>()
  let down: { x: number; y: number; time: number } | null = null
  let moved = { time: 0, yaw: 0, pitch: 0 }
  const spread = () => {
    const [a, b] = [...pointers.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  const setZoom = (value: number) => { zoom = Math.min(4, Math.max(1, value)) }

  // Antes de tudo: um toque durante o voo pousa a câmera e já passa a valer.
  canvas.addEventListener('pointerdown', land, { capture: true })
  canvas.addEventListener('wheel', land, { capture: true, passive: true })

  canvas.addEventListener('pointerdown', (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    down = pointers.size === 1 ? { x: e.clientX, y: e.clientY, time: e.timeStamp } : null
    spin = { yaw: 0, pitch: 0 }
    moved = { time: e.timeStamp, yaw: 0, pitch: 0 }
    if (screen === 'seat') canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', (e) => {
    const last = pointers.get(e.pointerId)
    if (!last) {
      if (screen === 'sector' && e.pointerType === 'mouse' && !flight) hover = e
      return
    }
    const before = pointers.size === 2 ? spread() : 0
    const dx = e.clientX - last.x
    const dy = e.clientY - last.y
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (screen !== 'seat') return
    if (pointers.size === 2) {
      setZoom((zoom * spread()) / before)
      return
    }
    const next = drag(look, dx / zoom, dy / zoom)
    const seconds = Math.max(0.008, (e.timeStamp - moved.time) / 1000)
    moved = { time: e.timeStamp, yaw: (next.yaw - look.yaw) / seconds, pitch: (next.pitch - look.pitch) / seconds }
    look = next
  })
  canvas.addEventListener('pointerup', (e) => {
    pointers.delete(e.pointerId)
    // Soltou em movimento: o olhar continua um pouco e para sozinho.
    if (screen === 'seat' && e.timeStamp - moved.time < 60) spin = { yaw: moved.yaw, pitch: moved.pitch }
    if (down && (screen === 'stadium' || screen === 'sector')
      && isTap(e.clientX - down.x, e.clientY - down.y, e.timeStamp - down.time)) pick(e)
    down = null
  })
  canvas.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); down = null })
  canvas.addEventListener('pointerleave', () => {
    hover = null
    tip.hidden = true
    if (screen === 'sector') highlight(null)
  })
  canvas.addEventListener('wheel', (e) => {
    if (screen !== 'seat') return
    e.preventDefault()
    setZoom(zoom * Math.exp(-e.deltaY * 0.0015))
  }, { passive: false })

  const keys: Record<string, [number, number]> = {
    ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, 1], ArrowRight: [0, -1],
  }
  window.addEventListener('keydown', (e) => {
    if (!introScreen.hidden && !introScreen.classList.contains('leaving')) return
    if (e.target instanceof HTMLSelectElement) return
    if (e.key === 'Escape' && screen !== 'stadium') goBack()
    const step = keys[e.key]
    if (!step || screen !== 'seat') return
    e.preventDefault()
    move(...step)
  })

  // Segurar o botão continua andando.
  moves.querySelectorAll<HTMLButtonElement>('button').forEach((button) => {
    let delay = 0
    let repeat = 0
    const step = () => move(Number(button.dataset.rows), Number(button.dataset.steps))
    const stop = () => { clearTimeout(delay); clearInterval(repeat) }
    button.addEventListener('pointerdown', () => {
      stop()
      step()
      delay = window.setTimeout(() => { repeat = window.setInterval(step, 160) }, 350)
    })
    for (const type of ['pointerup', 'pointerleave', 'pointercancel']) button.addEventListener(type, stop)
    // Teclado (Enter/espaço) não gera pointerdown.
    button.addEventListener('click', (e) => { if (e.detail === 0) step() })
  })

  const menuButton = (id: string, label: string, route: Route) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.id = id
    button.textContent = label
    if (route.screen === 'sector') {
      button.dataset.color = ''
      button.style.setProperty('--swatch', sectorColor(id))
    }
    // Tocar no que já está ativo é sair dele: volta ao estádio.
    button.addEventListener('click', () => go(menuTarget(parseRoute(location.hash), route)))
    return button
  }
  sectorList.replaceChildren(
    menuButton('stadium', 'Estádio', { screen: 'stadium' }),
    ...data.sectors.map((s) => menuButton(s.id, s.name, { screen: 'sector', id: s.id })),
    menuButton('facade', 'Fachada', { screen: 'facade' }),
  )
  rowSelect.addEventListener('change', () => fillNumbers())
  picker.addEventListener('submit', (e) => {
    e.preventDefault()
    const seat = seatsOf(sectorId).find(
      (s) => s.row === Number(rowSelect.value) && s.number === Number(numberSelect.value))
    if (seat) go({ screen: 'seat', id: seat.id })
  })
  back.addEventListener('click', goBack)
  $('leave').addEventListener('click', () => go({ screen: 'stadium' }))
  new ResizeObserver(resize).observe(canvas)

  history.replaceState({ depth: 0 }, '', location.hash || '#/')
  resize()
  camera.position.set(-260, 170, 60)
  camera.lookAt(8, 0, 0)
  render()

  intro.ready()

  const meter = $('fps')
  const measuring = new URLSearchParams(location.search).has('fps')
  meter.hidden = !measuring
  let frames = 0
  let since = performance.now()
  let before = since

  renderer.setAnimationLoop(() => {
    const now = performance.now()
    const dt = Math.min(0.1, (now - before) / 1000)
    before = now
    if (flight) {
      const t = ease((now - flight.start) / flight.ms)
      camera.position.lerpVectors(flight.from, flight.to, t)
      camera.position.y += flightLift(flight.distance, t)
      camera.quaternion.slerpQuaternions(flight.fromQ, flight.toQ, t)
      dirty = true
      if (t >= 1) land()
    } else if (screen === 'seat') {
      if (pointers.size === 0 && (spin.yaw || spin.pitch)) {
        look = drag(look, (spin.yaw * dt) / 0.005, (spin.pitch * dt) / 0.005)
        spin = { yaw: glide(spin.yaw, dt), pitch: glide(spin.pitch, dt) }
      }
      if (Math.abs(look.yaw - shown.yaw) + Math.abs(look.pitch - shown.pitch) > 1e-4) {
        shown = { yaw: damp(shown.yaw, look.yaw, dt, 22), pitch: damp(shown.pitch, look.pitch, dt, 22) }
        camera.rotation.set(shown.pitch, shown.yaw, 0, 'YXZ')
        dirty = true
      }
      if (Math.abs(zoom - shownZoom) > 1e-3) {
        shownZoom = damp(shownZoom, zoom, dt)
        updateLens()
      }
    } else if (controls.update()) dirty = true

    if (hover) {
      if (screen === 'sector' && !flight) showTip(hover)
      hover = null
    }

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
  setTitle('Não foi possível carregar o estádio', 'Recarregue a página.')
  intro.fail()
})
