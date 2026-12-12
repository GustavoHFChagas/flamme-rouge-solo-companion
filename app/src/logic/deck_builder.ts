import type { CardPower, EnergyCard, RiderDeck, SpecialistId } from '../models/deck';
import type { RiderProfile } from '../models/tour';

export type NextIntFn = (maxExclusive: number) => number;

interface CardTemplate {
  readonly value: number;
  readonly isRedAscent?: boolean;
  readonly ascentBonus?: 0 | 1;
  readonly isAttack29?: boolean;
  readonly isStrongDescent?: boolean;
  readonly power?: CardPower;
}

function makeCard(id: string, tpl: CardTemplate, isExhaustion = false): EnergyCard {
  const isRedAscent = tpl.isRedAscent ?? false;
  const ascentBonus = tpl.ascentBonus ?? 0;
  const isAttack29 = tpl.isAttack29 ?? false;
  const isStrongDescent = tpl.isStrongDescent ?? false;
  const power = tpl.power ?? 'NONE';

  let label = isExhaustion ? '2 (Exh)' : String(tpl.value);
  if (isAttack29) {
    label = '2/9!';
  } else if (ascentBonus === 1) {
    label = `${tpl.value}+`;
  } else if (isRedAscent) {
    label = `${tpl.value}▲`;
  } else if (isStrongDescent) {
    label = `${tpl.value}[7▼]`;
  }

  return {
    id,
    value: tpl.value,
    label,
    isExhaustion,
    isRedAscent,
    ascentBonus,
    isAttack29,
    isStrongDescent,
    power,
  };
}

export function createExhaustionCard(id: string): EnergyCard {
  return makeCard(id, { value: 2 }, true);
}

/**
 * Embaralhamento puro Fisher-Yates usando fonte de RNG injetada.
 */
export function shuffleCards<T>(items: readonly T[], nextInt: NextIntFn): readonly T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = nextInt(i + 1);
    const tmp = copy[i];
    const swap = copy[j];
    if (tmp !== undefined && swap !== undefined) {
      copy[i] = swap;
      copy[j] = tmp;
    }
  }
  return copy;
}

const BASE_PROFILE_CARDS: Readonly<Record<RiderProfile, readonly CardTemplate[]>> = {
  ROULEUR: [
    ...Array.from({ length: 3 }, () => ({ value: 3 })),
    ...Array.from({ length: 3 }, () => ({ value: 4 })),
    ...Array.from({ length: 3 }, () => ({ value: 5 })),
    ...Array.from({ length: 3 }, () => ({ value: 6 })),
    ...Array.from({ length: 3 }, () => ({ value: 7 })),
  ],
  // Padrão oficial adotado: 3x (2, 3, 4, 5, 9) = soma 69
  SPRINTEUR: [
    ...Array.from({ length: 3 }, () => ({ value: 2 })),
    ...Array.from({ length: 3 }, () => ({ value: 3 })),
    ...Array.from({ length: 3 }, () => ({ value: 4 })),
    ...Array.from({ length: 3 }, () => ({ value: 5 })),
    ...Array.from({ length: 3 }, () => ({ value: 9 })),
  ],
  BAROUDEUR: [
    ...Array.from({ length: 3 }, () => ({ value: 2 })),
    ...Array.from({ length: 3 }, () => ({ value: 3 })),
    ...Array.from({ length: 3 }, () => ({ value: 5 })),
    ...Array.from({ length: 3 }, () => ({ value: 6, isRedAscent: true })),
    ...Array.from({ length: 3 }, () => ({ value: 8 })),
  ],
  PUNCHEUR: [
    ...Array.from({ length: 3 }, () => ({ value: 2 })),
    ...Array.from({ length: 3 }, () => ({ value: 3 })),
    ...Array.from({ length: 3 }, () => ({ value: 4 })),
    ...Array.from({ length: 3 }, () => ({ value: 7, isRedAscent: true })),
    ...Array.from({ length: 3 }, () => ({ value: 8 })),
  ],
  GRIMPEUR: [
    ...Array.from({ length: 3 }, () => ({ value: 2 })),
    ...Array.from({ length: 3 }, () => ({ value: 3 })),
    ...Array.from({ length: 3 }, () => ({ value: 5 })),
    ...Array.from({ length: 3 }, () => ({ value: 6, isRedAscent: true })),
    ...Array.from({ length: 3 }, () => ({ value: 7, isRedAscent: true })),
  ],
  PELOTON: [
    ...Array.from({ length: 2 }, () => ({ value: 9, isAttack29: true })),
    ...Array.from({ length: 3 }, () => ({ value: 3 })),
    ...Array.from({ length: 3 }, () => ({ value: 4 })),
    ...Array.from({ length: 3 }, () => ({ value: 5 })),
    ...Array.from({ length: 3 }, () => ({ value: 6 })),
    ...Array.from({ length: 3 }, () => ({ value: 7 })),
  ],
};

