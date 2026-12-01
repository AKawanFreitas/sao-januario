import { startArt } from './art'
import { assemble, facadeStrokes } from './facade'

/** Mostra a intro em toda abertura e devolve como liberar a entrada quando o estádio estiver pronto. */
export function createIntro(root: HTMLElement, app: HTMLElement[]) {
  const button = root.querySelector('button')!
  const status = root.querySelector<HTMLElement>('[data-status]')!
  const canvas = root.querySelector('canvas')!
  const art = root.querySelector<HTMLElement>('.art')!
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const drawing = startArt(canvas, art, assemble(facadeStrokes()), reduced)
  const leave = () => {
    root.classList.add('leaving')
    for (const element of app) element.inert = false
    // Termina o desenho junto com o sumiço da tela.
    window.setTimeout(() => { root.hidden = true; drawing.stop() }, 600)
  }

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
