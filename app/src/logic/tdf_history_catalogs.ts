import type { TourCatalog } from '../models/tour';
import type { CheckpointSpec, StageBlueprint } from '../models/track';
import { TILE_CATALOG } from './tile_catalog';

interface HistoricStageDef {
  readonly n: number;
  readonly route: string;
  readonly terrain: 'FLAT' | 'HILLY' | 'MOUNTAIN' | 'ITT';
  readonly setup: string;
  readonly ittDeckFraction?: 'ONE_THIRD' | 'TWO_THIRDS';
  readonly restDayAfter?: boolean;
  readonly notes?: string;
}

const TERRAIN_LABEL: Record<HistoricStageDef['terrain'], string> = {
  FLAT: 'Flat',
  HILLY: 'Hilly',
  MOUNTAIN: 'Mountain',
  ITT: 'Contrarrelógio Individual (ITT)',
};

/**
 * Calcula a linha de chegada e o topo da maior subida da sequência de tiles
 * para gerar checkpoints Sprint e KOM coerentes com a geometria real da pista.
 */
function buildAutoCheckpoints(
  stageId: string,
  def: HistoricStageDef,
  tokens: readonly string[],
): readonly CheckpointSpec[] {
  let squareIdx = 0;
  let startLineIdx = 0;
  let finishLineIdx = -1;
  let elevation = 0;
  let maxElevation = 0;
  let maxElevSquare = -1;
  const ascentSummits: number[] = [];
  let inAscent = false;

  for (const token of tokens) {
    const spec = TILE_CATALOG[token];
    if (!spec) continue;
    for (const sq of spec.squares) {
      if (sq.terrain === 'START') {
        startLineIdx = squareIdx + 1;
      }
      if (sq.terrain === 'ASCENT') {
        elevation += 1;
        inAscent = true;
        if (elevation > maxElevation) {
          maxElevation = elevation;
          maxElevSquare = squareIdx;
        }
      } else {
        if (inAscent) {
          ascentSummits.push(Math.max(startLineIdx, squareIdx - 1));
          inAscent = false;
        }
        if (sq.terrain === 'DESCENT') {
          elevation = Math.max(0, elevation - 1);
        }
      }
      if (sq.isAfterFinish && finishLineIdx === -1) {
        finishLineIdx = squareIdx;
      }
      squareIdx += 1;
    }
  }

  if (finishLineIdx === -1) {
    finishLineIdx = Math.max(startLineIdx + 10, squareIdx - 1);
  }
  const raceLen = Math.max(10, finishLineIdx - startLineIdx);
  const summitFinish = tokens[tokens.length - 1] === 'U' || tokens[tokens.length - 1] === 'V';

  const cps: CheckpointSpec[] = [];

  if (def.terrain === 'ITT') {
    cps.push({
      id: `${stageId}-fin`,
      kind: summitFinish ? 'KOM' : 'SPRINT',
      squareIndex: finishLineIdx,
      label: summitFinish ? `Chegada em Alto (ITT)` : 'Chegada ITT',
      points: summitFinish ? [3, 2, 1] : [2, 1],
    });
    return cps;
  }

  // Sprint intermediário ~42% do percurso
  const midSprintIdx = startLineIdx + Math.round(raceLen * 0.42);
  cps.push({
    id: `${stageId}-s1`,
    kind: 'SPRINT',
    squareIndex: midSprintIdx,
    label: 'Sprint Intermediário',
    points: def.terrain === 'FLAT' ? [3, 2, 1] : [2, 1],
  });

  // KOM principal (se houver subida no meio da etapa)
  const midSummits = ascentSummits.filter(
    (sq) => sq > startLineIdx + 8 && sq < finishLineIdx - 4,
  );
  if (midSummits.length > 0) {
    const primaryKomSq =
      maxElevSquare > startLineIdx + 8 && maxElevSquare < finishLineIdx - 4
        ? maxElevSquare
        : midSummits[midSummits.length - 1]!;
    cps.push({
      id: `${stageId}-k1`,
      kind: 'KOM',
      squareIndex: primaryKomSq,
      label: def.terrain === 'MOUNTAIN' ? 'Col Principal (KOM)' : 'Cota KOM',
      points: def.terrain === 'MOUNTAIN' ? [3, 2, 1] : [2, 1],
    });
  }

  // Chegada
  if (summitFinish) {
    cps.push({
      id: `${stageId}-kfin`,
      kind: 'KOM',
      squareIndex: finishLineIdx,
      label: 'Chegada em Alto (KOM)',
      points: def.terrain === 'MOUNTAIN' ? [5, 3, 2, 1] : [3, 2, 1],
    });
    cps.push({
      id: `${stageId}-fin`,
      kind: 'SPRINT',
      squareIndex: finishLineIdx,
      label: 'Chegada (Pontos)',
      points: [1],
    });
  } else {
    cps.push({
      id: `${stageId}-fin`,
      kind: 'SPRINT',
      squareIndex: finishLineIdx,
      label: `Chegada ${def.route.split('—')[1]?.trim() ?? ''}`.trim(),
      points: def.terrain === 'FLAT' ? [5, 3, 2, 1] : def.terrain === 'HILLY' ? [3, 2, 1] : [2, 1],
    });
  }

  return cps;
}

