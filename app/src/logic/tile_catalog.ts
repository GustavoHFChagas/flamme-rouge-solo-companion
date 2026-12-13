import type { TerrainType, TileSpec, TileSquareSpec } from '../models/track';

function sq(
  terrain: TerrainType,
  lanes: 1 | 2 | 3 = 2,
  extra?: Partial<Pick<TileSquareSpec, 'isSharpTurn' | 'isRoundabout' | 'isAfterFinish'>>,
): TileSquareSpec {
  return {
    terrain,
    lanes,
    ...(extra?.isSharpTurn ? { isSharpTurn: true } : {}),
    ...(extra?.isRoundabout ? { isRoundabout: true } : {}),
    ...(extra?.isAfterFinish ? { isAfterFinish: true } : {}),
  };
}

function repeatSq(count: number, spec: TileSquareSpec): readonly TileSquareSpec[] {
  return Array.from({ length: count }, () => spec);
}

/**
 * Catálogo canônico de tiles físicos de Flamme Rouge:
 * - Base Game: a-u / A-U
 * - Peloton Expansion: 1-9 (lado frente e verso com sufixo 'b', ex.: 3b, 5b, 9b)
 * - Grand Tour Expansion: v/V (chegada larga 3 faixas), x/X, y/Y (rotatórias), z/Z (estreito)
 */
