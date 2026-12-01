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