function buildHistoricStages(
  tourId: string,
  prefix: string,
  defs: readonly HistoricStageDef[],
): readonly StageBlueprint[] {
  return defs.map((d) => {
    const id = `${tourId}-s${String(d.n).padStart(2, '0')}`;
    const tokens = d.setup.trim().split(/\s+/);
    const subtitleParts = [TERRAIN_LABEL[d.terrain]];
    if (d.restDayAfter) subtitleParts.push('Rest Day após etapa');
    if (d.notes) subtitleParts.push(d.notes);

    return {
      id,
      tourId,
      stageNumber: d.n,
      name: `${prefix} · E${d.n}: ${d.route}`,
      subtitle: subtitleParts.join(' · '),
      setupTokens: tokens,
      ...(d.terrain === 'ITT' ? { isTimeTrial: true } : {}),
      ...(d.ittDeckFraction ? { ittDeckFraction: d.ittDeckFraction } : {}),
      ...(d.restDayAfter ? { restDayAfter: true } : {}),
      ...(d.notes ? { notes: d.notes } : {}),
      checkpoints: buildAutoCheckpoints(id, d, tokens),
    };
  });
}

/**
 * TOUR DE FRANCE 2024 — 21 Etapas Completas (OSK_Tour_de_France_2024.pdf)
 */
const TDF_2024_STAGES = buildHistoricStages('tdf-2024', 'TdF 2024', [
  { n: 1, route: 'Florence — Rimini', terrain: 'HILLY', setup: '1 2 Q L j p n R 3 i O B s C G 9 t K H E 4 u' },
  { n: 2, route: 'Cesenatico — Bologne', terrain: 'HILLY', setup: '1 2 3 C H G 9 k o J 4 8 t L i q R s F E p u' },
  { n: 3, route: 'Plaisance — Turin', terrain: 'FLAT', setup: '1 2 b 8 t p o 3 j s e c 5b 9b 7b g i 4 u' },
  { n: 4, route: 'Pinerolo — Valloire', terrain: 'MOUNTAIN', setup: '1 2 R 3 K L i g C Q H 9 j 4 M o D P e u' },
  { n: 5, route: 'St-Jean-de-Maurienne — St-Vulbas', terrain: 'FLAT', setup: '1 2 3 b O P F 7b k 9 e h j 8 i q t r S 4 u' },
  { n: 6, route: 'Mâcon — Dijon', terrain: 'FLAT', setup: '1 2 7b s j I q 3 b c o t p r k h d 9b 4 u' },
  { n: 7, route: 'Nuits-St-Georges — Gevrey-Chambertin', terrain: 'ITT', setup: 'a b c d R O K f H 9 t S q j l u' },
  { n: 8, route: 'Semur-en-Auxois — Colombey-les-deux-Églises', terrain: 'FLAT', setup: '1 2 I h K 9 8 g O s 3 e T 5b 7 p j 4 q r u' },
  { n: 9, route: 'Troyes — Troyes', terrain: 'HILLY', restDayAfter: true, notes: 'Setores de cascalho / paralelepípedo', setup: '1 2 q r 4b O H I T 9b 8 G B 7b 5 3b j p 6 u' },
  { n: 10, route: 'Orléans — St-Amand-Montrond', terrain: 'FLAT', setup: '1 2 b c e 3 g h i j k d 4 f o p q r s t 9b u' },
  { n: 11, route: 'Évaux-les-Bains — Le Lioran', terrain: 'HILLY', setup: '1 2 3 8 i O B s h C K p 9b j E R 4 D T g Q u' },
  { n: 12, route: 'Aurillac — Villeneuve-sur-Lot', terrain: 'FLAT', setup: '1 2 r B 3b p o 4b c h g i k 7b l s j T 9b u' },
  { n: 13, route: 'Agen — Pau', terrain: 'FLAT', setup: '1 2 b 3 e g c d 4 k I r 5b 7b J o s 9b u' },
  { n: 14, route: 'Pau — St-Lary-Soulan (Pla d\'Adet)', terrain: 'MOUNTAIN', setup: '1 2 i 3 C R K 9b G Q H F J O L 4 p E 6b U' },
  { n: 15, route: 'Loudenvielle — Plateau de Beille', terrain: 'MOUNTAIN', restDayAfter: true, setup: '1 M o E 3 t S N G B 4 j Q D P k i h C R 9b U' },
  { n: 16, route: 'Gruissan — Nîmes', terrain: 'FLAT', setup: '1 2 k T n e d o 3 p s 8 9 b c i g 4 u' },
  { n: 17, route: 'St-Paul-Trois-Châteaux — Superdévoluy', terrain: 'MOUNTAIN', setup: '1 2 f b k e i h 3 r S D 9 t p j Q N 4 g o U' },
  { n: 18, route: 'Gap — Barcelonnette', terrain: 'HILLY', setup: '1 2 p L d G s 9 T i 3 E B J O F Q H k r 4 u' },
  { n: 19, route: 'Embrun — Isola 2000', terrain: 'MOUNTAIN', setup: '1 2 k j M D 3 T I Q N 9b R O P H f 4 E G U' },
  { n: 20, route: 'Nice — Col de la Couillole', terrain: 'MOUNTAIN', setup: '1 2 D H 9 G p R L s i J 3 K N 4 e C q U' },
  { n: 21, route: 'Monaco — Nice', terrain: 'ITT', notes: 'Encerramento histórico em Nice', setup: 'a C K t p H 9 e g M q S B r l j I u' },
]);

