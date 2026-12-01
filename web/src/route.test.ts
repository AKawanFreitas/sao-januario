import { describe, expect, it } from 'vitest'
import { formatRoute, parseRoute, type Route } from './route'

describe('endereço da tela', () => {
  const routes: Route[] = [
    { screen: 'stadium' }, { screen: 'facade' }, { screen: 'sector', id: 'vip' }, { screen: 'seat', id: 'vip-F3-L12' },
  ]
  it('vai e volta sem perder nada', () => {
    for (const route of routes) expect(parseRoute(formatRoute(route))).toEqual(route)
  })
  it('endereço desconhecido abre o estádio', () => {
    expect(parseRoute('')).toEqual({ screen: 'stadium' })
    expect(parseRoute('#/qualquer')).toEqual({ screen: 'stadium' })
    expect(parseRoute('#/setor/')).toEqual({ screen: 'stadium' })
  })
})
