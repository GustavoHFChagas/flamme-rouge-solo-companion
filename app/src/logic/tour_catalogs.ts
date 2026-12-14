import type { TourCatalog, WeatherCondition } from '../models/tour';
import type { CheckpointSpec, StageBlueprint } from '../models/track';
import { TDF_2026_CATALOG } from './tdf_2026_catalog';
import { TDF_HISTORY_CATALOGS } from './tdf_history_catalogs';

function cp(
  id: string,
  kind: 'SPRINT' | 'KOM' | 'REFRESH',
  profileSquare: number,
  label: string,
  topPoints = 0,
): CheckpointSpec {
  // Perfil impresso inicia em 0 na linha de largada (índice compilado = 4 + profileSquare)
  const points: readonly number[] =
    kind === 'REFRESH'
      ? []
      : topPoints === 5
        ? [5, 3, 2, 1]
        : topPoints === 4
          ? [4, 2]
          : topPoints === 3
            ? [3, 2, 1]
            : topPoints === 2
              ? [2, 1]
              : [1];
  return {
    id,
    kind,
    squareIndex: profileSquare + 4,
    label,
    points,
  };
}

interface CompactStageDef {
  readonly n: number;
  readonly route: string;
  readonly subtitle: string;
  readonly setup: string;
  readonly weather?: WeatherCondition;
  readonly isTimeTrial?: boolean;
  readonly ittDeckFraction?: 'ONE_THIRD' | 'TWO_THIRDS';
  readonly isLongRace?: boolean;
  readonly restDayAfter?: boolean;
  readonly notes?: string;
  readonly checkpoints?: readonly CheckpointSpec[];
}

function buildStages(
  tourId: string,
  prefix: string,
  defs: readonly CompactStageDef[],
): readonly StageBlueprint[] {
  return defs.map((d) => ({
    id: `${tourId}-s${String(d.n).padStart(2, '0')}`,
    tourId,
    stageNumber: d.n,
    name: `${prefix} · E${d.n}: ${d.route}`,
    subtitle: d.subtitle,
    setupTokens: d.setup.trim().split(/\s+/),
    ...(d.isTimeTrial ? { isTimeTrial: true } : {}),
    ...(d.ittDeckFraction ? { ittDeckFraction: d.ittDeckFraction } : {}),
    ...(d.isLongRace ? { isLongRace: true } : {}),
    ...(d.restDayAfter ? { restDayAfter: true } : {}),
    ...(d.weather ? { baseWeatherHint: d.weather } : {}),
    ...(d.notes ? { notes: d.notes } : {}),
    checkpoints: d.checkpoints ?? [],
  }));
}

/**
 * GIRO D'ITALIA 2026 — 21 Etapas Completas (Giro_2026.pdf)
 */
