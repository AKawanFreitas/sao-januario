import { describe, expect, it } from 'vitest'
import config from '../vite.config'

describe('configuração para hospedar em subpasta', () => {
  it('usa caminhos relativos, para o site funcionar em /sao-januario/ e em qualquer endereço', () => {
    expect(config.base).toBe('./')
  })
})
