/** Letras de 5 colunas por 7 linhas (de cima para baixo), usadas nos desenhos das arquibancadas. */
export const GLYPHS: Record<string, string[]> = {
  V: ['10001', '10001', '10001', '10001', '01010', '01010', '00100'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  S: ['11111', '10000', '10000', '11111', '00001', '00001', '11111'],
  C: ['11111', '10000', '10000', '10000', '10000', '10000', '11111'],
  O: ['11111', '10001', '10001', '10001', '10001', '10001', '11111'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  G: ['11111', '10000', '10000', '10111', '10001', '10001', '11111'],
}

/** A casa (coluna `col`, linha `line`) da letra está preenchida? */
export const filled = (letter: string, col: number, line: number): boolean => GLYPHS[letter]?.[line]?.[col] === '1'