const GIRO_2026_STAGES = buildStages('giro-2026', 'Giro 2026', [
  {
    n: 1,
    route: 'Nesebăr — Burgas',
    subtitle: 'Flat · 156 km · Grande Partenza',
    setup: '1 2 S J y k n c g 3 e i r o l x 7 5b v',
    checkpoints: [
      cp('g26-01-s1', 'SPRINT', 34, 'Sprint Intermediário', 2),
      cp('g26-01-fin', 'SPRINT', 73, 'Chegada Burgas', 5),
    ],
  },
  {
    n: 2,
    route: 'Burgas — Veliko Tarnovo',
    subtitle: 'Hills · 220 km · Long Race (Refresh)',
    setup: '1 2 r j i m d T Y f 3 k c p L O G Q H B n E s 9b v',
    isLongRace: true,
    checkpoints: [
      cp('g26-02-ref', 'REFRESH', 41, 'Refresh / Supply'),
      cp('g26-02-k1', 'KOM', 69, 'Topo da Serra', 2),
      cp('g26-02-fin', 'SPRINT', 91, 'Chegada Veliko Tarnovo', 5),
    ],
  },
  {
    n: 3,
    route: 'Plovdiv — Sofia',
    subtitle: 'Flat · 174 km · Rest Day após etapa',
    setup: '1 2 k p o S n h 4 q g r L e F T z 8 5b i J v',
    restDayAfter: true,
    checkpoints: [
      cp('g26-03-k1', 'KOM', 39, 'Subida Intermediária', 2),
      cp('g26-03-fin', 'SPRINT', 75, 'Chegada Sofia', 5),
    ],
  },
  {
    n: 4,
    route: 'Catanzaro — Cosenza',
    subtitle: 'Hills · 144 km',
    setup: '1 2 G F S n i m 9 O R E P j q B h l t k c v',
    checkpoints: [
      cp('g26-04-k1', 'KOM', 42, 'Cota Calábria', 2),
      cp('g26-04-fin', 'SPRINT', 73, 'Chegada Cosenza', 5),
    ],
  },
  {
    n: 5,
    route: 'Praia a Mare — Potenza',
    subtitle: 'Hills · 204 km · Long Race (Refresh)',
    setup: '1 9b 3b 6b P n i S F j 4 g L T E Q R k H b m d Y V',
    isLongRace: true,
    checkpoints: [
      cp('g26-05-ref', 'REFRESH', 38, 'Refresh / Supply'),
      cp('g26-05-k1', 'KOM', 60, 'Passo Basilicata', 5),
      cp('g26-05-fin', 'KOM', 90, 'Chegada Potenza', 2),
    ],
  },
  {
    n: 6,
    route: 'Paestum — Nápoles',
    subtitle: 'Flat · 161 km',
    setup: '1 2 g T I Q P o e 4 J m i d k c R Z H 9b S v',
    checkpoints: [
      cp('g26-06-s1', 'SPRINT', 26, 'Sprint Intermediário', 2),
      cp('g26-06-fin', 'SPRINT', 72, 'Chegada Nápoles', 5),
    ],
  },
  {
    n: 7,
    route: 'Formia — Blockhaus',
    subtitle: 'Mountains · 246 km · Long Race (24 subidas)',
    setup: '1 2 i R k f c m S 9 e 5 4b t Q O D B P J L H N G V',
    isLongRace: true,
    checkpoints: [
      cp('g26-07-ref', 'REFRESH', 34, 'Refresh / Supply'),
      cp('g26-07-k1', 'KOM', 62, 'Passo Lanciano', 2),
      cp('g26-07-fin', 'KOM', 91, 'Chegada Blockhaus', 5),
    ],
  },
  {
    n: 8,
    route: 'Chieti — Fermo',
    subtitle: 'Hills · 159 km · Chegada em subida',
    setup: '1 g e f c s 4 j r D P k L I T 9b h Z y V',
    checkpoints: [
      cp('g26-08-s1', 'SPRINT', 21, 'Sprint Intermediário', 5),
      cp('g26-08-fin', 'KOM', 70, 'Chegada Fermo', 2),
    ],
  },
  {
    n: 9,
    route: 'Cervia — Corno alle Scale',
    subtitle: 'Mountains · 184 km · Rest Day após etapa',
    setup: '1 2 J p h m q i x r 4 s d 9 G E L K N O V',
    restDayAfter: true,
    checkpoints: [
      cp('g26-09-s1', 'SPRINT', 33, 'Sprint Intermediário', 2),
      cp('g26-09-fin', 'KOM', 72, 'Chegada Corno alle Scale', 5),
    ],
  },
  {
    n: 10,
    route: 'Viareggio — Massa',
    subtitle: 'Individual Time Trial · 40.2 km',
    setup: 'a i g n P l f b c h T d O J m q k r s u',
    isTimeTrial: true,
    ittDeckFraction: 'ONE_THIRD',
    notes: 'Contrarrelógio individual (sem slipstreaming).',
  },
  {
    n: 11,
    route: 'Porcari — Chiavari',
    subtitle: 'Hills · 178 km',
    setup: '1 2 r k x c s o T 9 L P G Q 6b F E H I J v',
    checkpoints: [
      cp('g26-11-k1', 'KOM', 46, 'Passo Ligúria', 5),
      cp('g26-11-fin', 'SPRINT', 67, 'Chegada Chiavari', 2),
    ],
  },
  {
    n: 12,
    route: 'Imperia — Novi Ligure',
    subtitle: 'Flat · 177 km',
    setup: '1 9b r b k m I s 3 E P O 4b H j n f q t g c v',
    checkpoints: [
      cp('g26-12-s1', 'SPRINT', 25, 'Sprint Intermediário', 2),
      cp('g26-12-fin', 'SPRINT', 72, 'Chegada Novi Ligure', 5),
    ],
  },
  {
    n: 13,
    route: 'Alessandria — Verbania',
    subtitle: 'Hills · 186 km',
    setup: '1 2 x S c J 9 L G K O 5 P d H b e t y v',
    checkpoints: [
      cp('g26-13-k1', 'KOM', 39, 'Topo Piemonte', 5),
      cp('g26-13-fin', 'SPRINT', 72, 'Chegada Verbania', 2),
    ],
  },
  {
    n: 14,
    route: 'Aosta — Pila',
    subtitle: 'Mountains · 133 km · Alta montanha (31 subidas!)',
    setup: '1 2 R E H C Q T D P j 9 i L S O N K G V',
    checkpoints: [
      cp('g26-14-k1', 'KOM', 29, 'Col Vale de Aosta', 2),
      cp('g26-14-fin', 'KOM', 61, 'Chegada Pila', 5),
    ],
  },
  {
    n: 15,
    route: 'Voghera — Milão',
    subtitle: 'Flat · 136 km · Rest Day após etapa',
    setup: '1 2 l r o n d T I 3 g c s z y p j X v',
    restDayAfter: true,
    checkpoints: [
      cp('g26-15-s1', 'SPRINT', 35, 'Sprint Intermediário', 2),
      cp('g26-15-fin', 'SPRINT', 74, 'Chegada Milão', 5),
    ],
  },
  {
    n: 16,
    route: 'Bellinzona — Carì',
    subtitle: 'Mountains · 113 km (22 subidas)',
    setup: '1 2 s 4 j o L t 6 9 i K D P H X Q N G V',
    checkpoints: [
      cp('g26-16-k1', 'KOM', 46, 'Subida Ticino', 2),
      cp('g26-16-fin', 'KOM', 69, 'Chegada Carì', 5),
    ],
  },
  {
    n: 17,
    route: "Cassano d'Adda — Andalo",
    subtitle: 'Hills · 200 km · Long Race (Refresh)',
    setup: '1 2 s b y R P Z D H 4 K o T 5 6b Q j x L I e V',
    isLongRace: true,
    checkpoints: [
      cp('g26-17-s1', 'SPRINT', 23, 'Sprint Intermediário', 2),
      cp('g26-17-ref', 'REFRESH', 41, 'Refresh / Supply'),
      cp('g26-17-fin', 'KOM', 87, 'Chegada Andalo', 5),
    ],
  },
  {
    n: 18,
    route: 'Fai della Paganella — Pieve di Soligo',
    subtitle: 'Hills · 167 km',
    setup: '1 9b J b m d q e 3 P k x o r s H C N T I v',
    checkpoints: [
      cp('g26-18-s1', 'SPRINT', 30, 'Sprint Intermediário', 2),
      cp('g26-18-fin', 'KOM', 71, 'Chegada Pieve di Soligo', 5),
    ],
  },
  {
    n: 19,
    route: 'Feltre — Piani di Pezzè',
    subtitle: 'Mountains · 151 km · Etapa Rainha (33 subidas!)',
    setup: '1 9b C G E B M K L P R D H F O N V',
    checkpoints: [
      cp('g26-19-k1', 'KOM', 32, 'Dolomitas Passo 1', 2),
      cp('g26-19-fin', 'KOM', 63, 'Chegada Piani di Pezzè', 5),
    ],
  },
  {
    n: 20,
    route: 'Gemona del Friuli — Piancavallo',
    subtitle: 'Mountains · 191 km (19 subidas)',
    setup: '1 2 T S q i K G Y 9 H j z R D P F x M E V',
    checkpoints: [
      cp('g26-20-k1', 'KOM', 46, 'Subida Friuli', 2),
      cp('g26-20-fin', 'KOM', 71, 'Chegada Piancavallo', 5),
    ],
  },
  {
    n: 21,
    route: 'Roma — Roma',
    subtitle: 'Flat · 131 km · Grande Final em Roma',
    setup: '1 2 z T e r Y p 8b S h 9 q i k X j 6b f o v',
    checkpoints: [
      cp('g26-21-s1', 'SPRINT', 39, 'Sprint Coliseu', 2),
      cp('g26-21-fin', 'SPRINT', 71, 'Chegada Roma', 5),
    ],
  },
]);

