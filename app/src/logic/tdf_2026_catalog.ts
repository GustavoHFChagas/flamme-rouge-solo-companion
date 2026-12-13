import type { TourCatalog, WeatherCondition } from '../models/tour';
import type { CheckpointSpec, StageBlueprint } from '../models/track';

function cp26(
  id: string,
  kind: 'SPRINT' | 'KOM' | 'REFRESH',
  profileSquare: number,
  label: string,
  topPoints = 0,
): CheckpointSpec {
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

interface Tdf26Def {
  readonly n: number;
  readonly route: string;
  readonly subtitle: string;
  readonly setup: string;
  readonly weather: WeatherCondition;
  readonly isTimeTrial?: boolean;
  readonly ittDeckFraction?: 'ONE_THIRD' | 'TWO_THIRDS';
  readonly isLongRace?: boolean;
  readonly restDayAfter?: boolean;
  readonly notes?: string;
  readonly checkpoints: readonly CheckpointSpec[];
}

const TDF_2026_DEFS: readonly Tdf26Def[] = [
  {
    n: 1,
    route: 'Barcelone-Fòrum — Barcelone (Stade Olympique)',
    subtitle: 'TTT / ITT · 19,6 km · Grand Départ Barcelona',
    setup: 'a b c T I r 6b d s K h q P 9 j o V',
    weather: 'SUN',
    isTimeTrial: true,
    ittDeckFraction: 'ONE_THIRD',
    notes: 'Contrarrelógio por equipes com tempos individuais · Remova 1 carta de cada valor.',
    checkpoints: [],
  },
  {
    n: 2,
    route: 'Tarragone — Barcelone (Montjuïc)',
    subtitle: 'Hills · 168,5 km · Circuito de Montjuïc',
    setup: '1 2 3 p I 4 C O s T B r l E f k G J h 9b Q v',
    weather: 'SUN',
    checkpoints: [
      cp26('tdf26-02-k1', 'KOM', 33, 'Côte de Begues', 2),
      cp26('tdf26-02-fin', 'SPRINT', 73, 'Chegada Stade Olympique', 3),
    ],
  },
  {
    n: 3,
    route: 'Granollers — Les Angles',
    subtitle: 'Mountain · 195,9 km · Pirineus Catalães',
    setup: '1 2 O J 3 X z Y p T q Q E L n s R h k I 9b V',
    weather: 'HEATWAVE',
    checkpoints: [
      cp26('tdf26-03-k1', 'KOM', 50, 'Col de Toses / Calvaire', 5),
      cp26('tdf26-03-fin', 'KOM', 74, 'Chegada Les Angles', 2),
    ],
  },
  {
    n: 4,
    route: 'Carcassonne — Foix',
    subtitle: 'Hills · 181,9 km · Col de Montségur',
    setup: '1 2 o I 6b 3 j Y C Q g s H 9 k r D F p T e v',
    weather: 'HEATWAVE',
    checkpoints: [
      cp26('tdf26-04-k1', 'KOM', 58, 'Col de Montségur', 2),
      cp26('tdf26-04-fin', 'SPRINT', 72, 'Chegada Foix', 3),
    ],
  },
  {
    n: 5,
    route: 'Lannemezan — Pau',
    subtitle: 'Flat · 158,3 km · Primeiro sprint massivo',
    setup: '1 2 B r J i S 3 n l Z k g h 9b E p q t 4 v',
    weather: 'HEATWAVE',
    checkpoints: [
      cp26('tdf26-05-s1', 'SPRINT', 52, 'Sprint Vic-en-Bigorre', 2),
      cp26('tdf26-05-fin', 'SPRINT', 70, 'Chegada Pau', 5),
    ],
  },
  {
    n: 6,
    route: 'Pau — Gavarnie-Gèdre',
    subtitle: 'Mountain · 186,2 km · Col d\'Aspin & Col du Tourmalet',
    setup: '1 2 7b J e 4 Q S f t K D P 9b C N B i O V',
    weather: 'HEATWAVE',
    checkpoints: [
      cp26('tdf26-06-k1', 'KOM', 44, 'Col d\'Aspin', 2),
      cp26('tdf26-06-k2', 'KOM', 62, 'Col du Tourmalet (HC)', 5),
    ],
  },
  {
    n: 7,
    route: 'Hagetmau — Bordeaux',
    subtitle: 'Flat · 175,1 km · Place des Quinconces',
    setup: '1 2 Y X p t q 3 c I 8 k r s 9b h d 4 v',
    weather: 'HEATWAVE',
    checkpoints: [
      cp26('tdf26-07-s1', 'SPRINT', 40, 'Sprint Landiras', 2),
      cp26('tdf26-07-fin', 'SPRINT', 70, 'Chegada Bordeaux', 5),
    ],
  },
  {
    n: 8,
    route: 'Périgueux — Bergerac',
    subtitle: 'Flat · 180,4 km · Dordonha',
    setup: '1 2 3 p h e k J i o g 7b 4 8 s T r Y q 9b v',
    weather: 'HEATWAVE',
    checkpoints: [
      cp26('tdf26-08-s1', 'SPRINT', 37, 'Sprint Le Buisson-de-Cadouin', 2),
      cp26('tdf26-08-fin', 'SPRINT', 67, 'Chegada Bergerac', 5),
    ],
  },
  {
    n: 9,
    route: 'Malemort — Ussel',
    subtitle: 'Hills · 185,5 km · Rest Day Cantal após etapa',
    setup: '1 2 x g k Q b S R L y T O h 8 9 j p m v',
    weather: 'HEATWAVE',
    restDayAfter: true,
    notes: 'Etapa encurtada em 30 km devido à onda de calor (Canicule). Rest Day no Cantal.',
    checkpoints: [
      cp26('tdf26-09-k1', 'KOM', 34, 'Suc au May / Mont Bessou', 2),
      cp26('tdf26-09-fin', 'SPRINT', 69, 'Chegada Ussel', 3),
    ],
  },
  {
    n: 10,
    route: 'Aurillac — Le Lioran',
    subtitle: 'Mountain · 166,6 km · Puy Mary & Col de Pertus',
    setup: '1 2 3 4 I D G H l K 9 N O B C J R P Q v',
    weather: 'HEATWAVE',
    checkpoints: [
      cp26('tdf26-10-k1', 'KOM', 51, 'Puy Mary — Pas de Peyrol', 2),
      cp26('tdf26-10-k2', 'KOM', 67, 'Col de Pertus', 5),
    ],
  },
  {
    n: 11,
    route: 'Vichy — Nevers',
    subtitle: 'Flat · 161,3 km',
    setup: '1 2 c 5b h q t S m 3 f X o 8 b 9b v',
    weather: 'CLOUD',
    checkpoints: [
      cp26('tdf26-11-s1', 'SPRINT', 12, 'Sprint Saint-Pourçain', 2),
      cp26('tdf26-11-fin', 'SPRINT', 70, 'Chegada Nevers', 5),
    ],
  },
  {
    n: 12,
    route: 'Circuit Nevers Magny-Cours — Chalon-sur-Saône',
    subtitle: 'Flat · 179,1 km',
    setup: '1 2 f e g 4 k r 5b 8 9 s p o h 7b 3 i q J T v',
    weather: 'SUN',
    checkpoints: [
      cp26('tdf26-12-s1', 'SPRINT', 18, 'Sprint Decize', 2),
      cp26('tdf26-12-fin', 'SPRINT', 72, 'Chegada Chalon-sur-Saône', 5),
    ],
  },
  {
    n: 13,
    route: 'Dole — Belfort',
    subtitle: 'Hills · 205,8 km · Ballon d\'Alsace',
    setup: '1 2 j g q e 3 S d I o C 9 k R N P H Z 4 T v',
    weather: 'SUN',
    checkpoints: [
      cp26('tdf26-13-k1', 'KOM', 53, 'Ballon d\'Alsace', 3),
      cp26('tdf26-13-fin', 'SPRINT', 72, 'Chegada Belfort', 2),
    ],
  },
  {
    n: 14,
    route: 'Mulhouse — Le Markstein Fellering',
    subtitle: 'Mountain · 155,3 km · Grand Ballon & Col du Haag',
    setup: '1 2 N E k B I C O 9 f G Q L H d j R M v',
    weather: 'SUN',
    checkpoints: [
      cp26('tdf26-14-k1', 'KOM', 50, 'Ballon d\'Alsace', 2),
      cp26('tdf26-14-k2', 'KOM', 71, 'Col du Haag / Le Markstein', 5),
    ],
  },
  {
    n: 15,
    route: 'Champagnole — Plateau de Solaison',
    subtitle: 'Mountain · 183,9 km · Col de la Croisette · Rest Day Haute-Savoie',
    setup: '1 2 h T 3 O m g C R E P F I Q 4 j 9 s K 8b V',
    weather: 'SUN',
    restDayAfter: true,
    checkpoints: [
      cp26('tdf26-15-k1', 'KOM', 39, 'Col de la Croisette (Le Salève)', 2),
      cp26('tdf26-15-fin', 'KOM', 74, 'Plateau de Solaison (HC)', 5),
    ],
  },
  {
    n: 16,
    route: 'Évian-les-Bains — Thonon-les-Bains',
    subtitle: 'ITT · 26,1 km · Côte de Larringes',
    setup: 'A e M O N t i H 9 Z B J k s p v',
    weather: 'SUN',
    isTimeTrial: true,
    ittDeckFraction: 'ONE_THIRD',
    notes: 'Contrarrelógio individual · Remova 1 carta de cada valor.',
    checkpoints: [
      cp26('tdf26-16-k1', 'KOM', 19, 'Côte de Larringes', 1),
      cp26('tdf26-16-fin', 'SPRINT', 49, 'Chegada Thonon-les-Bains', 2),
    ],
  },
  {
    n: 17,
    route: 'Chambéry — Voiron',
    subtitle: 'Flat · 174,7 km · Bauges & Chartreuse',
    setup: '1 2 5 7b e O B 4 3 s i j p T c r h f 9b v',
    weather: 'SUN',
    checkpoints: [
      cp26('tdf26-17-s1', 'SPRINT', 59, 'Sprint Colombe', 2),
      cp26('tdf26-17-fin', 'SPRINT', 73, 'Chegada Voiron', 5),
    ],
  },
  {
    n: 18,
    route: 'Voiron — Orcières-Merlette',
    subtitle: 'Mountain · 185,2 km · Côte d\'Engins & Orcières',
    setup: '1 2 C q E p T 3 d N S g h 9 K r f I J M O V',
    weather: 'SUN',
    checkpoints: [
      cp26('tdf26-18-k1', 'KOM', 19, 'Côte d\'Engins', 2),
      cp26('tdf26-18-fin', 'KOM', 74, 'Orcières-Merlette', 5),
    ],
  },
  {
    n: 19,
    route: 'Gap — Alpe d\'Huez (Ato I)',
    subtitle: 'Mountain · 127,9 km · Bayard, Noyer & 21 curvas',
    setup: '1 j N 9b C s R 4 I p m D F h K O t G Q E V',
    weather: 'SUN',
    checkpoints: [
      cp26('tdf26-19-k1', 'KOM', 24, 'Col du Noyer', 2),
      cp26('tdf26-19-fin', 'KOM', 68, 'Alpe d\'Huez (HC)', 5),
    ],
  },
  {
    n: 20,
    route: 'Le Bourg-d\'Oisans — Alpe d\'Huez (Ato II)',
    subtitle: 'Mountain · 170,9 km · Long Race (Croix de Fer, Galibier, Sarenne)',
    setup: '1 2 M D B i J 3 T C R K X 9 E Q N L H 4 S O 5 G p v',
    weather: 'CLOUD',
    isLongRace: true,
    notes: 'Etapa Rainha prolongada (5.600 m D+) · Use regra de Refresh no ícone azul.',
    checkpoints: [
      cp26('tdf26-20-ref', 'REFRESH', 54, 'Refresh / Supply (Galibier)'),
      cp26('tdf26-20-k1', 'KOM', 71, 'Col du Galibier (HC)', 5),
      cp26('tdf26-20-k2', 'KOM', 94, 'Col de Sarenne / Alpe d\'Huez (HC)', 2),
    ],
  },
  {
    n: 21,
    route: 'Paris Champs-Élysées — Paris (Butte Montmartre)',
    subtitle: 'Flat · 88,7 km · 3 passagens na Butte Montmartre',
    setup: '1 9 s n J r y g 7 H I k 8 P q e T 3b 4 v',
    weather: 'CLOUD',
    notes: 'Tempos congelados na largada · 3 passagens na Butte Montmartre.',
    checkpoints: [
      cp26('tdf26-21-s1', 'SPRINT', 19, 'Sprint Haut des Champs-Élysées', 2),
      cp26('tdf26-21-fin', 'SPRINT', 65, 'Chegada Champs-Élysées', 5),
    ],
  },
];

const TDF_2026_STAGES: readonly StageBlueprint[] = TDF_2026_DEFS.map((d) => ({
  id: `tdf-2026-s${String(d.n).padStart(2, '0')}`,
  tourId: 'tdf-2026',
  stageNumber: d.n,
  name: `TdF 2026 · E${d.n}: ${d.route}`,
  subtitle: d.subtitle,
  setupTokens: d.setup.trim().split(/\s+/),
  ...(d.isTimeTrial ? { isTimeTrial: true } : {}),
  ...(d.ittDeckFraction ? { ittDeckFraction: d.ittDeckFraction } : {}),
  ...(d.isLongRace ? { isLongRace: true } : {}),
  ...(d.restDayAfter ? { restDayAfter: true } : {}),
  baseWeatherHint: d.weather,
  ...(d.notes ? { notes: d.notes } : {}),
  checkpoints: d.checkpoints,
}));

export const TDF_2026_CATALOG: TourCatalog = {
  id: 'tdf-2026',
  name: 'Tour de France 2026 (OSK)',
  year: 2026,
  region: 'Espanha & França',
  description:
    'Todas as 21 etapas do 113º Tour de France (Barcelona → Paris Montmartre), com TTT/ITT em Montjuïc, Tourmalet, Puy Mary, Solaison, dupla chegada no Alpe d\'Huez (E20 Long Race) e 2 Rest Days.',
  accentHex: '#fde047',
  stages: TDF_2026_STAGES,
};