/**
 * TOUR DE FRANCE 2023 — 21 Etapas Completas (OSK_Tour_de_France_2023.pdf)
 */
const TDF_2023_STAGES = buildHistoricStages('tdf-2023', 'TdF 2023', [
  { n: 1, route: 'Bilbao — Bilbao', terrain: 'HILLY', setup: '1 2 E i n r o Q 3 T h 4 c 7b p D 9 j k S G u' },
  { n: 2, route: 'Vitoria-Gasteiz — Saint-Sébastien', terrain: 'HILLY', setup: '1 2 g i j 3 n O 7 4 p k E S 8 C Q H 9 r t u' },
  { n: 3, route: 'Amorebieta-Etxano — Bayonne', terrain: 'FLAT', setup: '1 2 O i 5b 3 d C 9 S p j k l m n 4 u' },
  { n: 4, route: 'Dax — Nogaro', terrain: 'FLAT', setup: '1 2 l m 9 g t e s c 3 k p o h 7 q r J i 4 u' },
  { n: 5, route: 'Pau — Laruns', terrain: 'MOUNTAIN', setup: '1 2 d I j b R K 9b N 3 T e O q 4 G M P S h u' },
  { n: 6, route: 'Tarbes — Cauterets-Cambasque', terrain: 'MOUNTAIN', setup: '1 2 b E j l 3 C 9b K p G 5 Q 4 h I t R s U' },
  { n: 7, route: 'Mont-de-Marsan — Bordeaux', terrain: 'FLAT', setup: '1 2 p b g c o 3 I j h t d k 9b 5b q e S 4 u' },
  { n: 8, route: 'Libourne — Limoges', terrain: 'HILLY', setup: '1 2 h g k 3 c s e q J M f r o 4 T p i 6 9b u' },
  { n: 9, route: 'St-Léonard-de-Noblat — Puy de Dôme', terrain: 'MOUNTAIN', restDayAfter: true, setup: '1 2 l 3 s T k 6b p c R f 4 i h g Q E 9b O J U' },
  { n: 10, route: 'Vulcania — Issoire', terrain: 'HILLY', setup: '1 2 R 9 T G P F i C O 3 K n H b Q 4 s J e u' },
  { n: 11, route: 'Clermont-Ferrand — Moulins', terrain: 'FLAT', setup: '1 2 g S 5b 9 8 3 k e i h f 7b m T p r 4 u' },
  { n: 12, route: 'Roanne — Belleville-en-Beaujolais', terrain: 'HILLY', setup: '1 k 2 p r C S o H 9 q e t 3 G B i J N 4 l u' },
  { n: 13, route: 'Châtillon-sur-Chalaronne — Grand Colombier', terrain: 'MOUNTAIN', setup: '1 2 b p o l e 3 f h t 4 I j N 9b G R Q U' },
  { n: 14, route: 'Annemasse — Morzine', terrain: 'MOUNTAIN', setup: '1 2 R 3 E M 9 p j c i N Q 4 h s K o G t L u' },
  { n: 15, route: 'Les Gets — Saint-Gervais Mont-Blanc', terrain: 'MOUNTAIN', restDayAfter: true, setup: '1 2 i C D 3 t J h M L k r p 4 q s O E 9b G U' },
  { n: 16, route: 'Passy — Combloux', terrain: 'ITT', setup: 'a d E R S q P F h b m N j I U' },
  { n: 17, route: 'Saint-Gervais — Courchevel (Col de la Loze)', terrain: 'MOUNTAIN', setup: '1 2 M k E H F 3 N 4 p t G Q S j R O 9 I U' },
  { n: 18, route: 'Moûtiers — Bourg-en-Bresse', terrain: 'FLAT', setup: '1 2 3 e g r 8b k 9 b i 6b p o 4 c j s h u' },
  { n: 19, route: 'Moirans-en-Montagne — Poligny', terrain: 'HILLY', setup: '1 P 2 m 8b 3 S J t c d 9 h I o Q 4 f u' },
  { n: 20, route: 'Belfort — Le Markstein', terrain: 'MOUNTAIN', setup: '1 2 s T D 3 b k N I Q 4 p J M R 9 O h E G u' },
  { n: 21, route: 'St-Quentin-en-Yvelines — Paris', terrain: 'FLAT', setup: '1 2 m 7 k i q c g h J s p r t 3 4 9 u' },
]);