interface SpecialistSwap {
  readonly removeValues: readonly number[];
  readonly addCards: readonly CardTemplate[];
}

type NonPelotonProfile = Exclude<RiderProfile, 'PELOTON'>;

/**
 * Fórmulas de troca dos 12 Especialistas (Rules_2026.06.pdf p. 2 — Grand Tour Extension).
 */
const SPECIALIST_SWAPS: Readonly<
  Record<SpecialistId, Readonly<Record<NonPelotonProfile, SpecialistSwap>>>
> = {
  ROULEUR_BAROUDEUR: {
    ROULEUR: {
      removeValues: [3, 5, 6, 6, 7],
      addCards: [
        { value: 5, power: 'RELENTLESS' },
        { value: 6, power: 'BREAKAWAY' },
        { value: 6, power: 'BREAKAWAY' },
        { value: 7, power: 'RELENTLESS' },
      ],
    },
    SPRINTEUR: {
      removeValues: [2, 3, 5, 5, 9],
      addCards: [
        { value: 5, power: 'RELENTLESS' },
        { value: 6, power: 'BREAKAWAY' },
        { value: 6, power: 'BREAKAWAY' },
        { value: 7, power: 'RELENTLESS' },
      ],
    },
    BAROUDEUR: {
      removeValues: [2, 5, 6, 6, 8],
      addCards: [
        { value: 5, power: 'RELENTLESS' },
        { value: 6, isRedAscent: true, power: 'BREAKAWAY' },
        { value: 6, isRedAscent: true, power: 'BREAKAWAY' },
        { value: 7, power: 'RELENTLESS' },
      ],
    },
    PUNCHEUR: {
      removeValues: [4, 4, 4, 7, 8],
      addCards: [
        { value: 5, power: 'RELENTLESS' },
        { value: 6, power: 'BREAKAWAY' },
        { value: 6, power: 'BREAKAWAY' },
        { value: 7, power: 'RELENTLESS' },
      ],
    },
    GRIMPEUR: {
      removeValues: [3, 5, 6, 6, 7],
      addCards: [
        { value: 5, power: 'RELENTLESS' },
        { value: 6, isRedAscent: true, power: 'BREAKAWAY' },
        { value: 6, isRedAscent: true, power: 'BREAKAWAY' },
        { value: 7, power: 'RELENTLESS' },
      ],
    },
  },
  ROULEUR_FLANDRIEN: {
    ROULEUR: {
      removeValues: [3, 4, 5, 6, 7],
      addCards: [3, 4, 5, 6, 7].map((v) => ({ value: v, power: 'CHASE' as const })),
    },
    SPRINTEUR: {
      removeValues: [2, 3, 3, 5, 9],
      addCards: [3, 4, 5, 6, 7].map((v) => ({ value: v, power: 'CHASE' as const })),
    },
    BAROUDEUR: {
      removeValues: [3, 3, 5, 6, 8],
      addCards: [3, 4, 5, 6, 7].map((v) => ({ value: v, power: 'CHASE' as const })),
    },
    PUNCHEUR: {
      removeValues: [3, 3, 4, 7, 8],
      addCards: [3, 4, 5, 6, 7].map((v) => ({ value: v, power: 'CHASE' as const })),
    },
    GRIMPEUR: {
      removeValues: [2, 5, 5, 6, 7],
      addCards: [3, 4, 5, 6, 7].map((v) => ({ value: v, power: 'CHASE' as const })),
    },
  },
  ROULEUR_GRIMPEUR: {
    ROULEUR: {
      removeValues: [3, 3, 3, 6, 6, 6],
      addCards: [
        { value: 3 },
        { value: 3 },
        { value: 3 },
        { value: 6, isRedAscent: true, power: 'STRONG_ASCENT' },
        { value: 6, isRedAscent: true, power: 'STRONG_ASCENT' },
        { value: 6, isRedAscent: true, power: 'STRONG_ASCENT' },
      ],
    },
    SPRINTEUR: {
      removeValues: [2, 3, 3, 3, 4, 9],
      addCards: [
        { value: 3 },
        { value: 3 },
        { value: 3 },
        { value: 6, isRedAscent: true, power: 'STRONG_ASCENT' },
        { value: 6, isRedAscent: true, power: 'STRONG_ASCENT' },
        { value: 6, isRedAscent: true, power: 'STRONG_ASCENT' },
      ],
    },
    BAROUDEUR: {
      removeValues: [3, 3, 3, 5, 5, 8],
      addCards: [
        { value: 3 },
        { value: 3 },
        { value: 3 },
        { value: 6, isRedAscent: true, power: 'STRONG_ASCENT' },
        { value: 6, isRedAscent: true, power: 'STRONG_ASCENT' },
        { value: 6, isRedAscent: true, power: 'STRONG_ASCENT' },
      ],
    },
    PUNCHEUR: {
      removeValues: [2, 3, 3, 4, 7, 8],
      addCards: [
        { value: 3 },
        { value: 3 },
        { value: 3 },
        { value: 6, isRedAscent: true, power: 'STRONG_ASCENT' },
        { value: 6, isRedAscent: true, power: 'STRONG_ASCENT' },
        { value: 6, isRedAscent: true, power: 'STRONG_ASCENT' },
      ],
    },
    GRIMPEUR: {
      removeValues: [3, 3, 3, 6, 6, 6],
      addCards: [
        { value: 3 },
        { value: 3 },
        { value: 3 },
        { value: 6, isRedAscent: true, ascentBonus: 1, power: 'STRONG_ASCENT' },
        { value: 6, isRedAscent: true, ascentBonus: 1, power: 'STRONG_ASCENT' },
        { value: 6, isRedAscent: true, ascentBonus: 1, power: 'STRONG_ASCENT' },
      ],
    },
  },
  ROULEUR_DOMESTIQUE: {
    ROULEUR: {
      removeValues: [4, 4, 4],
      addCards: [4, 4, 4].map((v) => ({ value: v, power: 'RECOVERY' as const })),
    },
    SPRINTEUR: {
      removeValues: [2, 3, 4],
      addCards: [4, 4, 4].map((v) => ({ value: v, power: 'RECOVERY' as const })),
    },
    BAROUDEUR: {
      removeValues: [2, 5, 5],
      addCards: [4, 4, 4].map((v) => ({ value: v, power: 'RECOVERY' as const })),
    },
    PUNCHEUR: {
      removeValues: [4, 4, 4],
      addCards: [4, 4, 4].map((v) => ({ value: v, power: 'RECOVERY' as const })),
    },
    GRIMPEUR: {
      removeValues: [2, 5, 5],
      addCards: [4, 4, 4].map((v) => ({ value: v, power: 'RECOVERY' as const })),
    },
  },
  ROULEUR_ROULEUR: {
    ROULEUR: {
      removeValues: [5, 5, 6, 6],
      addCards: [5, 5, 6, 6].map((v) => ({ value: v, power: 'NIMBLE' as const })),
    },
    SPRINTEUR: {
      removeValues: [2, 3, 5, 9],
      addCards: [5, 5, 6, 6].map((v) => ({ value: v, power: 'NIMBLE' as const })),
    },
    BAROUDEUR: {
      removeValues: [2, 6, 6, 8],
      addCards: [4, 6, 6, 6].map((v) => ({ value: v, power: 'NIMBLE' as const })),
    },
    PUNCHEUR: {
      removeValues: [3, 4, 7, 8],
      addCards: [4, 6, 6, 6].map((v) => ({ value: v, power: 'NIMBLE' as const })),
    },
    GRIMPEUR: {
      removeValues: [5, 5, 6, 6],
      addCards: [5, 5, 6, 6].map((v) => ({ value: v, power: 'NIMBLE' as const })),
    },
  },
  ROULEUR_PUNCHEUR: {
    ROULEUR: { removeValues: [4, 6], addCards: [{ value: 8, power: 'RELENTLESS' }] },
    SPRINTEUR: { removeValues: [3, 4], addCards: [{ value: 8, power: 'RELENTLESS' }] },
    BAROUDEUR: { removeValues: [3, 6], addCards: [{ value: 8, power: 'RELENTLESS' }] },
    PUNCHEUR: { removeValues: [2, 7], addCards: [{ value: 8, power: 'RELENTLESS' }] },
    GRIMPEUR: { removeValues: [3, 6], addCards: [{ value: 8, power: 'RELENTLESS' }] },
  },
  SPRINTEUR_DESCENDEUR: {
    ROULEUR: {
      removeValues: [4, 4, 4],
      addCards: [3, 3, 3].map((v) => ({
        value: v,
        isStrongDescent: true,
        power: 'STRONG_DESCENT' as const,
      })),
    },
    SPRINTEUR: {
      removeValues: [3, 3, 3],
      addCards: [3, 3, 3].map((v) => ({
        value: v,
        isStrongDescent: true,
        power: 'STRONG_DESCENT' as const,
      })),
    },
    BAROUDEUR: {
      removeValues: [2, 5, 5],
      addCards: [3, 3, 3].map((v) => ({
        value: v,
        isStrongDescent: true,
        power: 'STRONG_DESCENT' as const,
      })),
    },
    PUNCHEUR: {
      removeValues: [4, 4, 4],
      addCards: [3, 3, 3].map((v) => ({
        value: v,
        isStrongDescent: true,
        power: 'STRONG_DESCENT' as const,
      })),
    },
    GRIMPEUR: {
      removeValues: [2, 5, 5],
      addCards: [3, 3, 3].map((v) => ({
        value: v,
        isStrongDescent: true,
        power: 'STRONG_DESCENT' as const,
      })),
    },
  },
  SPRINTEUR_POLYVALENT: {
    ROULEUR: {
      removeValues: [5, 7, 7],
      addCards: [{ value: 3 }, { value: 8 }, { value: 8 }],
    },
    SPRINTEUR: {
      removeValues: [4, 4, 4],
      addCards: [{ value: 3 }, { value: 6 }, { value: 6 }],
    },
    BAROUDEUR: {
      removeValues: [3, 6, 6],
      addCards: [{ value: 3 }, { value: 6 }, { value: 6 }],
    },
    PUNCHEUR: {
      removeValues: [4, 4, 7],
      addCards: [{ value: 3 }, { value: 6 }, { value: 6 }],
    },
    GRIMPEUR: {
      removeValues: [5, 6, 6],
      addCards: [{ value: 3 }, { value: 6 }, { value: 8 }],
    },
  },
  SPRINTEUR_MOUNTAINEER: {
    ROULEUR: {
      removeValues: [3, 6, 6, 7],
      addCards: [
        { value: 4 },
        { value: 7, isRedAscent: true, power: 'STRONG_ASCENT' },
        { value: 7, isRedAscent: true, power: 'STRONG_ASCENT' },
      ],
    },
    SPRINTEUR: {
      removeValues: [2, 3, 5, 9],
      addCards: [
        { value: 4 },
        { value: 7, isRedAscent: true, power: 'STRONG_ASCENT' },
        { value: 7, isRedAscent: true, power: 'STRONG_ASCENT' },
      ],
    },
    BAROUDEUR: {
      removeValues: [3, 5, 6, 8],
      addCards: [
        { value: 4 },
        { value: 7, isRedAscent: true, power: 'STRONG_ASCENT' },
        { value: 7, isRedAscent: true, ascentBonus: 1, power: 'STRONG_ASCENT' },
      ],
    },
    PUNCHEUR: {
      removeValues: [3, 8],
      addCards: [{ value: 7, isRedAscent: true, ascentBonus: 1, power: 'STRONG_ASCENT' }],
    },
    GRIMPEUR: {
      removeValues: [3, 5, 6, 7],
      addCards: [
        { value: 4 },
        { value: 7, isRedAscent: true, ascentBonus: 1, power: 'STRONG_ASCENT' },
        { value: 7, isRedAscent: true, ascentBonus: 1, power: 'STRONG_ASCENT' },
      ],
    },
  },
  SPRINTEUR_SQUIRREL: {
    ROULEUR: {
      removeValues: [7, 7],
      addCards: [
        { value: 7, power: 'BREAKAWAY' },
        { value: 7, power: 'CHASE' },
      ],
    },
    SPRINTEUR: {
      removeValues: [2, 9],
      addCards: [
        { value: 7, power: 'BREAKAWAY' },
        { value: 7, power: 'CHASE' },
      ],
    },
    BAROUDEUR: {
      removeValues: [8, 8],
      addCards: [
        { value: 7, power: 'BREAKAWAY' },
        { value: 9, power: 'CHASE' },
      ],
    },
    PUNCHEUR: {
      removeValues: [7, 7],
      addCards: [
        { value: 7, power: 'BREAKAWAY' },
        { value: 7, power: 'CHASE' },
      ],
    },
    GRIMPEUR: {
      removeValues: [7, 7],
      addCards: [
        { value: 7, power: 'BREAKAWAY' },
        { value: 7, power: 'CHASE' },
      ],
    },
  },
  SPRINTEUR_SPRINTEUR: {
    ROULEUR: {
      removeValues: [7, 7, 7],
      addCards: [{ value: 2 }, { value: 8 }, { value: 10 }],
    },
    SPRINTEUR: {
      removeValues: [5, 9, 9],
      addCards: [{ value: 4 }, { value: 10 }, { value: 11 }],
    },
    BAROUDEUR: {
      removeValues: [5, 6, 8],
      addCards: [{ value: 4 }, { value: 4 }, { value: 10 }],
    },
    PUNCHEUR: {
      removeValues: [7, 8],
      addCards: [{ value: 4 }, { value: 10 }],
    },
    GRIMPEUR: {
      removeValues: [6, 7],
      addCards: [{ value: 4 }, { value: 9 }],
    },
  },
  SPRINTEUR_FLAHUTE: {
    ROULEUR: {
      removeValues: [6, 7, 7],
      addCards: [
        { value: 4, power: 'NIMBLE' },
        { value: 5, power: 'NIMBLE' },
        { value: 9, power: 'NIMBLE' },
      ],
    },
    SPRINTEUR: {
      removeValues: [4, 9, 9],
      addCards: [
        { value: 5, power: 'NIMBLE' },
        { value: 9, power: 'NIMBLE' },
        { value: 9, power: 'NIMBLE' },
      ],
    },
    BAROUDEUR: {
      removeValues: [6, 8, 8],
      addCards: [
        { value: 5, power: 'NIMBLE' },
        { value: 6, power: 'NIMBLE' },
        { value: 9, power: 'NIMBLE' },
      ],
    },
    PUNCHEUR: {
      removeValues: [8, 8, 8],
      addCards: [
        { value: 4, power: 'NIMBLE' },
        { value: 9, power: 'NIMBLE' },
        { value: 9, power: 'NIMBLE' },
      ],
    },
    GRIMPEUR: {
      removeValues: [6, 7, 7],
      addCards: [
        { value: 5, power: 'NIMBLE' },
        { value: 7, power: 'NIMBLE' },
        { value: 8, power: 'NIMBLE' },
      ],
    },
  },
};

