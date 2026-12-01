/**
 * Cruz pátea (a da Ordem de Cristo, usada pelo Vasco), com raio 1: a cintura é estreita no centro e
 * cada braço abre em curva côncava até uma ponta reta, quase da largura de metade do quadrado.
 */

/** Meia largura do braço a `distance` do centro, de 0 (cintura) a 1 (ponta). */
export const armHalfWidth = (distance: number): number => 0.12 + 0.36 * distance ** 1.7

const STEPS = 5
const WAIST = 0.12

/** Um braço, de cima: sobe pelo lado esquerdo, cruza a ponta e desce pelo direito, sem repetir a cintura. */
const ARM: [number, number][] = []
for (let i = 0; i <= STEPS; i++) ARM.push([-armHalfWidth(i / STEPS), -(WAIST + ((1 - WAIST) * i) / STEPS)])
for (let i = STEPS; i >= 1; i--) ARM.push([armHalfWidth(i / STEPS), -(WAIST + ((1 - WAIST) * i) / STEPS)])

/** Gira 90 graus no sentido horário (o eixo y da tela aponta para baixo). */
const turn = ([x, y]: [number, number]): [number, number] => [-y, x]

const arms: [number, number][][] = [ARM]
for (let i = 1; i < 4; i++) arms.push(arms[i - 1].map(turn))

export const PATEE: [number, number][] = arms.flat()

const round = (v: number) => Math.round(v * 100) / 100

/** Caminho fechado da cruz, centrada em (cx, cy) e com `radius` de ponta a centro. */
export function crossPath(cx: number, cy: number, radius: number): string {
  return PATEE.map(([x, y], i) => `${i ? 'L' : 'M'}${round(cx + x * radius)} ${round(cy + y * radius)}`).join('') + 'Z'
}
