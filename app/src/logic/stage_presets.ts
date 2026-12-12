import type { StageBlueprint } from '../models/track';

/**
 * Catálogo inicial de etapas reais (Fase 1) cobrindo Flat, Hilly, Mountain e ITT
 * dos PDFs de 2026 (Giro / La Vuelta) e Tour de France 2025.
 * Na Fase 3 expandiremos para todas as 21 etapas de cada Tour (incluindo TdF 2026 quando disponível).
 */
export const STAGE_PRESETS: readonly StageBlueprint[] = [
  {
    id: 'tdf25-01',
    tourId: 'tdf-2025',
    stageNumber: 1,
    name: 'TdF 2025 · Etapa 1: Lille — Lille',
    subtitle: 'Flat · 184.9 km · Sprint final',
    setupTokens: '1 2 5b x e n 3 h o 8 9 p j 7b g I S 4 v'.split(' '),
    baseWeatherHint: 'CLOUD',
    checkpoints: [
      { id: 'tdf25-01-sp1', kind: 'SPRINT', squareIndex: 31, label: 'Sprint Intermediário', points: [2, 1] },
      { id: 'tdf25-01-sp2', kind: 'SPRINT', squareIndex: 66, label: 'Sprint Bônus', points: [4, 2] },
      { id: 'tdf25-01-fin', kind: 'SPRINT', squareIndex: 73, label: 'Chegada Sprint', points: [5, 3, 2, 1] },
    ],
  },
  {
    id: 'tdf25-02',
    tourId: 'tdf-2025',
    stageNumber: 2,
    name: 'TdF 2025 · Etapa 2: Lauwin-Planque — Boulogne-sur-Mer',
    subtitle: 'Hilly · 209.1 km · Chegada explosiva',
    setupTokens: '1 2 i 4 t y 5b b k n p o R s 9 g h J Q 3b e v'.split(' '),
    baseWeatherHint: 'CLOUD',
    checkpoints: [
      { id: 'tdf25-02-kom1', kind: 'KOM', squareIndex: 66, label: 'Côte de Saint-Étienne', points: [2, 1] },
      { id: 'tdf25-02-fin', kind: 'SPRINT', squareIndex: 75, label: 'Chegada Sprint', points: [3, 2, 1] },
    ],
  },
  {
    id: 'tdf25-14',
    tourId: 'tdf-2025',
    stageNumber: 14,
    name: 'TdF 2025 · Etapa 14: Pau — Luchon-Superbagnères',
    subtitle: 'Mountain · 182.6 km · Pirineus (24 subidas)',
    setupTokens: '1 2 k t R o G s N B i J X E D F p C 9b Q V'.split(' '),
    baseWeatherHint: 'CLOUD',
    notes: 'Cloud com token Wet obrigatório.',
    checkpoints: [
      { id: 'tdf25-14-kom1', kind: 'KOM', squareIndex: 29, label: 'Col du Tourmalet', points: [2, 1] },
      { id: 'tdf25-14-kom2', kind: 'KOM', squareIndex: 74, label: 'Superbagnères (Chegada)', points: [5, 3, 2, 1] },
    ],
  },
  {
    id: 'tdf25-13-itt',
    tourId: 'tdf-2025',
    stageNumber: 13,
    name: 'TdF 2025 · Etapa 13 (ITT): Loudenvielle — Peyragudes',
    subtitle: 'Individual Time Trial · 10.9 km · Escalada pura',
    setupTokens: 'a s P t h R K E Q O J G U'.split(' '),
    isTimeTrial: true,
    ittDeckFraction: 'TWO_THIRDS',
    baseWeatherHint: 'SUN',
    notes: 'ITT especial: remove 2/3 das cartas de energia (deixa 1 de cada) e 2/3 das Exhaustions. Sem slipstreaming.',
    checkpoints: [
      { id: 'tdf25-13-kom1', kind: 'KOM', squareIndex: 32, label: 'Peyragudes Altiport', points: [3, 2, 1] },
    ],
  },
  {
    id: 'giro26-01',
    tourId: 'giro-2026',
    stageNumber: 1,
    name: 'Giro 2026 · Etapa 1: Nesebăr — Burgas',
    subtitle: 'Flat · 156 km · Grande Partenza',
    setupTokens: '1 2 S J y k n c g 3 e i r o l x 7 5b v'.split(' '),
    baseWeatherHint: 'SUN',
    checkpoints: [
      { id: 'giro26-01-sp1', kind: 'SPRINT', squareIndex: 38, label: 'Sprint Intermediário', points: [2, 1] },
      { id: 'giro26-01-fin', kind: 'SPRINT', squareIndex: 76, label: 'Chegada Burgas', points: [5, 3, 2, 1] },
    ],
  },
  {
    id: 'giro26-02',
    tourId: 'giro-2026',
    stageNumber: 2,
    name: 'Giro 2026 · Etapa 2: Burgas — Veliko Tarnovo',
    subtitle: 'Hills · 220 km · Etapa Longa com Refresh',
    setupTokens: '1 2 r j i m d T Y f 3 k c p L O G Q H B n E s 9b v'.split(' '),
    isLongRace: true,
    baseWeatherHint: 'CLOUD',
    checkpoints: [
      { id: 'giro26-02-ref', kind: 'REFRESH', squareIndex: 45, label: 'Refresh / Supply', points: [] },
      { id: 'giro26-02-kom1', kind: 'KOM', squareIndex: 73, label: 'Topo da Serra', points: [2, 1] },
      { id: 'giro26-02-fin', kind: 'SPRINT', squareIndex: 94, label: 'Chegada Veliko Tarnovo', points: [5, 3, 2, 1] },
    ],
  },
  {
    id: 'vuelta26-01-itt',
    tourId: 'vuelta-2026',
    stageNumber: 1,
    name: 'La Vuelta 2026 · Etapa 1 (ITT): Mônaco — Mônaco',
    subtitle: 'Individual Time Trial · Prólogo técnico',
    setupTokens: 'a c q Y B I T l s O d H m G f P k r u'.split(' '),
    isTimeTrial: true,
    ittDeckFraction: 'ONE_THIRD',
    baseWeatherHint: 'SUN',
    checkpoints: [],
  },
  {
    id: 'base-avenue',
    tourId: 'official-base',
    stageNumber: 1,
    name: 'Oficial · Avenue Corso Paseo (Base)',
    subtitle: 'Flat · Clássica do manual base (tiles a–u)',
    setupTokens: 'a b c d e f g h i j k l m n o p q r s t u'.split(' '),
    baseWeatherHint: 'SUN',
    checkpoints: [],
  },
];
