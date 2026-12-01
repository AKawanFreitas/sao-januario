/** Cor de cada setor, a mesma no menu e no 3D (inspirada no mapa de setores). */
const COLORS: Record<string, string> = {
  social: '#2f80ed',
  tribuna: '#f2780c',
  vip: '#f2c100',
  camarote: '#14a3a3',
  arquibancada: '#d6a35c',
  visitante: '#9b6dd6',
}

export const sectorColor = (id: string): string => COLORS[id] ?? '#8a8f96'