/**
 * TOUR DE FRANCE 2022 — 21 Etapas Completas (OSK_Tour_de_France_2022.pdf)
 */
const TDF_2022_STAGES = buildHistoricStages('tdf-2022', 'TdF 2022', [
  { n: 1, route: 'Copenhague — Copenhague', terrain: 'ITT', ittDeckFraction: 'TWO_THIRDS', notes: 'Prólogo urbano em Copenhague', setup: '1 e I O 9 g q r p J t S u' },
  { n: 2, route: 'Roskilde — Nyborg', terrain: 'FLAT', setup: '1 2 b e g 9 7 8 k i 5b J h 3 c d 4 u' },
  { n: 3, route: 'Vejle — Sønderborg', terrain: 'FLAT', restDayAfter: true, notes: 'Transferência Dinamarca → França', setup: '1 2 k g e q 5b n o p 7 9b 3 r s 8 j T h 4 u' },
  { n: 4, route: 'Dunkerque — Calais', terrain: 'HILLY', setup: '1 2 8 I p 3 g 5b C 9 j r K e q S n O 4 u' },
  { n: 5, route: 'Lille — Arenberg', terrain: 'FLAT', notes: 'Etapa dos Pavés (Cobblestones)', setup: '1 2 q s 3 e t r i 7 h k 4 6b J g 5 8 9b u' },
  { n: 6, route: 'Binche — Longwy', terrain: 'HILLY', setup: '1 2 b I T o K l 3 g S e r f p 4 8 M 9 j u' },
  { n: 7, route: 'Tomblaine — La Super Planche des Belles Filles', terrain: 'MOUNTAIN', setup: '1 2 b c 3 O 9 h J S p d Q 4 i f T r K G E U' },
  { n: 8, route: 'Dole — Lausanne', terrain: 'HILLY', setup: '1 2 b 3 e 7 g J H 9 T Q O s 8 4 k p r c U' },
  { n: 9, route: 'Aigle — Châtel', terrain: 'MOUNTAIN', restDayAfter: true, setup: '1 2 5b 3 p C G 9 s o e K D 4 m J R N i u' },
  { n: 10, route: 'Morzine — Megève', terrain: 'HILLY', setup: '1 P 2 7b H 9 T o Q R 3 8 k c e g 4 S N u' },
  { n: 11, route: 'Albertville — Col du Granon / Serre Chevalier', terrain: 'MOUNTAIN', setup: '1 2 p j C O 3 h T N 9b R q K 4 i g s E 7 U' },
  { n: 12, route: 'Briançon — Alpe d\'Huez', terrain: 'MOUNTAIN', setup: '1 S N i R 3 t m p C j Q 9b K H 4 2 G O E U' },
  { n: 13, route: 'Le Bourg-d\'Oisans — Saint-Étienne', terrain: 'FLAT', setup: '1 2 B r e g K 9 c D 3 S q i p O t H F 4 j u' },
  { n: 14, route: 'Saint-Étienne — Mende', terrain: 'HILLY', setup: '1 2 R h 9 f O j m g e 3 n S I T Q 4 p C K u' },
  { n: 15, route: 'Rodez — Carcassonne', terrain: 'FLAT', restDayAfter: true, setup: '1 2 H t I j l K S 9 b c e 3 r G o q 4 p d u' },
  { n: 16, route: 'Carcassonne — Foix', terrain: 'MOUNTAIN', setup: '1 2 5b i Q J B f S C O R 3 P H G 9b E 4 m u' },
  { n: 17, route: 'Saint-Gaudens — Peyragudes', terrain: 'MOUNTAIN', setup: '1 2 s e p M g O 3 b C q R 4 T I j K 9b U' },
  { n: 18, route: 'Lourdes — Hautacam', terrain: 'MOUNTAIN', setup: '1 2 3 R J O E K 9b B T p Q N 4 s h G 5 U' },
  { n: 19, route: 'Castelnau-Magnoac — Cahors', terrain: 'FLAT', setup: '1 2 b 3 k r s T 4 c d 5b I j 7b f 9b u' },
  { n: 20, route: 'Lacapelle-Marival — Rocamadour', terrain: 'ITT', setup: '1 b e k h i r t c d O P F M G j u' },
  { n: 21, route: 'Paris La Défense — Paris Champs-Élysées', terrain: 'FLAT', setup: '1 2 e o 5 7 k g h 9b q i r 3 4 p J b u' },
]);