export const TILE_CATALOG: Readonly<Record<string, TileSpec>> = {
  // === BASE GAME LOWERCASE (Plano) ===
  a: {
    code: 'a',
    label: 'Start (Base 2 faixas)',
    isStraight: true,
    isStart: true,
    squares: [...repeatSq(4, sq('START', 2)), ...repeatSq(2, sq('FLAT', 2))],
  },
  b: { code: 'b', label: 'Reta b', isStraight: true, squares: repeatSq(6, sq('FLAT', 2)) },
  c: { code: 'c', label: 'Reta c', isStraight: true, squares: repeatSq(6, sq('FLAT', 2)) },
  d: { code: 'd', label: 'Reta d', isStraight: true, squares: repeatSq(6, sq('FLAT', 2)) },
  e: {
    code: 'e',
    label: 'Curva 90° e',
    isStraight: false,
    squares: repeatSq(2, sq('FLAT', 2, { isSharpTurn: true })),
  },
  f: { code: 'f', label: 'Reta f', isStraight: true, squares: repeatSq(6, sq('FLAT', 2)) },
  g: {
    code: 'g',
    label: 'Curva 90° g',
    isStraight: false,
    squares: repeatSq(2, sq('FLAT', 2, { isSharpTurn: true })),
  },
  h: { code: 'h', label: 'Curva 45° h', isStraight: false, squares: repeatSq(2, sq('FLAT', 2)) },
  i: {
    code: 'i',
    label: 'Curva 90° i',
    isStraight: false,
    squares: repeatSq(2, sq('FLAT', 2, { isSharpTurn: true })),
  },
  j: {
    code: 'j',
    label: 'Curva 90° j',
    isStraight: false,
    squares: repeatSq(2, sq('FLAT', 2, { isSharpTurn: true })),
  },
  k: { code: 'k', label: 'Curva 45° k', isStraight: false, squares: repeatSq(2, sq('FLAT', 2)) },
  l: { code: 'l', label: 'Reta l', isStraight: true, squares: repeatSq(6, sq('FLAT', 2)) },
  m: { code: 'm', label: 'Reta m', isStraight: true, squares: repeatSq(6, sq('FLAT', 2)) },
  n: { code: 'n', label: 'Reta n', isStraight: true, squares: repeatSq(6, sq('FLAT', 2)) },
  o: {
    code: 'o',
    label: 'Curva 90° o',
    isStraight: false,
    squares: repeatSq(2, sq('FLAT', 2, { isSharpTurn: true })),
  },
  p: {
    code: 'p',
    label: 'Curva 90° p',
    isStraight: false,
    squares: repeatSq(2, sq('FLAT', 2, { isSharpTurn: true })),
  },
  q: { code: 'q', label: 'Curva 45° q', isStraight: false, squares: repeatSq(2, sq('FLAT', 2)) },
  r: { code: 'r', label: 'Curva 45° r', isStraight: false, squares: repeatSq(2, sq('FLAT', 2)) },
  s: { code: 's', label: 'Curva 45° s', isStraight: false, squares: repeatSq(2, sq('FLAT', 2)) },
  t: { code: 't', label: 'Curva 45° t', isStraight: false, squares: repeatSq(2, sq('FLAT', 2)) },
  u: {
    code: 'u',
    label: 'Finish (Base)',
    isStraight: true,
    isFinish: true,
    squares: [sq('FLAT', 2), ...repeatSq(5, sq('FINISH', 2, { isAfterFinish: true }))],
  },

  // === BASE GAME UPPERCASE (Montanha / Descida) ===
  A: {
    code: 'A',
    label: 'Start A (Base)',
    isStraight: true,
    isStart: true,
    squares: [...repeatSq(4, sq('START', 2)), ...repeatSq(2, sq('FLAT', 2))],
  },
  B: {
    code: 'B',
    label: 'Descida B',
    isStraight: true,
    squares: [sq('FLAT', 2), ...repeatSq(4, sq('DESCENT', 2)), sq('FLAT', 2)],
  },
  C: {
    code: 'C',
    label: 'Subida C',
    isStraight: true,
    squares: [sq('FLAT', 2), sq('FLAT', 2), ...repeatSq(3, sq('ASCENT', 2)), sq('FLAT', 2)],
  },
  D: {
    code: 'D',
    label: 'Subida D',
    isStraight: true,
    squares: [sq('FLAT', 2), ...repeatSq(5, sq('ASCENT', 2))],
  },
  E: {
    code: 'E',
    label: 'Curva Subida E',
    isStraight: false,
    squares: repeatSq(2, sq('ASCENT', 2, { isSharpTurn: true })),
  },
  F: {
    code: 'F',
    label: 'Descida F',
    isStraight: true,
    squares: [sq('FLAT', 2), ...repeatSq(4, sq('DESCENT', 2)), sq('FLAT', 2)],
  },
  G: {
    code: 'G',
    label: 'Curva Subida G',
    isStraight: false,
    squares: repeatSq(2, sq('ASCENT', 2, { isSharpTurn: true })),
  },
  H: {
    code: 'H',
    label: 'Curva Descida H',
    isStraight: false,
    squares: repeatSq(2, sq('DESCENT', 2)),
  },
  I: {
    code: 'I',
    label: 'Curva 90° I',
    isStraight: false,
    squares: repeatSq(2, sq('FLAT', 2, { isSharpTurn: true })),
  },
  J: {
    code: 'J',
    label: 'Curva 90° J',
    isStraight: false,
    squares: repeatSq(2, sq('FLAT', 2, { isSharpTurn: true })),
  },
  K: {
    code: 'K',
    label: 'Curva Subida K',
    isStraight: false,
    squares: repeatSq(2, sq('ASCENT', 2)),
  },
  L: {
    code: 'L',
    label: 'Subida+Descida L',
    isStraight: true,
    squares: [...repeatSq(3, sq('ASCENT', 2)), ...repeatSq(3, sq('DESCENT', 2))],
  },
  M: {
    code: 'M',
    label: 'Subida M',
    isStraight: true,
    squares: [sq('FLAT', 2), ...repeatSq(4, sq('ASCENT', 2)), sq('FLAT', 2)],
  },
  N: {
    code: 'N',
    label: 'Subida N (6 casas)',
    isStraight: true,
    squares: repeatSq(6, sq('ASCENT', 2)),
  },
  O: {
    code: 'O',
    label: 'Curva Subida O',
    isStraight: false,
    squares: repeatSq(2, sq('ASCENT', 2, { isSharpTurn: true })),
  },
  P: {
    code: 'P',
    label: 'Curva 90° Descida P',
    isStraight: false,
    squares: repeatSq(2, sq('DESCENT', 2, { isSharpTurn: true })),
  },
  Q: {
    code: 'Q',
    label: 'Curva Subida Q',
    isStraight: false,
    squares: repeatSq(2, sq('ASCENT', 2)),
  },
  R: {
    code: 'R',
    label: 'Curva Subida R',
    isStraight: false,
    squares: repeatSq(2, sq('ASCENT', 2)),
  },
  S: { code: 'S', label: 'Curva 45° S', isStraight: false, squares: repeatSq(2, sq('FLAT', 2)) },
  T: { code: 'T', label: 'Curva 45° T', isStraight: false, squares: repeatSq(2, sq('FLAT', 2)) },
  U: {
    code: 'U',
    label: 'Ascent Finish U',
    isStraight: true,
    isFinish: true,
    squares: [
      ...repeatSq(2, sq('ASCENT', 2)),
      ...repeatSq(4, sq('FINISH', 2, { isAfterFinish: true })),
    ],
  },

  // === PELOTON EXPANSION (1-9, frente e verso 'b') ===
  '1': {
    code: '1',
    label: 'Start Peloton (3 faixas)',
    isStraight: true,
    isStart: true,
    squares: [...repeatSq(4, sq('START', 3)), ...repeatSq(2, sq('FLAT', 2))],
  },
  '2': {
    code: '2',
    label: 'Breakaway 2',
    isStraight: true,
    squares: repeatSq(6, sq('FLAT', 2)),
  },
  '3': {
    code: '3',
    label: 'Supply Zone 3',
    isStraight: true,
    squares: [sq('FLAT', 2), ...repeatSq(5, sq('SUPPLY', 3))],
  },
  '3b': {
    code: '3b',
    label: 'Cobblestones 3 (verso)',
    isStraight: true,
    squares: [sq('FLAT', 2), ...repeatSq(4, sq('COBBLESTONES', 1)), sq('FLAT', 2)],
  },
  '4': {
    code: '4',
    label: 'Supply Zone 4',
    isStraight: true,
    squares: [sq('FLAT', 2), ...repeatSq(5, sq('SUPPLY', 3))],
  },
  '4b': {
    code: '4b',
    label: 'Cobblestones 4 (verso)',
    isStraight: true,
    squares: [sq('FLAT', 2), ...repeatSq(4, sq('COBBLESTONES', 1)), sq('FLAT', 2)],
  },
  '5': {
    code: '5',
    label: 'Cobblestones 5 (6 casas)',
    isStraight: true,
    squares: repeatSq(6, sq('COBBLESTONES', 1)),
  },
  '5b': {
    code: '5b',
    label: 'Cobblestones 5 (verso)',
    isStraight: true,
    squares: [
      ...repeatSq(2, sq('FLAT', 2)),
      ...repeatSq(2, sq('COBBLESTONES', 1)),
      ...repeatSq(2, sq('FLAT', 2)),
    ],
  },
  '6': {
    code: '6',
    label: 'Cobblestones 6',
    isStraight: true,
    squares: [
      sq('FLAT', 2),
      ...repeatSq(3, sq('COBBLESTONES', 1)),
      ...repeatSq(2, sq('FLAT', 2)),
    ],
  },
  '6b': {
    code: '6b',
    label: 'Cobblestones 6 (verso)',
    isStraight: true,
    squares: [sq('FLAT', 2), ...repeatSq(5, sq('COBBLESTONES', 1))],
  },
  '7': {
    code: '7',
    label: 'Cobblestones 7',
    isStraight: true,
    squares: [sq('FLAT', 2), ...repeatSq(4, sq('COBBLESTONES', 1)), sq('FLAT', 2)],
  },
  '7b': {
    code: '7b',
    label: 'Cobblestones 7 (verso)',
    isStraight: true,
    squares: [
      sq('FLAT', 2),
      ...repeatSq(3, sq('COBBLESTONES', 1)),
      ...repeatSq(2, sq('FLAT', 2)),
    ],
  },
  '8': {
    code: '8',
    label: 'Cobblestones 8 (2 faixas)',
    isStraight: true,
    squares: [
      sq('FLAT', 2),
      ...repeatSq(3, sq('COBBLESTONES', 2)),
      ...repeatSq(2, sq('FLAT', 2)),
    ],
  },
  '8b': {
    code: '8b',
    label: 'Cobblestones 8 (verso 1 faixa)',
    isStraight: true,
    squares: [
      sq('FLAT', 2),
      ...repeatSq(3, sq('COBBLESTONES', 1)),
      ...repeatSq(2, sq('FLAT', 2)),
    ],
  },
  '9': {
    code: '9',
    label: 'Bonus Supply 9',
    isStraight: false,
    squares: repeatSq(2, sq('SUPPLY', 3)),
  },
  '9b': {
    code: '9b',
    label: 'Bonus Flat 9 (verso)',
    isStraight: false,
    squares: repeatSq(2, sq('FLAT', 2)),
  },

  // === GRAND TOUR EXPANSION (v/V, x/X, y/Y, z/Z) ===
  v: {
    code: 'v',
    label: 'Finish Larga v (3 faixas)',
    isStraight: true,
    isFinish: true,
    squares: [sq('FLAT', 3), ...repeatSq(5, sq('FINISH', 3, { isAfterFinish: true }))],
  },
  V: {
    code: 'V',
    label: 'Ascent Finish V (3 faixas)',
    isStraight: true,
    isFinish: true,
    squares: [
      ...repeatSq(2, sq('ASCENT', 3)),
      ...repeatSq(4, sq('FINISH', 3, { isAfterFinish: true })),
    ],
  },
  x: {
    code: 'x',
    label: 'Rotatória x',
    isStraight: false,
    squares: repeatSq(6, sq('FLAT', 2, { isRoundabout: true })),
  },
  X: {
    code: 'X',
    label: 'Rotatória X',
    isStraight: false,
    squares: repeatSq(6, sq('FLAT', 2, { isRoundabout: true })),
  },
  y: {
    code: 'y',
    label: 'Rotatória y',
    isStraight: false,
    squares: repeatSq(6, sq('FLAT', 2, { isRoundabout: true })),
  },
  Y: {
    code: 'Y',
    label: 'Rotatória Y',
    isStraight: false,
    squares: repeatSq(6, sq('FLAT', 2, { isRoundabout: true })),
  },
  z: {
    code: 'z',
    label: 'Estreito / Chicane z',
    isStraight: false,
    squares: [
      sq('FLAT', 2),
      ...repeatSq(3, sq('COBBLESTONES', 1)),
      ...repeatSq(2, sq('FLAT', 2)),
    ],
  },
  Z: {
    code: 'Z',
    label: 'Estreito / Chicane Z',
    isStraight: false,
    squares: [
      sq('FLAT', 2),
      ...repeatSq(3, sq('COBBLESTONES', 1)),
      ...repeatSq(2, sq('FLAT', 2)),
    ],
  },
};

/**
 * Converte uma string de setup (com espaços como "1 2 5b x e n 3 v" ou compacta "125xen3v")
 * em lista de códigos de tiles canônicos.
 */
export function parseSetupString(raw: string): readonly string[] {
  const trimmed = raw.trim();
  if (!trimmed) {
    return [];
  }

  if (/\s/.test(trimmed)) {
    return trimmed
      .split(/\s+/)
      .map((token) => token.trim())
      .filter((token) => token.length > 0);
  }

  const tokens: string[] = [];
  let idx = 0;
  while (idx < trimmed.length) {
    const ch = trimmed[idx];
    const next = trimmed[idx + 1];
    if (ch && next === 'b' && /[1-9]/.test(ch)) {
      tokens.push(`${ch}b`);
      idx += 2;
      continue;
    }
    if (ch) {
      tokens.push(ch);
    }
    idx += 1;
  }
  return tokens;
}
