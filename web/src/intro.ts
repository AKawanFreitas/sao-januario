/** Intro: a fachada de São Januário traçada como num azulejo. */
export type Part = 'chao' | 'corpo' | 'portal' | 'janela' | 'frontao' | 'azulejo' | 'bandeira'
export type Stroke = { d: string; part: Part }
/** Metade de um traço: a da esquerda (-1) ou a da direita (1), com o instante em que chega. */
export type Piece = Stroke & { side: -1 | 1; delay: number }

export const VIEW = { width: 1060, height: 780 }

// Coordenadas na mesma foto de maquete usada para modelar a fachada em 3D.
const AXIS = 528
const mirror = (x: number) => 2 * AXIS - x

const line = (...p: number[]) => {
  let d = `M${p[0]} ${p[1]}`
  for (let i = 2; i < p.length; i += 2) d += `L${p[i]} ${p[i + 1]}`
  return d
}
const rect = (x: number, y: number, w: number, h: number) => line(x, y, x + w, y, x + w, y + h, x, y + h, x, y)
/** Vão com topo em arco, do pé esquerdo ao pé direito. */
const arched = (cx: number, bottom: number, spring: number, half: number, rise = half) =>
  `M${cx - half} ${bottom}L${cx - half} ${spring}C${cx - half} ${spring - rise * 1.33} ${cx + half} ${spring - rise * 1.33} ${cx + half} ${spring}L${cx + half} ${bottom}`