/**
 * TOUR DE FRANCE 2021 — 21 Etapas Completas (OSK_Tour_de_France_2021.pdf)
 */
const TDF_2021_STAGES = buildHistoricStages('tdf-2021', 'TdF 2021', [
  { n: 1, route: 'Brest — Landerneau', terrain: 'HILLY', setup: '1 2 r 5 d E p 3 8 g i 9b 7b 4 q j s T o K U' },
  { n: 2, route: 'Perros-Guirec — Mûr-de-Bretagne', terrain: 'HILLY', setup: '1 2 i n 7 3 h r 5 J e 4 8 K Q p 9 S t O U' },
  { n: 3, route: 'Lorient — Pontivy', terrain: 'FLAT', setup: '1 2 o p 3 n t g q h r 7b 4 d e 5b k J S 9b i u' },
  { n: 4, route: 'Redon — Fougères', terrain: 'FLAT', setup: '1 2 p d e m 9 g i 7 o 8 J 3b k h 4 t S u' },
  { n: 5, route: 'Changé — Laval', terrain: 'ITT', setup: 'a l i O c n m B g J f u' },
  { n: 6, route: 'Tours — Châteauroux', terrain: 'FLAT', setup: '1 2 t r i e q p S b 3 k h g 4b J c m l 9b u' },
  { n: 7, route: 'Vierzon — Le Creusot', terrain: 'HILLY', setup: '1 2 3 i p k q e S R 7 4 b L H g J t D 9 8 u' },
  { n: 8, route: 'Oyonnax — Le Grand-Bornand', terrain: 'MOUNTAIN', setup: '1 2 c S O 7 3 q e G D 4 h J K N 9 r t u' },
  { n: 9, route: 'Cluses — Tignes', terrain: 'MOUNTAIN', restDayAfter: true, setup: '1 2 s q M j G 3 i k E 6 R h p 4 o T C 9b U' },
  { n: 10, route: 'Albertville — Valence', terrain: 'FLAT', setup: '1 2 q 8 3 e i k B g h p r m 4 s o f 9b j T u' },
  { n: 11, route: 'Sorgues — Malaucène (Duplo Mont Ventoux)', terrain: 'MOUNTAIN', setup: '1 2 l 8b 3 i t M K R 4 p s J O E Q 9b G H F u' },
  { n: 12, route: 'Saint-Paul-Trois-Châteaux — Nîmes', terrain: 'FLAT', setup: '1 2 b k t 3 e h o Q G c s r 4 d 7 j i 9b u' },
  { n: 13, route: 'Nîmes — Carcassonne', terrain: 'FLAT', setup: '1 2 b 7 k o r 3 c s t 4 h p j q I d 9b l u' },
  { n: 14, route: 'Carcassonne — Quillan', terrain: 'HILLY', setup: '1 2 d i h K 3 t s 8 G 9b E 7b 4 q j R L o p u' },
  { n: 15, route: 'Céret — Andorre-la-Vieille', terrain: 'MOUNTAIN', restDayAfter: true, setup: '1 2 j I C q R 3 s h D 9 O g L T k E N 4 p u' },
  { n: 16, route: 'Pas de la Case — Saint-Gaudens', terrain: 'HILLY', setup: '1 2 H t 8 Q 3 p j C R K 4 I 7 O 9 s e 5b u' },
  { n: 17, route: 'Muret — Saint-Lary-Soulan (Col du Portet)', terrain: 'MOUNTAIN', setup: '1 2 J i d C O Q s 3 p N E 4 r h 9b K 5 G U' },
  { n: 18, route: 'Pau — Luz Ardiden', terrain: 'MOUNTAIN', setup: '1 2 5b 8 3 G 6b E 9b Q 4 P j t C i O U' },
  { n: 19, route: 'Mourenx — Libourne', terrain: 'FLAT', setup: '1 2 P 8 3 h e g k b r o s c 4 T i J q d 9b u' },
  { n: 20, route: 'Libourne — Saint-Émilion', terrain: 'ITT', setup: 'a j e f p o n s q M I B k r c u' },
  { n: 21, route: 'Chatou — Paris Champs-Élysées', terrain: 'FLAT', setup: '1 2 e o 5 7 k g h 9b q i r 3 4 p J b u' },
]);

