import { crossPath } from './cross'

/** A fachada de São Januário em traços e formas pintadas, com as cores dela. */
export type Part = 'chao' | 'corpo' | 'portal' | 'janela' | 'frontao' | 'azulejo' | 'bandeira' | 'parede' | 'vidro' | 'brasao'
/** Forma pintada (preenchida) em vez de linha. */
export type Fill = 'parede' | 'vidro' | 'azulejo' | 'verde' | 'ouro' | 'mar' | 'rubro' | 'preto' | 'branco'
export type Stroke = { d: string; part: Part; fill?: Fill }

/** Cores de verdade das bandeiras e do brasão (a paleta da fachada não tem vermelho, as bandeiras têm). */
export const FLAG_COLORS = {
  verde: '#0b8a3e',
  ouro: '#ffd21f',
  mar: '#1b3f9f',
  rubro: '#d3202f',
  preto: '#0b0b0d',
  branco: '#ffffff',
}

/** Cores da própria fachada: parede creme, molduras brancas, azulejos azuis e ferro escuro. */
export const PALETTE = {
  sky: '#0b2a5c',
  skyLight: '#16408a',
  wall: '#e2c18f',
  trim: '#fffbf0',
  shade: '#8a6a3a',
  glass: '#17263d',
  tile: '#2557b4',
  tileLight: '#a6c4f2',
  iron: '#10161f',
}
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

const FLAG = { w: 76, h: 48 }
/** Mastro (x), topo e pé, na ordem: Portugal, Brasil, clube. */
const FLAGS: [number, number, number][] = [[218, 150, 202], [528, 40, 94], [838, 150, 202]]
const SHIELD = 'M496 210L560 210L560 252C560 274 544 284 528 292C512 284 496 274 496 252Z'

export function facadeStrokes(): Stroke[] {
  const strokes: Stroke[] = []
  const fills: Stroke[] = []
  const paintAs = (part: Part, fill: Fill, ...paths: string[]) => {
    for (const d of paths) fills.push({ part, fill, d: d.endsWith('Z') ? d : d + 'Z' })
  }
  const paint = (fill: 'parede' | 'vidro' | 'azulejo', ...paths: string[]) => paintAs(fill, fill, ...paths)
  const paintBoth = (fill: 'parede' | 'vidro' | 'azulejo', draw: (x: (v: number) => number) => string) => paint(fill, draw((v) => v), draw(mirror))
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
  add('azulejo', 'M475 330L475 255L497 245L500 205L528 168L556 205L559 245L581 255L581 330L475 330', line(481, 308, 575, 308), line(481, 320, 575, 320))

  // Bandeiras: mastro e contorno; as cores vão nas formas pintadas.
  for (const [px, top, foot] of FLAGS) {
    add('bandeira', line(px, foot, px, top))
    add('bandeira', rect(px + 3, top + 2, FLAG.w, FLAG.h))
  }
  // Brasão: contorno do escudo, mastro do navio e ondas.
  add('brasao', SHIELD, line(528, 222, 528, 258), 'M512 280C518 276 522 284 528 280C534 276 538 284 544 280')

  // Formas pintadas: ficam por baixo de todas as linhas.
  paintBoth('parede', (x) => line(x(95), 745, x(95), 282, x(345), 282, x(345), 745))
  paint('parede', line(345, 745, 345, 282, 711, 282, 711, 745))
  paintBoth('parede', (x) => line(x(34), 745, x(34), 420, x(95), 420, x(95), 745))
  paint('parede', 'M345 282C372 282 374 262 374 232C380 214 420 224 436 214C446 202 446 188 446 176L440 150L472 144C478 132 500 116 528 94C556 116 578 132 584 144L616 150L610 176C610 188 610 202 620 214C636 224 676 214 682 232C682 262 684 282 711 282')
  paintBoth('parede', (x) => `M${x(165)} 282L${x(168)} 244C${x(180)} 190 ${x(256)} 190 ${x(268)} 244L${x(290)} 282`)
  paint('vidro', arched(AXIS, 745, 650, 135, 112))
  paintBoth('vidro', (x) => rect(Math.min(x(140), x(296)), 655, 156, 84))
  paintBoth('vidro', (x) => arched(x(218), 598, 558, 28))
  paintBoth('vidro', (x) => oval(x(218), 428, 19, 33))
  paintBoth('vidro', (x) => oval(x(160), 426, 16, 16))
  paintBoth('vidro', (x) => oval(x(276), 426, 16, 16))
  paintBoth('vidro', (x) => arched(x(64), 560, 500, 22))
  paint('vidro', rect(478, 372, 42, 48), rect(536, 372, 42, 48))
  paintBoth('vidro', (x) => rect(Math.min(x(380), x(405)), 365, 25, 90))
  paint('azulejo', 'M475 330L475 255L497 245L500 205L528 168L556 205L559 245L581 255L581 330')
  // Brasão sobre o painel de azulejos: escudo escuro, navio claro e a cruz na vela.
  paintAs('brasao', 'preto', SHIELD)
  paintAs('brasao', 'branco', line(508, 258, 548, 258, 541, 272, 515, 272), line(515, 224, 541, 224, 538, 256, 518, 256),
    crossPath(551, 221, 5.5))
  paintAs('brasao', 'rubro', crossPath(528, 240, 8))
  // Bandeiras: Portugal (verde e vermelho com a esfera), Brasil e a do clube (preto com a faixa branca).
  const [portugal, brasil, clube] = FLAGS.map(([px, top]) => ({ x: px + 3, y: top + 2 }))
  paintAs('bandeira', 'verde', line(portugal.x, portugal.y, portugal.x + 30, portugal.y, portugal.x + 30, portugal.y + FLAG.h, portugal.x, portugal.y + FLAG.h),
    line(brasil.x, brasil.y, brasil.x + FLAG.w, brasil.y, brasil.x + FLAG.w, brasil.y + FLAG.h, brasil.x, brasil.y + FLAG.h))
  paintAs('bandeira', 'rubro', line(portugal.x + 30, portugal.y, portugal.x + FLAG.w, portugal.y, portugal.x + FLAG.w, portugal.y + FLAG.h, portugal.x + 30, portugal.y + FLAG.h))
  paintAs('bandeira', 'ouro', oval(portugal.x + 30, portugal.y + 24, 10, 10),
    line(brasil.x + 38, brasil.y + 4, brasil.x + 70, brasil.y + 24, brasil.x + 38, brasil.y + 44, brasil.x + 6, brasil.y + 24))
  paintAs('bandeira', 'mar', oval(brasil.x + 38, brasil.y + 24, 11, 11))
  paintAs('bandeira', 'preto', line(clube.x, clube.y, clube.x + FLAG.w, clube.y, clube.x + FLAG.w, clube.y + FLAG.h, clube.x, clube.y + FLAG.h))
  paintAs('bandeira', 'branco', line(clube.x, clube.y, clube.x + 30, clube.y, clube.x + FLAG.w, clube.y + FLAG.h, clube.x + FLAG.w - 30, clube.y + FLAG.h))
  return [...fills, ...strokes]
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
