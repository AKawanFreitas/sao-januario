import { describe, expect, it } from 'vitest'
import html from '../index.html?raw'

const dock = html.slice(html.indexOf('<footer id="dock">'), html.indexOf('</footer>'))
const intro = html.slice(html.indexOf('<section id="intro"'), html.indexOf('</section>'))

describe('créditos', () => {
  it('o rodapé do sistema diz quem desenvolveu', () => {
    expect(dock).toContain('Desenvolvido por Antonio Kawan')
  })
  it('o rodapé do sistema não traz mais a frase dos colaboradores do mapa', () => {
    expect(dock).not.toMatch(/colaboradores/i)
    expect(dock).not.toMatch(/OpenStreetMap/i)
  })
  it('a fonte do mapa continua citada, como a licença exige, na tela de intro', () => {
    expect(intro).toContain('OpenStreetMap')
    expect(intro).toMatch(/©/)
  })
  it('a demonstração continua marcada como não oficial', () => {
    expect(dock).toMatch(/não oficial/i)
    expect(intro).toMatch(/não oficial/i)
  })
})
