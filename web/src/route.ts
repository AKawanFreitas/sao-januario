/** Cada tela tem um endereço: o botão voltar do celular funciona e um lugar pode ser compartilhado. */
export type Route =
  | { screen: 'stadium' }
  | { screen: 'facade' }
  | { screen: 'sector'; id: string }
  | { screen: 'seat'; id: string }

export function formatRoute(route: Route): string {
  if (route.screen === 'facade') return '#/fachada'
  if (route.screen === 'sector') return `#/setor/${route.id}`
  if (route.screen === 'seat') return `#/lugar/${route.id}`
  return '#/'
}

export function parseRoute(hash: string): Route {
  const [, kind, id] = hash.split('/')
  if (kind === 'fachada') return { screen: 'facade' }
  if (kind === 'setor' && id) return { screen: 'sector', id }
  if (kind === 'lugar' && id) return { screen: 'seat', id }
  return { screen: 'stadium' }
}

/** Texto do botão de voltar: diz para onde ele leva. Na tela inicial não há para onde voltar. */
export function backLabel(screen: Route['screen']): string | null {
  if (screen === 'stadium') return null
  return screen === 'seat' ? 'Setor' : 'Estádio'
}

/** Para onde o menu leva: tocar na tela em que já se está funciona como sair dela. */
export function menuTarget(current: Route, target: Route): Route {
  const same = current.screen === target.screen && (current.screen !== 'sector' || current.id === (target as { id?: string }).id)
  return same && target.screen !== 'stadium' ? { screen: 'stadium' } : target
}