/** Elipse em duas curvas (só coordenadas absolutas). */
const oval = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx} ${cy}C${cx - rx} ${cy - ry * 1.33} ${cx + rx} ${cy - ry * 1.33} ${cx + rx} ${cy}C${cx + rx} ${cy + ry * 1.33} ${cx - rx} ${cy + ry * 1.33} ${cx - rx} ${cy}`

export function facadeStrokes(): Stroke[] {
  const strokes: Stroke[] = []
  const add = (part: Part, ...paths: string[]) => {
    for (const d of paths) strokes.push({ part, d })
  }
  const both = (part: Part, draw: (x: (v: number) => number) => string) => add(part, draw((v) => v), draw(mirror))

  add('chao', line(30, 745, 1030, 745), line(60, 756, 1000, 756))
  // Pavilhões, pilastras e cornijas.
  both('corpo', (x) => line(x(95), 745, x(95), 282, x(345), 282, x(345), 745))
  both('corpo', (x) => line(x(128), 745, x(128), 282))
  both('corpo', (x) => line(x(312), 745, x(312), 282))
  both('corpo', (x) => line(x(84), 470, x(356), 470))
  both('corpo', (x) => line(x(84), 298, x(356), 298))
  both('corpo', (x) => line(x(84), 484, x(356), 484))
  // Alas laterais.
  both('corpo', (x) => line(x(95), 420, x(34), 420, x(34), 745))
  both('janela', (x) => arched(x(64), 560, 500, 22))

  // Portal.
  add('portal', arched(AXIS, 745, 650, 170, 140), arched(AXIS, 745, 650, 135, 112))
  both('portal', (x) => line(x(346), 650, x(407), 650))
  for (const px of [438, 483, 528, 573, 618]) add('portal', line(px, 745, px, 672))
  add('portal', line(393, 690, 663, 690))
  both('portal', (x) => oval(x(430), 718, 22, 22))

  // Janelas e sacadas dos pavilhões.
  both('janela', (x) => rect(Math.min(x(140), x(296)), 655, 156, 84))
  both('janela', (x) => line(x(188), 739, x(188), 655))
  both('janela', (x) => line(x(248), 739, x(248), 655))
  both('janela', (x) => rect(Math.min(x(160), x(276)), 598, 116, 32))
  both('janela', (x) => arched(x(218), 598, 558, 28))
  both('janela', (x) => oval(x(218), 428, 19, 33))
  both('janela', (x) => oval(x(160), 426, 16, 16))
  both('janela', (x) => oval(x(276), 426, 16, 16))

  // Centro: sacada, janelas e o pequeno frontão.
  add('janela', rect(420, 420, 216, 60))
  for (let px = 438; px <= 618; px += 20) add('janela', line(px, 420, px, 480))
  add('janela', rect(478, 372, 42, 48), rect(536, 372, 42, 48), line(468, 358, 528, 308, 588, 358, 468, 358))
  both('janela', (x) => rect(Math.min(x(380), x(405)), 365, 25, 90))
  both('janela', (x) => line(x(374), 362, x(392), 338, x(411), 362))

  // Frontão curvo, volutas e pináculos.
  add('frontao',
    `M345 282C372 282 374 262 374 232C380 214 420 224 436 214C446 202 446 188 446 176L440 150L472 144C478 132 500 116 528 94C556 116 578 132 584 144L616 150L610 176C610 188 610 202 620 214C636 224 676 214 682 232C682 262 684 282 711 282`)
  both('frontao', (x) => oval(x(398), 244, 28, 28))
  both('frontao', (x) => oval(x(398), 244, 13, 13))
  both('frontao', (x) =>
    `M${x(165)} 282L${x(168)} 244C${x(180)} 190 ${x(256)} 190 ${x(268)} 244L${x(290)} 282`)
  both('frontao', (x) => oval(x(218), 242, 13, 18))
  for (const px of [123, 330]) {
    both('frontao', (x) => line(x(px - 11), 282, x(px - 11), 258, x(px + 11), 258, x(px + 11), 282))
    both('frontao', (x) => oval(x(px), 236, 14, 20))
    both('frontao', (x) => line(x(px), 216, x(px), 194))
  }

  // Painel de azulejos.
  add('azulejo', 'M475 330L475 255L497 245L500 205L528 168L556 205L559 245L581 255L581 330L475 330')
  add('azulejo', oval(528, 214, 20, 22), 'M492 312C510 262 546 262 564 312', 'M504 318C516 288 540 288 552 318')

  // Bandeiras.
  for (const [px, top, foot] of [[218, 150, 202], [838, 150, 202], [528, 40, 94]]) {
    add('bandeira', line(px, foot, px, top))
    add('bandeira', `M${px} ${top}C${px + 16} ${top - 8} ${px + 30} ${top + 10} ${px + 48} ${top + 2}L${px + 48} ${top + 30}C${px + 30} ${top + 38} ${px + 16} ${top + 20} ${px} ${top + 28}`)
  }
  return strokes
}

/** Posições horizontais de um traço (todos os caminhos usam pares "x y" absolutos). */
const xs = (d: string): number[] => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number).filter((_, i) => i % 2 === 0)

const EDGE = 30
const LAST = 1.7

/** Divide a fachada em duas metades que entram pelas bordas e se encontram no eixo. */
export function assemble(strokes: Stroke[]): Piece[] {
  const reach = AXIS - EDGE
  return ([-1, 1] as const).flatMap((side) => strokes.map((stroke) => {
    const values = xs(stroke.d)
    // Distância da borda até o começo do traço, vista do lado por onde ele chega.
    const from = side === -1 ? Math.min(...values) - EDGE : VIEW.width - EDGE - Math.max(...values)
    const delay = Math.round(Math.min(1, Math.max(0, from / reach)) * LAST * 100) / 100
    return { ...stroke, side, delay }
  }))
}

export const shouldShowIntro = (hash: string, seen: boolean): boolean => !seen && (hash === '' || hash === '#/')

const SEEN = 'sao-januario:intro'

const read = (): boolean => {
  try { return sessionStorage.getItem(SEEN) === '1' } catch { return false }
}

/** Mostra a intro e devolve como liberar a entrada quando o estádio estiver pronto. */
export function createIntro(root: HTMLElement, app: HTMLElement[]) {
  const button = root.querySelector('button')!
  const status = root.querySelector<HTMLElement>('[data-status]')!
  const svg = root.querySelector('svg')!
  const leave = () => {
    root.classList.add('leaving')
    for (const element of app) element.inert = false
    try { sessionStorage.setItem(SEEN, '1') } catch { /* sem armazenamento: a intro volta na próxima */ }
    window.setTimeout(() => { root.hidden = true }, 600)
  }

  if (!shouldShowIntro(location.hash, read())) {
    root.hidden = true
    return { progress: () => {}, ready: () => {}, fail: () => {} }
  }

  svg.setAttribute('viewBox', `0 0 ${VIEW.width} ${VIEW.height}`)
  const create = <K extends keyof SVGElementTagNameMap>(name: K, attributes: Record<string, string>) => {
    const element = document.createElementNS('http://www.w3.org/2000/svg', name)
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value)
    return element
  }
  const pieces = assemble(facadeStrokes())
  // Cada lado só aparece na sua metade, mesmo enquanto ainda está chegando.
  svg.replaceChildren(...([-1, 1] as const).flatMap((side) => {
    const id = side === -1 ? 'intro-left' : 'intro-right'
    const clip = create('clipPath', { id })
    const x = side === -1 ? AXIS - 4000 : AXIS
    clip.append(create('rect', { x: String(x), y: '-1000', width: '4000', height: '3000' }))
    const half = create('g', { 'clip-path': `url(#${id})`, class: side === -1 ? 'left' : 'right' })
    for (const piece of pieces.filter((p) => p.side === side)) {
      const path = create('path', { d: piece.d, pathLength: '1', class: piece.part })
      path.style.animationDelay = `${piece.delay}s`
      half.append(path)
    }
    return [clip, half]
  }))
  for (const element of app) element.inert = true
  button.addEventListener('click', leave)
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !root.hidden && !button.disabled) leave()
  })

  return {
    progress: (fraction: number) => { status.textContent = `Preparando o estádio, ${Math.round(fraction * 100)}%` },
    ready: () => {
      status.textContent = 'Escolha seu lugar e veja a vista do jogo.'
      button.disabled = false
      button.focus({ preventScroll: true })
    },
    // Sem estádio não há intro: sai da frente para a mensagem de erro aparecer.
    fail: leave,
  }
}
