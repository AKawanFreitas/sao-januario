import { crossPath } from './cross'
import { FLAG_COLORS, PALETTE, VIEW, type Fill, type Piece, type Stroke } from './facade'
import { damp } from './motion'
import { Trail } from './trail'

const CELL = 84
const CROSS = 21
const AXIS = 528
const DURATION = 1.15
const PART_WIDTH: Partial<Record<Stroke['part'], number>> = { chao: 4, portal: 4, frontao: 4, bandeira: 2, brasao: 1.8 }
const FILL_COLOR: Record<Fill, string> = { parede: PALETTE.wall, vidro: PALETTE.glass, azulejo: PALETTE.tile, ...FLAG_COLORS }

/** Centro da cruz de cada casa do fundo; as fileiras ímpares andam meia casa, como num azulejo. */
const centerOf = (cx: number, cy: number): [number, number] => [(cx + 0.5 + (cy % 2 ? 0.5 : 0)) * CELL, (cy + 0.5) * CELL]

const easeOut = (t: number) => 1 - (1 - t) ** 3
const clamp = (v: number) => Math.min(1, Math.max(0, v))

type Drawn = Piece & { path: Path2D; length: number }

/** Comprimento de cada traço, para poder desenhá-lo aos poucos. */
function measure(pieces: Piece[]): Drawn[] {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden'
  document.body.append(svg)
  const lengths = new Map<string, number>()
  const drawn = pieces.map((piece) => {
    let length = lengths.get(piece.d)
    if (length === undefined) {
      const element = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      element.setAttribute('d', piece.d)
      svg.append(element)
      length = element.getTotalLength()
      lengths.set(piece.d, length)
    }
    return { ...piece, path: new Path2D(piece.d), length }
  })
  svg.remove()
  return drawn
}

/**
 * Pinta a intro num canvas: fundo de azulejos que acendem sob o mouse e a fachada
 * chegando pelos dois lados. Só redesenha enquanto algo se move.
 */