/**
 * LA VUELTA A ESPAÑA 2026 — 21 Etapas Completas (La_Vuelta_2026.pdf)
 */
const VUELTA_2026_STAGES = buildStages('vuelta-2026', 'La Vuelta 2026', [
  {
    n: 1,
    route: 'Mônaco — Mônaco',
    subtitle: 'Individual Time Trial · 9.6 km · Prólogo',
    setup: 'a c q Y B I T l s O d H m G f P k r u',
    isTimeTrial: true,
    ittDeckFraction: 'ONE_THIRD',
    notes: 'Prólogo ITT em Mônaco (sem slipstreaming).',
  },
  {
    n: 2,
    route: 'Mônaco — Manosque',
    subtitle: 'Hills · 215.2 km · Extended (Refresh)',
    setup: '1 2 G B j X z 9b y K E 4 i t C F 3b 5b O L h R Q s v',
    isLongRace: true,
    checkpoints: [
      cp('v26-02-s1', 'SPRINT', 31, 'Sprint Intermediário', 5),
      cp('v26-02-ref', 'REFRESH', 43, 'Refresh / Supply'),
      cp('v26-02-fin', 'KOM', 94, 'Chegada Manosque', 2),
    ],
  },
  {
    n: 3,
    route: 'Gruissan — Font-Romeu',
    subtitle: 'Mountains · 166.7 km',
    setup: '1 2 S b t f J x 9 Q G h 6b R L P I O K E V',
    checkpoints: [
      cp('v26-03-k1', 'KOM', 53, 'Col Pirineus', 2),
      cp('v26-03-fin', 'KOM', 68, 'Chegada Font-Romeu', 5),
    ],
  },
  {
    n: 4,
    route: 'Andorra-a-Velha — Andorra-a-Velha',
    subtitle: 'Mountains · 104.9 km · Circuito montanhoso',
    setup: '1 K N P Q L O R M D H C F E G B v',
    checkpoints: [
      cp('v26-04-k1', 'KOM', 35, 'Porto de Andorra', 5),
      cp('v26-04-fin', 'KOM', 61, 'Chegada Andorra', 2),
    ],
  },
  {
    n: 5,
    route: 'Falset — Roquetes',
    subtitle: 'Flat · 171.1 km',
    setup: '1 2 F k Y G Q P t s d i 4 j o x E R B h v',
    checkpoints: [
      cp('v26-05-s1', 'SPRINT', 41, 'Sprint Intermediário', 2),
      cp('v26-05-fin', 'SPRINT', 70, 'Chegada Roquetes', 5),
    ],
  },
  {
    n: 6,
    route: 'Alcossebre — Castellón',
    subtitle: 'Hills · 176.8 km',
    setup: '1 2 E K P 6b R F t i B s 3 O j H q L g 5 v',
    checkpoints: [
      cp('v26-06-k1', 'KOM', 23, 'Alto Castellón', 2),
      cp('v26-06-fin', 'SPRINT', 70, 'Chegada Castellón', 5),
    ],
  },
  {
    n: 7,
    route: "Vall d'Alba — Valdelinares",
    subtitle: 'Mountains · 149.9 km · Chegada no alto',
    setup: '1 4b y Q L P f O S 9 E t D H I G K N R V',
    checkpoints: [
      cp('v26-07-k1', 'KOM', 19, 'Puerto Intermediário', 2),
      cp('v26-07-fin', 'KOM', 65, 'Chegada Valdelinares', 5),
    ],
  },
  {
    n: 8,
    route: 'Puçol — Xeraco',
    subtitle: 'Flat · 167.4 km',
    setup: '1 T k y s Z e r o q 3 b g x h I L P c m v',
    checkpoints: [
      cp('v26-08-s1', 'SPRINT', 28, 'Sprint Valência', 2),
      cp('v26-08-fin', 'SPRINT', 73, 'Chegada Xeraco', 5),
    ],
  },
  {
    n: 9,
    route: 'La Vila Joiosa — Alto de Aitana',
    subtitle: 'Mountains · 187.5 km · Extended · Rest Day após etapa',
    setup: '1 2 D H 9 E Q 4b B M O S G 3 P J F L I R C K N V',
    isLongRace: true,
    restDayAfter: true,
    checkpoints: [
      cp('v26-09-k1', 'KOM', 44, 'Puerto Tudons', 2),
      cp('v26-09-ref', 'REFRESH', 48, 'Refresh / Supply'),
      cp('v26-09-fin', 'KOM', 90, 'Chegada Alto de Aitana', 5),
    ],
  },
  {
    n: 10,
    route: 'Alcaraz — Elche de la Sierra',
    subtitle: 'Hills · 184.5 km',
    setup: '1 2 R L j Q K Z P T B y I 3 G d H E O s v',
    checkpoints: [
      cp('v26-10-k1', 'KOM', 22, 'Sierra Segura', 5),
      cp('v26-10-fin', 'SPRINT', 69, 'Chegada Elche de la Sierra', 2),
    ],
  },
  {
    n: 11,
    route: 'Cartagena — Lorca',
    subtitle: 'Flat · 156.1 km',
    setup: '1 2 k 8 z 5 q p j d t g 4 c f R s H o i v',
    checkpoints: [
      cp('v26-11-s1', 'SPRINT', 45, 'Sprint Múrcia', 5),
      cp('v26-11-fin', 'SPRINT', 70, 'Chegada Lorca', 2),
    ],
  },
  {
    n: 12,
    route: 'Vera — Calar Alto',
    subtitle: 'Mountains · 166.5 km',
    setup: '1 2 Q S Y E D H t J 9 R N G L P M K O C V',
    checkpoints: [
      cp('v26-12-k1', 'KOM', 48, 'Alto de Velefique', 2),
      cp('v26-12-fin', 'KOM', 71, 'Chegada Calar Alto', 5),
    ],
  },
  {
    n: 13,
    route: 'Almuñécar — Loja',
    subtitle: 'Hills · 193.2 km',
    setup: '1 2 x L j T D H k F r 3 q M P S g o I v',
    checkpoints: [
      cp('v26-13-k1', 'KOM', 29, 'Sierra Alhama', 2),
      cp('v26-13-fin', 'SPRINT', 67, 'Chegada Loja', 5),
    ],
  },
  {
    n: 14,
    route: 'Jaén — Sierra de la Pandera',
    subtitle: 'Mountains · 152.7 km',
    setup: '1 2 O I y s 9 J D P t 6b E L Q G C N H V',
    checkpoints: [
      cp('v26-14-k1', 'KOM', 30, 'Puerto Los Villares', 2),
      cp('v26-14-fin', 'KOM', 69, 'Chegada Sierra de la Pandera', 5),
    ],
  },
  {
    n: 15,
    route: 'Palma del Río — Córdoba',
    subtitle: 'Hills · 181.2 km · Rest Day após etapa',
    setup: '1 2 t M R L P 3 i S G Q F E H x 9b y J v',
    restDayAfter: true,
    checkpoints: [
      cp('v26-15-k1', 'KOM', 22, 'Alto del 14%', 2),
      cp('v26-15-fin', 'SPRINT', 69, 'Chegada Córdoba', 5),
    ],
  },
  {
    n: 16,
    route: 'Cortegana — La Rábida',
    subtitle: 'Flat · 186.0 km',
    setup: '1 P B r J L h S 5 7b g T 3 z d Y e o I v',
    checkpoints: [
      cp('v26-16-s1', 'SPRINT', 41, 'Sprint Huelva', 2),
      cp('v26-16-fin', 'SPRINT', 72, 'Chegada La Rábida', 5),
    ],
  },
  {
    n: 17,
    route: 'Dos Hermanas — Sevilha',
    subtitle: 'Flat · 189.2 km',
    setup: '1 2 i o g b d J 4 x p q S t h y Z l r k v',
    checkpoints: [
      cp('v26-17-s1', 'SPRINT', 46, 'Sprint Andaluzia', 2),
      cp('v26-17-fin', 'SPRINT', 73, 'Chegada Sevilha', 5),
    ],
  },
  {
    n: 18,
    route: 'El Puerto de Santa María — Jerez de la Frontera',
    subtitle: 'Individual Time Trial · 32.5 km',
    setup: 'A g S m O I r P n c t d K H e L q J b u',
    isTimeTrial: true,
    ittDeckFraction: 'ONE_THIRD',
    notes: 'Contrarrelógio individual decisivo (sem slipstreaming).',
  },
  {
    n: 19,
    route: 'Vélez-Málaga — Peñas Blancas',
    subtitle: 'Mountains · 205.1 km · Extended (Refresh)',
    setup: '1 2 J k r Y m s b Z x g 3 E D P C L H i t O N Q V',
    isLongRace: true,
    checkpoints: [
      cp('v26-19-ref', 'REFRESH', 48, 'Refresh / Supply'),
      cp('v26-19-k1', 'KOM', 61, 'Alto Málaga', 2),
      cp('v26-19-fin', 'KOM', 94, 'Chegada Peñas Blancas', 5),
    ],
  },
  {
    n: 20,
    route: 'La Calahorra — Collado del Alguacil',
    subtitle: 'Mountains · 206.7 km · Extended (Refresh)',
    setup: '1 2 f G 9 H B s j y 3 x T I M R O D P C K L E N V',
    isLongRace: true,
    checkpoints: [
      cp('v26-20-ref', 'REFRESH', 37, 'Refresh / Supply'),
      cp('v26-20-k1', 'KOM', 68, 'Sierra Nevada', 2),
      cp('v26-20-fin', 'KOM', 95, 'Chegada Collado del Alguacil', 5),
    ],
  },
  {
    n: 21,
    route: 'Granada — Granada',
    subtitle: 'Hills · 99.4 km · Grande Final em Granada',
    setup: '1 2 e R F T k z 4 i Y Q 9 H X 6b O P 5 V',
    checkpoints: [
      cp('v26-21-s1', 'SPRINT', 45, 'Sprint Alhambra', 5),
      cp('v26-21-fin', 'KOM', 73, 'Chegada Granada', 2),
    ],
  },
]);

