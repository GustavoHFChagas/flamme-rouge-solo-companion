export interface RngPort {
  nextInt(maxExclusive: number): number;
  roll2d6(): number;
}

export function createBrowserRng(): RngPort {
  const nextInt = (maxExclusive: number): number => {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    const value = array[0] ?? 0;
    return value % maxExclusive;
  };
  return {
    nextInt,
    roll2d6(): number {
      return nextInt(6) + 1 + (nextInt(6) + 1);
    },
  };
}

/**
 * Gerador determinístico (Mulberry32) para testes e replays reproduzíveis.
 */
export function createSeededRng(seed: number): RngPort {
  let state = seed >>> 0;
  const nextInt = (maxExclusive: number): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const result = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return Math.floor(result * maxExclusive);
  };
  return {
    nextInt,
    roll2d6(): number {
      return nextInt(6) + 1 + (nextInt(6) + 1);
    },
  };
}