/**
 * TOUR DE FRANCE 2020 — 21 Etapas Completas (OSK_Tour_de_France_2020.pdf)
 */
const TDF_2020_STAGES = buildHistoricStages('tdf-2020', 'TdF 2020', [
  { n: 1, route: 'Nice Moyen Pays — Nice', terrain: 'FLAT', setup: '1 2 g q r c i 4 b d L e J k 3 s h o p 9b t u' },
  { n: 2, route: 'Nice Haut Pays — Nice', terrain: 'MOUNTAIN', setup: '1 2 o 3 j m g R K L B i t 9 s C Q P H e 4 u' },
  { n: 3, route: 'Nice — Sisteron', terrain: 'HILLY', setup: '1 2 r q C k 3 o s 7b M f H e I 4 g j T 9b p u' },
  { n: 4, route: 'Sisteron — Orcières-Merlette', terrain: 'HILLY', setup: '1 2 t k d 3 p o h s L b 9b R j q 4 I f E G U' },
  { n: 5, route: 'Gap — Privas', terrain: 'FLAT', setup: '1 2 H k r q 4 t s b F j 3 I n e G P o m 9b u' },
  { n: 6, route: 'Le Teil — Mont Aigoual', terrain: 'HILLY', setup: '1 2 o 9b r p g J d 3 b h i C t 4 s Q E K 8b u' },
  { n: 7, route: 'Millau — Lavaur', terrain: 'FLAT', setup: '1 2 r 5 e g 3 S j C P H K B i m o 4 q t 9b u' },
  { n: 8, route: 'Cazères-sur-Garonne — Loudenvielle', terrain: 'MOUNTAIN', setup: '1 2 4 q r j M E 9 B N G O P H F i 3 u' },
  { n: 9, route: 'Pau — Laruns', terrain: 'MOUNTAIN', restDayAfter: true, setup: '1 2 m 4 o q E D B r j 3 g k t i N H P S 9b u' },
  { n: 10, route: 'Île d\'Oléron — Île de Ré', terrain: 'FLAT', setup: '1 2 o p t e 4 k j b c r 3 i g l q s h d 9b u' },
  { n: 11, route: 'Châtelaillon-Plage — Poitiers', terrain: 'FLAT', setup: '1 2 S e t d n Q p k 3 g o f j 4 b r I h 9b u' },
  { n: 12, route: 'Chauvigny — Sarran', terrain: 'HILLY', setup: '1 2 r T s 4 b I q e K f o 3 h p 7 G L j 9b u' },
  { n: 13, route: 'Châtel-Guyon — Puy Mary', terrain: 'MOUNTAIN', setup: '1 2 I m K Q e 9b h T D 3 P F S J G R 4 C O U' },
  { n: 14, route: 'Clermont-Ferrand — Lyon', terrain: 'HILLY', setup: '1 2 r T 4 m s j N P H k 3 q i 6 g F o E 9b u' },
  { n: 15, route: 'Lyon — Grand Colombier', terrain: 'MOUNTAIN', restDayAfter: true, setup: '1 2 T I f 3 s g q m 9 J C L H P 4 O K R E U' },
  { n: 16, route: 'La Tour-du-Pin — Villard-de-Lans', terrain: 'HILLY', setup: '1 2 f I 3 h r o C Q P B j t 4 k S G E 9 m U' },
  { n: 17, route: 'Grenoble — Méribel (Col de la Loze)', terrain: 'MOUNTAIN', setup: '1 2 q 3 s I t J 9 l K O D B H P 4 C E G R U' },
  { n: 18, route: 'Méribel — La Roche-sur-Foron', terrain: 'MOUNTAIN', setup: '1 2 I S O Q E F 3 G L H 4 N 5 P B J 9b u' },
  { n: 19, route: 'Bourg-en-Bresse — Champagnole', terrain: 'FLAT', setup: '1 2 r o k l 9b n s Q T e 4 8 p j h 3 I f g u' },
  { n: 20, route: 'Lure — La Planche des Belles Filles', terrain: 'ITT', notes: 'Contrarrelógio em montanha', setup: '1 c f s p m E 9 J l I O G U' },
  { n: 21, route: 'Mantes-la-Jolie — Paris Champs-Élysées', terrain: 'FLAT', setup: '1 2 n 5 8b g p j c I o e 3 4 9 b u' },
]);