/**
 * TOUR DE FRANCE 2025 — 21 Etapas Completas (osk_tours/Tour_de_France_2025_V2.pdf)
 */
const TDF_2025_STAGES = buildStages('tdf-2025', 'TdF 2025', [
  {
    n: 1,
    route: 'Lille — Lille',
    subtitle: 'Flat · 184.9 km · Grand Départ',
    setup: '1 2 5b x e n 3 h o 8 9 p j 7b g I S 4 v',
    weather: 'CLOUD',
    checkpoints: [
      cp('tdf25-01-s1', 'SPRINT', 27, 'Sprint Intermediário', 2),
      cp('tdf25-01-s2', 'SPRINT', 62, 'Sprint Bônus', 4),
      cp('tdf25-01-fin', 'SPRINT', 69, 'Chegada Lille', 5),
    ],
  },
  {
    n: 2,
    route: 'Lauwin-Planque — Boulogne-sur-Mer',
    subtitle: 'Hilly · 209.1 km · Chegada explosiva',
    setup: '1 2 i 4 t y 5b b k n p o R s 9 g h J Q 3b e v',
    weather: 'CLOUD',
    checkpoints: [
      cp('tdf25-02-k1', 'KOM', 62, 'Côte de Saint-Étienne', 2),
      cp('tdf25-02-fin', 'SPRINT', 71, 'Chegada Boulogne', 3),
    ],
  },
  {
    n: 3,
    route: 'Valenciennes — Dunkerque',
    subtitle: 'Flat · 178.3 km · Vento lateral nos 35 km finais',
    setup: '1 2 n f q r i h S 4 m 8 9 z c 3 v',
    weather: 'CLOUD',
    notes: 'Météo especial: nos tiles c e 3, pegue os 3 tokens de vento + 1 branco e escolha 2.',
    checkpoints: [
      cp('tdf25-03-s1', 'SPRINT', 29, 'Sprint Isbergues', 2),
      cp('tdf25-03-s2', 'SPRINT', 62, 'Sprint Bônus', 4),
      cp('tdf25-03-fin', 'SPRINT', 69, 'Chegada Dunkerque', 5),
    ],
  },
  {
    n: 4,
    route: 'Amiens — Rouen',
    subtitle: 'Hilly · 174.2 km · Rampe Saint-Hilaire',
    setup: '1 2 k n 3 j m I 4b H r t O q 7 P 8 S E 9 g v',
    weather: 'SUN',
    checkpoints: [
      cp('tdf25-04-k1', 'KOM', 64, 'Rampe Saint-Hilaire', 2),
      cp('tdf25-04-fin', 'SPRINT', 70, 'Chegada Rouen', 3),
    ],
  },
  {
    n: 5,
    route: 'Caen — Caen',
    subtitle: 'Individual Time Trial · 33 km · Plano veloz',
    setup: 'a R Q e i b s c J h K o T d g P F u',
    weather: 'SUN',
    isTimeTrial: true,
    ittDeckFraction: 'ONE_THIRD',
    notes: 'ITT especial: remove 1/3 das cartas de energia (deixa 2 de cada) e 2/3 das Exhaustions.',
  },
  {
    n: 6,
    route: 'Bayeux — Vire Normandie',
    subtitle: 'Hilly · 201.5 km · Suíça Normanda (3550m D+)',
    setup: '1 2 s G 3 t R H c p l O i F K 9 q E J 4 6 v',
    weather: 'SUN',
    checkpoints: [
      cp('tdf25-06-k1', 'KOM', 62, 'Côte de Vaudry', 2),
      cp('tdf25-06-fin', 'SPRINT', 72, 'Chegada Vire Normandie', 3),
    ],
  },
  {
    n: 7,
    route: 'Saint-Malo — Mûr-de-Bretagne',
    subtitle: 'Hilly · 197 km · Dupla subida ao Mûr',
    setup: '1 2 d J i p 3 t c h S n 9b g 8 K R F e q V',
    weather: 'SUN',
    checkpoints: [
      cp('tdf25-07-k1', 'KOM', 58, '1ª Passagem Mûr', 2),
      cp('tdf25-07-fin', 'KOM', 69, 'Chegada Mûr-de-Bretagne', 3),
    ],
  },
  {
    n: 8,
    route: 'Saint-Méen-le-Grand — Laval',
    subtitle: 'Flat · 171.4 km',
    setup: '1 2 e J c p s d g i n 9b Z 4 b r k 3b T v',
    weather: 'SUN',
    checkpoints: [
      cp('tdf25-08-s1', 'SPRINT', 39, 'Sprint Intermediário', 2),
      cp('tdf25-08-fin', 'SPRINT', 71, 'Chegada Laval', 5),
    ],
  },
  {
    n: 9,
    route: 'Chinon — Châteauroux',
    subtitle: 'Flat · 174.1 km · Avenue Cavendish',
    setup: '1 2 e 3 x g 9 Y p s q c l m r o h i 4 v',
    weather: 'CLOUD',
    checkpoints: [
      cp('tdf25-09-s1', 'SPRINT', 14, 'Sprint Intermediário', 2),
      cp('tdf25-09-s2', 'SPRINT', 64, 'Sprint Bônus', 4),
      cp('tdf25-09-fin', 'SPRINT', 71, 'Chegada Châteauroux', 5),
    ],
  },
  {
    n: 10,
    route: 'Ennezat — Le Mont-Dore (Puy de Sancy)',
    subtitle: 'Mountain · 165.3 km · 14 de Julho · Rest Day após etapa',
    setup: '1 2 N S h p k t L C O e 3 M Q F i J G R 9 V',
    weather: 'CLOUD',
    restDayAfter: true,
    checkpoints: [
      cp('tdf25-10-k1', 'KOM', 48, 'Col de la Croix-Morand', 2),
      cp('tdf25-10-fin', 'KOM', 71, 'Chegada Le Mont-Dore', 5),
    ],
  },
  {
    n: 11,
    route: 'Toulouse — Toulouse',
    subtitle: 'Flat · 156.8 km · Circuito nervoso no final',
    setup: '1 2 6b 3 t q J 4 o i 7b 5b h e S 8 r K 9b v',
    weather: 'SUN',
    checkpoints: [
      cp('tdf25-11-k1', 'KOM', 62, 'Côte de Pech David', 2),
      cp('tdf25-11-fin', 'SPRINT', 69, 'Chegada Toulouse', 5),
    ],
  },
  {
    n: 12,
    route: 'Auch — Hautacam',
    subtitle: 'Mountain · 180.6 km · Pirineus (20 subidas)',
    setup: '1 2 8 4 T p R Q L H s C O 9 i 3 J k M g E V',
    weather: 'SUN',
    checkpoints: [
      cp('tdf25-12-k1', 'KOM', 31, 'Col du Soulor', 2),
      cp('tdf25-12-fin', 'KOM', 73, 'Chegada Hautacam', 5),
    ],
  },
  {
    n: 13,
    route: 'Loudenvielle — Peyragudes',
    subtitle: 'Individual Time Trial · 10.9 km · Cronoescalada pura',
    setup: 'a s P t h R K E Q O J G U',
    weather: 'SUN',
    isTimeTrial: true,
    ittDeckFraction: 'TWO_THIRDS',
    notes: 'ITT especial: remove 2/3 das cartas de energia (deixa 1 de cada) e 2/3 das Exhaustions.',
    checkpoints: [cp('tdf25-13-fin', 'KOM', 28, 'Chegada Peyragudes', 3)],
  },
  {
    n: 14,
    route: 'Pau — Luchon-Superbagnères',
    subtitle: 'Mountain · 182.6 km · Tourmalet + Aspin + Superbagnères',
    setup: '1 2 k t R o G s N B i J X E D F p C 9b Q V',
    weather: 'CLOUD',
    notes: 'Cloud com token Wet obrigatório.',
    checkpoints: [
      cp('tdf25-14-k1', 'KOM', 25, 'Col du Tourmalet', 2),
      cp('tdf25-14-fin', 'KOM', 70, 'Chegada Superbagnères', 5),
    ],
  },
  {
    n: 15,
    route: 'Muret — Carcassonne',
    subtitle: 'Hilly · 169.3 km · Rest Day em Montpellier após etapa',
    setup: '1 2 l G 9 h p M T B r j s C K e q 3 4 i v',
    weather: 'SUN',
    restDayAfter: true,
    checkpoints: [
      cp('tdf25-15-k1', 'KOM', 52, 'Pas du Sant', 3),
      cp('tdf25-15-fin', 'SPRINT', 70, 'Chegada Carcassonne', 2),
    ],
  },
  {
    n: 16,
    route: 'Montpellier — Mont Ventoux',
    subtitle: 'Mountain · 171.5 km · Gigante da Provença',
    setup: '1 2 q i 3 r h 4 c J b S t m O 9b G 5 E p V',
    weather: 'SUN',
    checkpoints: [
      cp('tdf25-16-s1', 'SPRINT', 42, 'Sprint Bédoin', 2),
      cp('tdf25-16-fin', 'KOM', 70, 'Chegada Mont Ventoux', 5),
    ],
  },
  {
    n: 17,
    route: 'Bollène — Valence',
    subtitle: 'Flat · 160.4 km · Risco de chuva/leques',
    setup: '1 2 S c g 6b P H 4 m i x 7 9 y e 3 v',
    weather: 'CLOUD',
    notes: 'Cloud com token Wet no tile 7 ou 3.',
    checkpoints: [
      cp('tdf25-17-s1', 'SPRINT', 15, 'Sprint Intermediário', 2),
      cp('tdf25-17-fin', 'SPRINT', 71, 'Chegada Valence', 5),
    ],
  },
  {
    n: 18,
    route: 'Vif — Courchevel (Col de la Loze)',
    subtitle: 'Mountain · 171.5 km · Etapa Rainha 5500m D+',
    setup: '1 2 M 9b R B s e K 5 Q H P Z 3 j i g O N V',
    weather: 'CLOUD',
    checkpoints: [
      cp('tdf25-18-k1', 'KOM', 38, 'Col de la Madeleine', 2),
      cp('tdf25-18-fin', 'KOM', 70, 'Chegada Col de la Loze', 5),
    ],
  },
  {
    n: 19,
    route: 'Albertville — La Plagne',
    subtitle: 'Mountain · 129.9 km · Alpes intensos (24 subidas)',
    setup: '1 2 m 3 C K O R 9 h s D B i j t Q N V',
    weather: 'CLOUD',
    notes: 'Cloud com token Wet no tile D, B ou N.',
    checkpoints: [
      cp('tdf25-19-k1', 'KOM', 31, 'Cormet de Roselend', 2),
      cp('tdf25-19-fin', 'KOM', 66, 'Chegada La Plagne', 5),
    ],
  },
  {
    n: 20,
    route: 'Nantua — Pontarlier',
    subtitle: 'Hilly · 184.2 km · Fuga dos baroudeurs',
    setup: '1 2 K R P 4 7 S 3 g i H T C O q j 8 e 9b x v',
    weather: 'STORM',
    checkpoints: [
      cp('tdf25-20-k1', 'KOM', 50, 'Col de la Croix de la Serra', 3),
      cp('tdf25-20-fin', 'SPRINT', 72, 'Chegada Pontarlier', 2),
    ],
  },
  {
    n: 21,
    route: 'Mantes-la-Ville — Paris Champs-Élysées',
    subtitle: 'Flat · 132.3 km · Grande Final em Paris (Montmartre)',
    setup: '1 3 k s r T 9b b p g e 8 i J o 5b 7b 4 v',
    weather: 'CLOUD',
    notes: 'Cloud com token Wet no tile 5, 7 ou 4. Tempos GC podem ser congelados após sprint intermediário.',
    checkpoints: [
      cp('tdf25-21-s1', 'SPRINT', 42, 'Sprint Montmartre', 2),
      cp('tdf25-21-fin', 'SPRINT', 68, 'Chegada Champs-Élysées', 5),
    ],
  },
]);