export function startArt(canvas: HTMLCanvasElement, art: HTMLElement, pieces: Piece[], reduced: boolean) {
  const context = canvas.getContext('2d')!
  const drawn = measure(pieces)
  const finish = Math.max(...pieces.map((p) => p.delay)) + DURATION
  const trail = new Trail(CELL)
  const pointer = { x: 0, y: 0, glowX: 0, glowY: 0, strength: 0, target: 0 }
  let start = performance.now()
  let before = start
  let frame = 0
  let width = 0
  let height = 0
  let dpr = 1
  let stopped = false

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    wake()
  }

  /** Cruzes páteas no fundo, com a luz do mouse: a cruz sob o ponteiro acende e cresce, e apaga devagar. */
  function drawCrosses() {
    const base = new Path2D()
    const rows = Math.ceil(height / CELL) + 1
    const columns = Math.ceil(width / CELL) + 1
    for (let cy = 0; cy < rows; cy++) {
      for (let cx = -1; cx < columns; cx++) {
        const [x, y] = centerOf(cx, cy)
        base.addPath(new Path2D(crossPath(x, y, CROSS)))
      }
    }
    if (pointer.strength > 0.01) {
      const glow = context.createRadialGradient(pointer.glowX, pointer.glowY, 0, pointer.glowX, pointer.glowY, 300)
      glow.addColorStop(0, `rgba(255, 244, 220, ${(0.1 + 0.45 * pointer.strength).toFixed(3)})`)
      glow.addColorStop(1, 'rgba(255, 255, 255, 0.07)')
      context.fillStyle = glow
    } else {
      context.fillStyle = 'rgba(255, 255, 255, 0.07)'
    }
    context.fill(base)
    for (const { cx, cy, value } of trail.cells()) {
      const [x, y] = centerOf(cx, cy)
      context.fillStyle = `rgba(255, 232, 190, ${(value * 0.92).toFixed(3)})`
      context.fill(new Path2D(crossPath(x, y, CROSS * (1 + 0.5 * value))))
    }
  }

  function drawFacade(time: number) {
    const box = art.getBoundingClientRect()
    // Cabe inteira na caixa e fica centrada, como uma imagem com "contain".
    const scale = Math.min(box.width / VIEW.width, box.height / VIEW.height)
    context.save()
    context.translate(box.left + (box.width - VIEW.width * scale) / 2, box.top + (box.height - VIEW.height * scale) / 2)
    context.scale(scale, scale)
    const reach = (width / scale) * 0.95
    const lap = 2 / scale
    for (const piece of drawn) {
      const progress = reduced ? 1 : clamp((time - piece.delay) / DURATION)
      if (progress <= 0) continue
      const eased = easeOut(progress)
      context.save()
      // Cada metade só aparece do seu lado do eixo, mesmo enquanto ainda chega.
      context.beginPath()
      // As metades se sobrepõem em 2 pixels da tela, para não aparecer uma emenda no eixo.
      context.rect(piece.side === -1 ? -10000 : AXIS - lap, -10000, piece.side === -1 ? 10000 + AXIS + lap : 10000 + lap, 20000)
      context.clip()
      context.translate(piece.side * -reach * (1 - eased), 0)
      if (piece.fill) {
        context.globalAlpha = clamp((progress - 0.25) / 0.6)
        context.fillStyle = FILL_COLOR[piece.fill]
        context.fill(piece.path)
      } else {
        const tile = piece.part === 'azulejo'
        const small = tile || piece.part === 'brasao' || piece.part === 'bandeira'
        context.globalAlpha = clamp(progress * 3)
        context.lineCap = 'round'
        context.lineJoin = 'round'
        context.setLineDash([piece.length, piece.length])
        context.lineDashOffset = piece.length * (1 - clamp(progress * 1.5))
        if (!small) {
          // Uma sombra curta sob cada linha dá relevo de moldura sobre a parede.
          context.translate(1.6, 2)
          context.strokeStyle = 'rgba(88, 62, 28, 0.42)'
          context.lineWidth = PART_WIDTH[piece.part] ?? 3
          context.stroke(piece.path)
          context.translate(-1.6, -2)
        }
        context.strokeStyle = tile ? PALETTE.tileLight : PALETTE.trim
        context.lineWidth = tile ? 2.5 : PART_WIDTH[piece.part] ?? 3
        context.stroke(piece.path)
      }
      context.restore()
    }
    context.restore()
  }

  function paint(now: number) {
    frame = 0
    if (stopped) return
    const seconds = Math.min(0.1, (now - before) / 1000)
    before = now
    const time = (now - start) / 1000

    pointer.glowX = damp(pointer.glowX, pointer.x, seconds, 14)
    pointer.glowY = damp(pointer.glowY, pointer.y, seconds, 14)
    pointer.strength = damp(pointer.strength, pointer.target, seconds, 6)
    trail.step(seconds)

    context.setTransform(dpr, 0, 0, dpr, 0, 0)
    const sky = context.createLinearGradient(0, 0, 0, height)
    sky.addColorStop(0, PALETTE.sky)
    sky.addColorStop(1, PALETTE.skyLight)
    context.fillStyle = sky
    context.fillRect(0, 0, width, height)
    drawCrosses()
    drawFacade(time)

    // Continua enquanto algo anima; depois fica parado até o mouse mexer.
    const settling = Math.abs(pointer.strength - pointer.target) > 0.01
      || Math.hypot(pointer.x - pointer.glowX, pointer.y - pointer.glowY) > 0.5
    if (time < finish || trail.active() || settling) frame = requestAnimationFrame(paint)
  }

  function wake() {
    if (!frame && !stopped) {
      before = performance.now()
      frame = requestAnimationFrame(paint)
    }
  }

  function move(event: PointerEvent) {
    const first = pointer.target === 0
    pointer.x = event.clientX
    pointer.y = event.clientY
    if (first) { pointer.glowX = pointer.x; pointer.glowY = pointer.y }
    pointer.target = 1
    trail.touch(pointer.x, pointer.y)
    wake()
  }
  function leave() {
    pointer.target = 0
    wake()
  }

  window.addEventListener('pointermove', move)
  document.addEventListener('pointerleave', leave)
  window.addEventListener('resize', resize)
  resize()
  start = performance.now()

  return {
    stop() {
      stopped = true
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', leave)
      window.removeEventListener('resize', resize)
    },
  }
}