export interface BuildDeckOptions {
  readonly riderId: string;
  readonly profile: RiderProfile;
  readonly specialist?: SpecialistId;
  readonly muscleMode?: 'NONE' | 'OSK_MUSCLE' | 'OFFICIAL_MUSCLE';
  readonly extraExhaustion?: number;
  readonly ittFraction?: 'ONE_THIRD' | 'TWO_THIRDS';
  readonly nextInt: NextIntFn;
}

/**
 * Constrói e embaralha o baralho de energia de um bot segundo perfil, Muscle Bots,
 * Especialistas (Grand Tour) e regras de Time Trial (ITT).
 */
export function buildRiderDeck(options: BuildDeckOptions): RiderDeck {
  const templates: CardTemplate[] = [...BASE_PROFILE_CARDS[options.profile]];

  const removeFirstByValue = (val: number): void => {
    const idx = templates.findIndex((c) => c.value === val && !c.isAttack29);
    if (idx !== -1) {
      templates.splice(idx, 1);
    }
  };

  // Aplicar Muscle Bots
  if (options.muscleMode === 'OFFICIAL_MUSCLE' && options.profile === 'SPRINTEUR') {
    // Expansão Peloton oficial: adiciona 1 carta Muscle "5" ao Sprinteur (16 cartas)
    templates.push({ value: 5 });
  } else if (options.muscleMode === 'OSK_MUSCLE' && options.profile !== 'PELOTON') {
    switch (options.profile) {
      case 'ROULEUR':
        templates.push({ value: 7 });
        removeFirstByValue(3);
        break;
      case 'SPRINTEUR':
        templates.push({ value: 5 });
        removeFirstByValue(2);
        break;
      case 'BAROUDEUR':
        templates.push({ value: 6, isRedAscent: true });
        removeFirstByValue(3);
        break;
      case 'PUNCHEUR':
        templates.push({ value: 7, isRedAscent: true });
        removeFirstByValue(4);
        break;
      case 'GRIMPEUR':
        templates.push({ value: 6, isRedAscent: true });
        removeFirstByValue(3);
        break;
    }
  }

  // Aplicar Especialista (Grand Tour Extension)
  if (options.specialist && options.profile !== 'PELOTON') {
    const swap = SPECIALIST_SWAPS[options.specialist][options.profile];
    for (const val of swap.removeValues) {
      removeFirstByValue(val);
    }
    templates.push(...swap.addCards);
  }

  // Encurtamento de Contrarrelógio (ITT)
  if (options.ittFraction) {
    const copiesToRemove = options.ittFraction === 'TWO_THIRDS' ? 2 : 1;
    const distinctValues = Array.from(
      new Set(templates.filter((t) => !t.isAttack29).map((t) => t.value)),
    );
    for (const val of distinctValues) {
      for (let i = 0; i < copiesToRemove; i += 1) {
        removeFirstByValue(val);
      }
    }
  }

  const cards: EnergyCard[] = templates.map((tpl, idx) =>
    makeCard(`${options.riderId}-c${idx + 1}`, tpl),
  );

  const exhaustionToAdd = options.ittFraction
    ? Math.floor((options.extraExhaustion ?? 0) / 3)
    : (options.extraExhaustion ?? 0);

  for (let i = 0; i < exhaustionToAdd; i += 1) {
    cards.push(createExhaustionCard(`${options.riderId}-exh-${i + 1}`));
  }

  return {
    drawPile: shuffleCards(cards, options.nextInt),
    playedCards: [],
    exhaustionAdded: exhaustionToAdd,
  };
}