/**
 * GRAND TOUR OFICIAL (BASE + PELOTON) — 6 Etapas Clássicas (somente caixa base!)
 */
const OFFICIAL_CLASSIC_STAGES = buildStages('official-classic', 'Grand Tour Clássico', [
  {
    n: 1,
    route: 'Avenue Corso Paseo',
    subtitle: 'Flat · Clássica de abertura (caixa base a–u)',
    setup: 'a b c d e f g h i j k l m n o p q r s t u',
    weather: 'SUN',
    checkpoints: [cp('oc-01-fin', 'SPRINT', 67, 'Chegada Sprint', 5)],
  },
  {
    n: 2,
    route: 'La Classicissima',
    subtitle: 'Hilly · Colinas costeiras e descida final',
    setup: 'a b c g i D H K q n t m O L P e j r s f u',
    weather: 'CLOUD',
    checkpoints: [
      cp('oc-02-k1', 'KOM', 45, 'Cipressa / Poggio', 3),
      cp('oc-02-fin', 'SPRINT', 67, 'Chegada Sanremo', 3),
    ],
  },
  {
    n: 3,
    route: 'Col du Ballon',
    subtitle: 'Mountain · Escalada clássica',
    setup: 'a b q r C G K O D B H P s t M N E Q F j U',
    weather: 'CLOUD',
    checkpoints: [
      cp('oc-03-k1', 'KOM', 34, 'Col Intermediário', 2),
      cp('oc-03-fin', 'KOM', 68, 'Chegada no Alto', 5),
    ],
  },
  {
    n: 4,
    route: 'Contrarrelógio da Cidade',
    subtitle: 'Individual Time Trial · Técnico e veloz',
    setup: 'a b e g f h i j l o p q r u',
    weather: 'SUN',
    isTimeTrial: true,
    ittDeckFraction: 'ONE_THIRD',
    restDayAfter: true,
    notes: 'ITT curto (sem slipstreaming). Rest Day após a etapa.',
  },
  {
    n: 5,
    route: 'Etapa Rainha dos Alpes',
    subtitle: 'Mountain · Montanha pura',
    setup: 'a c h k M R Q L B i j D O G F p N E K s U',
    weather: 'STORM',
    checkpoints: [
      cp('oc-05-k1', 'KOM', 32, 'Passo Alpino 1', 3),
      cp('oc-05-fin', 'KOM', 68, 'Chegada Alpina', 5),
    ],
  },
  {
    n: 6,
    route: 'Boulevard Final',
    subtitle: 'Flat · Circuito decisivo de Sprint',
    setup: 'a d f b c e g h i j k l m n o p q r s t u',
    weather: 'SUN',
    checkpoints: [
      cp('oc-06-s1', 'SPRINT', 33, 'Sprint Intermediário', 3),
      cp('oc-06-fin', 'SPRINT', 67, 'Chegada Final', 5),
    ],
  },
]);

