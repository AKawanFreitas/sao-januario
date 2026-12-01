import { describe, expect, it } from 'vitest'
import { backLabel, formatRoute, menuTarget, parseRoute, type Route } from './route'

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

describe('sair da tela', () => {
  it('o botão de voltar diz para onde leva', () => {
    expect(backLabel('stadium')).toBeNull()
    expect(backLabel('sector')).toBe('Estádio')
    expect(backLabel('facade')).toBe('Estádio')
    expect(backLabel('seat')).toBe('Setor')
  })
  it('tocar no setor em que já está leva de volta ao estádio', () => {
    expect(menuTarget({ screen: 'sector', id: 'vip' }, { screen: 'sector', id: 'vip' })).toEqual({ screen: 'stadium' })
    expect(menuTarget({ screen: 'facade' }, { screen: 'facade' })).toEqual({ screen: 'stadium' })
  })
  it('tocar em outro setor troca de setor, e do estádio abre o setor', () => {
    expect(menuTarget({ screen: 'sector', id: 'vip' }, { screen: 'sector', id: 'social' })).toEqual({ screen: 'sector', id: 'social' })
    expect(menuTarget({ screen: 'stadium' }, { screen: 'sector', id: 'vip' })).toEqual({ screen: 'sector', id: 'vip' })
    expect(menuTarget({ screen: 'stadium' }, { screen: 'stadium' })).toEqual({ screen: 'stadium' })
  })
})
