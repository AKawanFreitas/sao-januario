/** Intro: a fachada de São Januário traçada como num azulejo. */
export type Part = 'chao' | 'corpo' | 'portal' | 'janela' | 'frontao' | 'azulejo' | 'bandeira'
export type Stroke = { d: string; delay: number; part: Part }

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
  const add = (part: Part, delay: number, ...paths: string[]) => {
    for (const d of paths) strokes.push({ part, delay, d })
  }
  const both = (part: Part, delay: number, draw: (x: (v: number) => number) => string) =>
    add(part, delay, draw((v) => v), draw(mirror))

  add('chao', 0, line(30, 745, 1030, 745), line(60, 756, 1000, 756))
  // Pavilhões, pilastras e cornijas.
  both('corpo', 0.15, (x) => line(x(95), 745, x(95), 282, x(345), 282, x(345), 745))
  both('corpo', 0.3, (x) => line(x(128), 745, x(128), 282))
  both('corpo', 0.3, (x) => line(x(312), 745, x(312), 282))
  both('corpo', 0.5, (x) => line(x(84), 470, x(356), 470))
  both('corpo', 0.5, (x) => line(x(84), 298, x(356), 298))
  both('corpo', 0.55, (x) => line(x(84), 484, x(356), 484))
  // Alas laterais.
  both('corpo', 0.35, (x) => line(x(95), 420, x(34), 420, x(34), 745))
  both('janela', 0.9, (x) => arched(x(64), 560, 500, 22))

  // Portal.
  add('portal', 0.45, arched(AXIS, 745, 650, 170, 140), arched(AXIS, 745, 650, 135, 112))
  both('portal', 0.7, (x) => line(x(346), 650, x(407), 650))
  for (const px of [438, 483, 528, 573, 618]) add('portal', 0.95, line(px, 745, px, 672))
  add('portal', 1, line(393, 690, 663, 690))
  both('portal', 1.1, (x) => oval(x(430), 718, 22, 22))

  // Janelas e sacadas dos pavilhões.
  both('janela', 0.75, (x) => rect(Math.min(x(140), x(296)), 655, 156, 84))
  both('janela', 0.85, (x) => line(x(188), 739, x(188), 655))
  both('janela', 0.85, (x) => line(x(248), 739, x(248), 655))
  both('janela', 1, (x) => rect(Math.min(x(160), x(276)), 598, 116, 32))
  both('janela', 1.1, (x) => arched(x(218), 598, 558, 28))
  both('janela', 1.25, (x) => oval(x(218), 428, 19, 33))
  both('janela', 1.35, (x) => oval(x(160), 426, 16, 16))
  both('janela', 1.35, (x) => oval(x(276), 426, 16, 16))

  // Centro: sacada, janelas e o pequeno frontão.
  add('janela', 1.15, rect(420, 420, 216, 60))
  for (let px = 438; px <= 618; px += 20) add('janela', 1.3, line(px, 420, px, 480))
  add('janela', 1.3, rect(478, 372, 42, 48), rect(536, 372, 42, 48), line(468, 358, 528, 308, 588, 358, 468, 358))
  both('janela', 1.4, (x) => rect(Math.min(x(380), x(405)), 365, 25, 90))
  both('janela', 1.5, (x) => line(x(374), 362, x(392), 338, x(411), 362))

  // Frontão curvo, volutas e pináculos.
  add('frontao', 1.55,
    `M345 282C372 282 374 262 374 232C380 214 420 224 436 214C446 202 446 188 446 176L440 150L472 144C478 132 500 116 528 94C556 116 578 132 584 144L616 150L610 176C610 188 610 202 620 214C636 224 676 214 682 232C682 262 684 282 711 282`)
  both('frontao', 1.8, (x) => oval(x(398), 244, 28, 28))
  both('frontao', 1.85, (x) => oval(x(398), 244, 13, 13))
  both('frontao', 1.8, (x) =>
    `M${x(165)} 282L${x(168)} 244C${x(180)} 190 ${x(256)} 190 ${x(268)} 244L${x(290)} 282`)
  both('frontao', 1.9, (x) => oval(x(218), 242, 13, 18))
  for (const px of [123, 330]) {
    both('frontao', 1.95, (x) => line(x(px - 11), 282, x(px - 11), 258, x(px + 11), 258, x(px + 11), 282))
    both('frontao', 2.05, (x) => oval(x(px), 236, 14, 20))
    both('frontao', 2.1, (x) => line(x(px), 216, x(px), 194))
  }

  // Painel de azulejos.
  add('azulejo', 2.05, 'M475 330L475 255L497 245L500 205L528 168L556 205L559 245L581 255L581 330L475 330')
  add('azulejo', 2.2, oval(528, 214, 20, 22), 'M492 312C510 262 546 262 564 312', 'M504 318C516 288 540 288 552 318')

  // Bandeiras.
  for (const [px, top, foot] of [[218, 150, 202], [838, 150, 202], [528, 40, 94]]) {
    add('bandeira', 2.35, line(px, foot, px, top))
    add('bandeira', 2.5, `M${px} ${top}C${px + 16} ${top - 8} ${px + 30} ${top + 10} ${px + 48} ${top + 2}L${px + 48} ${top + 30}C${px + 30} ${top + 38} ${px + 16} ${top + 20} ${px} ${top + 28}`)
  }
  return strokes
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
  svg.replaceChildren(...facadeStrokes().map(({ d, delay, part }) => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', d)
    path.setAttribute('pathLength', '1')
    path.setAttribute('class', part)
    path.style.animationDelay = `${delay}s`
    return path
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