/**
 * Catálogo completo organizado por Campeonato (na ordem de prioridade aprovada:
 * 2026 primeiro + TdF 2025 completo + Grand Tour Oficial Clássico).
 */
export const TOUR_CATALOGS: readonly TourCatalog[] = [
  TDF_2026_CATALOG,
  {
    id: 'giro-2026',
    name: "Giro d'Italia 2026",
    year: 2026,
    region: 'Bulgária & Itália',
    description:
      'Todas as 21 etapas do Giro 2026 (Nesebăr → Roma), com Blockhaus, Dolomitas, ITT Viareggio–Massa, 4 Long Races e 3 Rest Days.',
    accentHex: '#ec4899',
    stages: GIRO_2026_STAGES,
  },
  {
    id: 'vuelta-2026',
    name: 'La Vuelta a España 2026',
    year: 2026,
    region: 'Mônaco & Espanha',
    description:
      'Todas as 21 etapas da Vuelta 2026 (Mônaco → Granada), com 2 ITTs, Andorra, Alto de Aitana, Calar Alto, Sierra Nevada e 4 Extended.',
    accentHex: '#dc2626',
    stages: VUELTA_2026_STAGES,
  },
  {
    id: 'tdf-2025',
    name: 'Tour de France 2025 (OSK)',
    year: 2025,
    region: 'França',
    description:
      'Todas as 21 etapas do 112º Tour de France (Lille → Paris), com 2 ITTs, 2 Rest Days, Pirineus, Mont Ventoux e Alpes.',
    accentHex: '#facc15',
    stages: TDF_2025_STAGES,
  },
  ...TDF_HISTORY_CATALOGS,
  {
    id: 'official-classic',
    name: 'Grand Tour Oficial (6 Etapas Base)',
    year: 2024,
    region: 'Europa Clássica',
    description:
      'Campeonato enxuto de 6 etapas usando exclusivamente tiles da caixa base (a–u / A–U), ideal para jogar o Grand Tour Oficial Solo.',
    accentHex: '#38bdf8',
    stages: OFFICIAL_CLASSIC_STAGES,
  },
];

export function findTourCatalog(tourCatalogId: string): TourCatalog | undefined {
  return TOUR_CATALOGS.find((t) => t.id === tourCatalogId);
}

export function findStageInCatalogs(stageId: string): StageBlueprint | undefined {
  for (const tour of TOUR_CATALOGS) {
    const found = tour.stages.find((s) => s.id === stageId);
    if (found) return found;
  }
  return undefined;
}