export const TDF_HISTORY_CATALOGS: readonly TourCatalog[] = [
  {
    id: 'tdf-2024',
    name: 'Tour de France 2024 (OSK)',
    year: 2024,
    region: 'Itália & França',
    description:
      'Todas as 21 etapas do 111º Tour de France (Florença → Nice), com Galibier, cascalho de Troyes, Plateau de Beille, Isola 2000 e ITT final em Nice.',
    accentHex: '#eab308',
    stages: TDF_2024_STAGES,
  },
  {
    id: 'tdf-2023',
    name: 'Tour de France 2023 (OSK)',
    year: 2023,
    region: 'País Basco & França',
    description:
      'Todas as 21 etapas do 110º Tour de France (Bilbao → Paris), com Puy de Dôme, Grand Colombier, ITT de Combloux e Col de la Loze.',
    accentHex: '#ca8a04',
    stages: TDF_2023_STAGES,
  },
  {
    id: 'tdf-2022',
    name: 'Tour de France 2022 (OSK)',
    year: 2022,
    region: 'Dinamarca & França',
    description:
      'Todas as 21 etapas do 109º Tour de France (Copenhague → Paris), com Pavés de Arenberg, Granon, Alpe d\'Huez, Hautacam e 2 ITTs.',
    accentHex: '#d97706',
    stages: TDF_2022_STAGES,
  },
  {
    id: 'tdf-2021',
    name: 'Tour de France 2021 (OSK)',
    year: 2021,
    region: 'Bretanha & França',
    description:
      'Todas as 21 etapas do 108º Tour de France (Brest → Paris), com Mûr-de-Bretagne, duplo Mont Ventoux, Col du Portet, Luz Ardiden e 2 ITTs.',
    accentHex: '#f59e0b',
    stages: TDF_2021_STAGES,
  },
  {
    id: 'tdf-2020',
    name: 'Tour de France 2020 (OSK)',
    year: 2020,
    region: 'Nice & França',
    description:
      'Todas as 21 etapas do 107º Tour de France (Nice → Paris), com Puy Mary, Grand Colombier, Col de la Loze e ITT lendário em La Planche des Belles Filles.',
    accentHex: '#fbbf24',
    stages: TDF_2020_STAGES,
  },
];
