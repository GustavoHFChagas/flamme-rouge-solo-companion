export type SpecialistId =
  | 'ROULEUR_BAROUDEUR'
  | 'ROULEUR_FLANDRIEN'
  | 'ROULEUR_GRIMPEUR'
  | 'ROULEUR_DOMESTIQUE'
  | 'ROULEUR_ROULEUR'
  | 'ROULEUR_PUNCHEUR'
  | 'SPRINTEUR_DESCENDEUR'
  | 'SPRINTEUR_POLYVALENT'
  | 'SPRINTEUR_MOUNTAINEER'
  | 'SPRINTEUR_SQUIRREL'
  | 'SPRINTEUR_SPRINTEUR'
  | 'SPRINTEUR_FLAHUTE';

export type CardPower =
  | 'NONE'
  | 'RECOVERY'
  | 'RELENTLESS'
  | 'BREAKAWAY'
  | 'CHASE'
  | 'NIMBLE'
  | 'STRONG_DESCENT'
  | 'STRONG_ASCENT';

export interface EnergyCard {
  readonly id: string;
  readonly value: number;
  readonly label: string;
  readonly isExhaustion: boolean;
  /** Cartas vermelhas (6 ou 7) mantêm seu valor total em Ascent */
  readonly isRedAscent: boolean;
  /** Cartas de Especialista 6+ ou 7+ ganham +1 em Ascent (7 ou 8) */
  readonly ascentBonus: 0 | 1;
  /** Carta especial Attack! 2/9 do Peloton */
  readonly isAttack29: boolean;
  /** Carta 3[7] de Descendeur (mínimo 7 na descida) */
  readonly isStrongDescent: boolean;
  readonly power: CardPower;
}

export interface RiderDeck {
  readonly drawPile: readonly EnergyCard[];
  readonly playedCards: readonly EnergyCard[];
  readonly exhaustionAdded: number;
}
