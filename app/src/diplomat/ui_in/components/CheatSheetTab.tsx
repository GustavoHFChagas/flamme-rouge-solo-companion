import { useMemo, useState, type ReactNode } from 'react';
import { BookOpen, CloudRain, Compass, Flame, Mountain, Search, Shield, Trophy, Wind } from 'lucide-react';
import {
  ExhaustionIcon,
  FlammeRougePennant,
  JerseyIcon,
  MeteoTokenIcon,
  RiderSilhouetteIcon,
  SlipstreamIcon,
  TerrainBadgeIcon,
  WeatherBadgeIcon,
} from './CyclingIcons';

function renderRuleItemIcon(term: string): ReactNode {
  const t = term.toLowerCase();
  if (t.startsWith('ascent')) return <TerrainBadgeIcon terrain="ASCENT" className="h-5 w-5 shrink-0" />;
  if (t.startsWith('descent')) return <TerrainBadgeIcon terrain="DESCENT" className="h-5 w-5 shrink-0" />;
  if (t.startsWith('supply')) return <TerrainBadgeIcon terrain="SUPPLY" className="h-5 w-5 shrink-0" />;
  if (t.startsWith('cobblestones')) return <TerrainBadgeIcon terrain="COBBLESTONES" className="h-5 w-5 shrink-0" />;
  if (t.startsWith('roundabout')) return <TerrainBadgeIcon terrain="ROUNDABOUT" className="h-5 w-5 shrink-0" />;
  if (t.startsWith('finish')) return <FlammeRougePennant className="h-5 w-5 shrink-0" />;
  if (t.startsWith('headwind')) return <MeteoTokenIcon token="HEADWIND" className="h-5 w-5 shrink-0" />;
  if (t.startsWith('tailwind')) return <MeteoTokenIcon token="TAILWIND" className="h-5 w-5 shrink-0" />;
  if (t.startsWith('crosswind')) return <MeteoTokenIcon token="CROSSWIND" className="h-5 w-5 shrink-0" />;
  if (t.startsWith('wet') || t.startsWith('crashes')) return <MeteoTokenIcon token="WET" className="h-5 w-5 shrink-0" />;
  if (t.startsWith('fog')) return <MeteoTokenIcon token="FOG" className="h-5 w-5 shrink-0" />;
  if (t.startsWith('storm')) return <WeatherBadgeIcon weather="STORM" className="h-5 w-5 shrink-0" />;
  if (t.startsWith('wind')) return <WeatherBadgeIcon weather="WIND" className="h-5 w-5 shrink-0" />;
  if (t.startsWith('cloud')) return <WeatherBadgeIcon weather="CLOUD" className="h-5 w-5 shrink-0" />;
  if (t.startsWith('sun')) return <WeatherBadgeIcon weather="SUN" className="h-5 w-5 shrink-0" />;
  if (t.startsWith('heatwave')) return <WeatherBadgeIcon weather="HEATWAVE" className="h-5 w-5 shrink-0" />;
  if (t.includes('slipstream') || t.includes('vácuo')) return <SlipstreamIcon className="h-5 w-5 shrink-0 text-sky-500" />;
  if (t.includes('exhaustion')) return <ExhaustionIcon className="h-5 w-5 shrink-0" />;
  if (t.includes('gruppetto')) return <RiderSilhouetteIcon riderClass="GRUPPETTO" className="h-5 w-6 shrink-0" />;
  if (t.includes('peloton')) return <RiderSilhouetteIcon riderClass="PELOTON" className="h-5 w-6 shrink-0" />;
  if (t.includes('muscle')) return <RiderSilhouetteIcon riderClass="ROULEUR" className="h-5 w-6 shrink-0" />;
  if (t.includes('super combativo')) return <JerseyIcon variant="COMBATIVE" className="h-5 w-5 shrink-0" />;
  if (t.includes('gc') || t.includes('tour points')) return <JerseyIcon variant="YELLOW" className="h-5 w-5 shrink-0" />;
  return null;
}

interface CheatSheetSection {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly badge?: string;
  readonly accentClass: string;
  readonly items: readonly {
    readonly term: string;
    readonly badge?: string;
    readonly description: string;
  }[];
}

const CHEAT_SHEET_SECTIONS: readonly CheatSheetSection[] = [
  {
    id: 'terrain',
    category: 'Terrenos',
    title: 'Terrenos da Pista',
    badge: 'Base + Peloton + Grand Tour',
    accentClass: 'border-red-800/50 bg-red-950/15',
    items: [
      {
        term: 'Ascent (Subida · Vermelho)',
        badge: 'Máx. 5 · Sem Vácuo',
        description:
          'Qualquer movimento que comece, atravesse ou termine em casa vermelha é limitado ao máximo de 5 casas. Não dá nem recebe Slipstreaming. Exceção OSK/Especialistas: cartas vermelhas 6▲ e 7▲ movem 6/7 na subida; cartas 6+ e 7+ ganham +1 extra (7 ou 8).',
      },
      {
        term: 'Descent (Descida · Azul)',
        badge: 'Mín. 5',
        description:
          'Se o ciclista COMEÇAR o turno em uma casa azul, qualquer carta menor que 5 vale 5 (inclusive Exhaustion 2!). Cartas Descendeur 3[7▼] valem mínimo 7 na descida. Slipstreaming funciona normalmente.',
      },
      {
        term: 'Supply Zone (Ciano · 3 Faixas)',
        badge: 'Mín. 4 · 3 Faixas',
        description:
          'Se COMEÇAR o turno na Supply Zone, velocidade mínima é 4. Slipstreaming funciona normalmente. Funil 3→2: se 3 ciclistas lado a lado puxam vácuo para 2 faixas, os 2 da direita avançam e o 3º fica na faixa direita travando quem está atrás.',
      },
      {
        term: 'Cobblestones / Estreito (Pavé · Marrom/Roxo)',
        badge: '1 Faixa · Sem Vácuo',
        description:
          'Trechos estreitos (geralmente 1 faixa). Assim como subidas, não há Slipstreaming para ou de ciclistas sobre paralelepípedos. O Gruppetto ocupa apenas 1 faixa aqui.',
      },
      {
        term: 'Roundabout (Rotatória · x/y)',
        badge: 'Grand Tour',
        description:
          'Divide a pista em dois ramos ao redor da ilha central antes de voltar a se unir. No app você pode usar −/+ em Bots & Placar caso um ciclista pegue o ramo mais longo na mesa.',
      },
      {
        term: 'Finish (Linha de Chegada · Amarelo)',
        badge: 'Faixas Infinitas',
        description:
          'Após cruzar a linha de chegada, o número de ciclistas lado a lado por casa é infinito (ninguém fica bloqueado). No modo OSK, aplica-se Slipstreaming também após a linha.',
      },
    ],
  },
  {
    id: 'meteo-tokens',
    category: 'Météo',
    title: 'Tokens de Météo (Por Tile Reto)',
    badge: 'Météo + OSK',
    accentClass: 'border-sky-800/50 bg-sky-950/15',
    items: [
      {
        term: 'Headwind (Vento Contra · -1)',
        badge: 'Compra 3 cartas',
        description:
          'Jogador começando neste tile compra apenas 3 cartas (em vez de 4). Bots OSK compram apenas 1 carta única (sem direito à 2ª carta da matriz).',
      },
      {
        term: 'Tailwind (Vento a Favor · +1)',
        badge: 'Compra 5 cartas',
        description:
          'Jogador começando neste tile compra 5 cartas (em vez de 4). Bots OSK compram +1 carta adicional para escolher a melhor.',
      },
      {
        term: 'Crosswind (Vento Lateral)',
        badge: 'Sem Vácuo',
        description:
          'Nenhum ciclista sobre este tile pode dar ou receber Slipstreaming (ideal para criar leques/echelons!).',
      },
      {
        term: 'Wet (Chuva / Piso Molhado)',
        badge: 'Risco de Queda',
        description:
          'Se um ciclista TERMINAR o movimento neste tile tendo perdido 1 ou mais casas por bloqueio de outros ciclistas, ele CAI (Crash).',
      },
      {
        term: 'Fog (Neblina · Token Branco OSK)',
        badge: 'OSK Exclusivo',
        description:
          'Se um ciclista jogar sua MAIOR carta (9, 8, 7 ou 2/9) e for bloqueado por outros ciclistas neste tile, ele CAI (Crash).',
      },
      {
        term: 'Crashes (Regras de Queda)',
        badge: '-2 no Próx. Turno',
        description:
          'Deite a miniatura na mesma faixa. Sem Slipstreaming para/da casa com caído. Se TODAS as faixas da casa tiverem caídos, a casa fica totalmente bloqueada (quem passaria para atrás dela; se cair em Wet, cai também!). No turno seguinte: levante e subtraia 2 da carta (APÓS ajuste de Descida/Supply; teto de Ascent continua 5).',
      },
    ],
  },
  {
    id: 'meteo-osk',
    category: 'Météo',
    title: 'Os 5 Climas OSK (2d6 Markov)',
    badge: 'Rules_2026.06',
    accentClass: 'border-amber-800/50 bg-amber-950/15',
    items: [
      {
        term: 'Storm (2–3 inicial)',
        badge: 'Wet + Curvas 90°',
        description:
          'Usa token Wet obrigatório. Além disso, existe risco de queda (se bloqueado) em todas as curvas em ângulo reto planas ou em descida: e, g, i, j, o, p, I, J, P.',
      },
      {
        term: 'Wind (4 ou 6 inicial)',
        badge: '3 Ventos',
        description:
          'Inclui obrigatoriamente os 3 tokens de vento (Crosswind, Tailwind, Headwind) e remove o token Fog.',
      },
      {
        term: 'Cloud (5, 7 ou 9 inicial)',
        badge: 'Météo Completo',
        description: 'Joga com a expansão Météo completa (todos os tokens possíveis, incluindo Fog).',
      },
      {
        term: 'Sun (8 ou 10 inicial)',
        badge: 'Sem Wet/Fog',
        description: 'Joga com Météo sem os tokens Wet (chuva) e Fog (neblina).',
      },
      {
        term: 'Heatwave (11–12 inicial)',
        badge: 'Exh no TOPO!',
        description:
          'Sem Wet, Tailwind, Headwind nem Fog (apenas Crosswind possível). Calor extremo: toda carta de Exhaustion recebida vai para o TOPO do seu baralho (você a compra no próximo turno!).',
      },
    ],
  },
  {
    id: 'turn-flow',
    category: 'Fluxo do Turno',
    title: 'Sequência do Turno, Vácuo & Exhaustion',
    badge: 'Passo a Passo',
    accentClass: 'border-emerald-800/50 bg-emerald-950/15',
    items: [
      {
        term: '1. Fase de Energia',
        badge: 'Cartas Físicas',
        description:
          'Você compra 4 cartas físicas (3 em Headwind, 5 em Tailwind) para cada ciclista seu, escolhe 1 e recicla as demais. Informe os valores no app; os bots compram depois.',
      },
      {
        term: '2. Fase de Movimentação',
        badge: 'Frente→Trás · Dir→Esq',
        description:
          'Move-se sempre o ciclista mais à frente primeiro; empatados na mesma casa, move quem está na faixa mais à DIREITA (Faixa 1). Pode passar por outros ciclistas, mas nunca terminar em casa cheia (para na primeira casa livre atrás).',
      },
      {
        term: '3. Fase de Vácuo (Slipstreaming)',
        badge: 'Trás→Frente · Gap de 1',
        description:
          'Verifique de trás para a frente: se houver EXATAMENTE 1 casa vazia entre a frente de um grupo e a traseira do grupo à frente, todo o grupo de trás avança +1 casa (pode gerar efeito dominó!). Bloqueado em: Ascent, Cobblestones, Crosswind, casa com caído e Time Trial (ITT).',
      },
      {
        term: '4. Fase de Exhaustion (Fadiga)',
        badge: 'Casa Vazia à Frente',
        description:
          'Todo ciclista humano com a casa imediatamente à frente VAZIA recebe 1 carta de Exhaustion (valor 2) no descarte (ou no TOPO se Heatwave). Bots NÃO recebem Exhaustion por andar na frente. Ciclistas atrás e descolados do Gruppetto não levam Exhaustion.',
      },
    ],
  },
  {
    id: 'bots-gruppetto',
    category: 'Bots & OSK',
    title: 'Gruppetto, Breakaway & IA dos Bots',
    badge: 'OSK & Oficial',
    accentClass: 'border-purple-800/50 bg-purple-950/15',
    items: [
      {
        term: 'Gruppetto (OSK)',
        badge: '5 Plano · 3 Sub · 6 Desc',
        description:
          'Começa na última linha do Start. Ocupa 2 faixas (1 em pavé). Velocidade fixa pela casa de saída: 5 plano/supply, 3 subida, 6 descida. Recebe vácuo, nunca cai nem derruba. Se bloquear um ciclista, INVERTE as posições! Quem chega depois dele recebe o mesmo tempo dele.',
      },
      {
        term: 'IA dos Bots OSK (Matrizes)',
        badge: 'Verde > Amar > Lar > Verm',
        description:
          'Classifica etapa: Flat (<6 subidas), Hilly (6–11), Mountain (>11). Compra 1ª carta: se for Verde (1), joga; senão compra 2ª e escolhe a melhor prioridade. Cartas não usadas voltam ao FUNDO do baralho. Peloton sempre compra só 1 carta. Recovery/Relentless dão +1 carta no próximo turno.',
      },
      {
        term: 'Breakaway (Fuga OSK · Tile 2)',
        badge: 'Teto 11 · +1 Baroudeur',
        description:
          '2 rodadas de lance (evitando cartas com poder nos bots). Todos bots participam exceto Peloton. Se a 2ª carta estourar >11, o bot compra outra mantendo a 1ª. Baroudeur soma +1. Máx. 1 ciclista por time na fuga. Bot vencedor ganha +1 Exhaustion.',
      },
      {
        term: 'Bots Oficiais (Peloton & Muscle)',
        badge: 'Grand Tour Oficial',
        description:
          'Peloton Team usa 1 único deck Rouleur + 2 cartas Attack! 2/9 para os 2 ciclistas (em 2/9, o da frente anda 2 e o de trás anda 9!). Muscle Team usa deck próprio com +1 carta Muscle 5 no Sprinteur; ambos sempre compram 1 carta.',
      },
    ],
  },
  {
    id: 'grand-tour',
    category: 'Campeonato',
    title: 'Regras de Campeonato (Grand Tour, ITT & Long Race)',
    badge: 'Multi-Etapas',
    accentClass: 'border-yellow-700/50 bg-yellow-950/15',
    items: [
      {
        term: 'Classificação Geral (GC · Camisa Amarela)',
        badge: 'Minutos + 10s',
        description:
          'Cada turno após o 1º cruzar a meta soma +1:00 (60s). Cada casa além da meta desconta -10s. Grupo conectado sem espaços vazios recebe o mesmo tempo do líder do grupo! Top 2 da etapa ganham -10s de bônus.',
      },
      {
        term: 'Super Combativo (OSK) & Tour Points (TP)',
        badge: 'Camisas & Pontos',
        description:
          'Super Combativo: +1 token ao líder de cada turno; quem tiver mais tokens ganha 1 ponto na etapa (desempate: esteve na fuga > melhor chegada). Tour Points: 3/2/1 TP para Top 3 de cada etapa + 3/2/1 TP para Top 3 da GC final.',
      },
      {
        term: 'Entre Etapas & Rest Day',
        badge: 'Fadiga & Grid Reverso',
        description:
          'Entre etapas normais, você descarta metade das Exhaustions (arredondado p/ baixo) e carrega o resto. Bot vencedor de etapa (OSK) recebe +1 Exhaustion. Em Rest Day, toda fadiga acumulada é zerada e o clima 2d6 é rolado do zero! Grid da próxima etapa: ordem reversa da GC.',
      },
      {
        term: 'Time Trial (ITT) & Long Races (Refresh)',
        badge: 'Etapas Especiais',
        description:
          'ITT: sem Slipstreaming; remove 1/3 (deixa 2 de cada) ou 2/3 (deixa 1 de cada) das cartas de energia e mantém 1/3 das Exhaustions. Long Race (Refresh R): bots recompram cartas até somar energia 24–25 (embaralhadas no fundo) e o Météo é ressorteado.',
      },
    ],
  },
];

export function CheatSheetTab() {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(CHEAT_SHEET_SECTIONS.map((s) => s.category)))],
    [],
  );

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHEAT_SHEET_SECTIONS.filter(
      (sec) => selectedCategory === 'ALL' || sec.category === selectedCategory,
    )
      .map((sec) => {
        if (!q) return sec;
        const matchingItems = sec.items.filter(
          (item) =>
            item.term.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            (item.badge?.toLowerCase().includes(q) ?? false),
        );
        return { ...sec, items: matchingItems };
      })
      .filter((sec) => sec.items.length > 0);
  }, [query, selectedCategory]);

  const iconForSection = (id: string) => {
    switch (id) {
      case 'terrain':
        return <Mountain className="h-4 w-4 text-red-400" />;
      case 'meteo-tokens':
        return <CloudRain className="h-4 w-4 text-sky-400" />;
      case 'meteo-osk':
        return <Flame className="h-4 w-4 text-amber-400" />;
      case 'turn-flow':
        return <Wind className="h-4 w-4 text-emerald-400" />;
      case 'bots-gruppetto':
        return <Shield className="h-4 w-4 text-purple-400" />;
      case 'grand-tour':
        return <Trophy className="h-4 w-4 text-yellow-400" />;
      default:
        return <Compass className="h-4 w-4 text-zinc-400" />;
    }
  };

  return (
    <div className="space-y-4">
      <section className="fr-panel rounded-2xl overflow-hidden">
        <div className="fr-ribbon px-4 py-2 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-amber-300" />
          <h2 className="text-sm font-bold">Cheat Sheet — Guia Rápido Oficial de Regras</h2>
        </div>

        <div className="p-4 space-y-3">
          <p className="text-xs fr-text-secondary">
            Consulta instantânea com a iconografia oficial do jogo: Terrenos, Météo, Quedas,
            Vácuo, Gruppetto, Bots OSK e Grand Tour.
          </p>

          {/* Busca + Filtros por Categoria */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="h-4 w-4 fr-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar regra (ex.: headwind, wet, subida, descida, gruppetto, fog, itt)..."
                className="w-full rounded-xl fr-inset pl-9 pr-3 py-2 text-sm outline-none focus:border-[#9b1b1b]"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`fr-font-display rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wide transition ${
                    selectedCategory === cat ? 'fr-btn-primary' : 'fr-btn-secondary'
                  }`}
                >
                  {cat === 'ALL' ? 'Tudo' : cat}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {filteredSections.length === 0 ? (
        <div className="fr-panel rounded-2xl p-6 text-center text-sm fr-text-muted">
          Nenhuma regra encontrada para &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSections.map((section) => (
            <section key={section.id} className="fr-panel rounded-2xl overflow-hidden">
              <div className="fr-ribbon px-4 py-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {iconForSection(section.id)}
                  <h3 className="text-sm font-bold">{section.title}</h3>
                </div>
                {section.badge && (
                  <span className="rounded-full bg-black/25 px-2.5 py-0.5 text-[10px] font-bold text-[#fde68a]">
                    {section.badge}
                  </span>
                )}
              </div>

              <div className="p-3.5 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {section.items.map((item) => (
                  <div key={item.term} className="fr-panel-alt rounded-xl p-3 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        {renderRuleItemIcon(item.term)}
                        <span className="text-xs font-extrabold fr-text-ink">{item.term}</span>
                      </div>
                      {item.badge && (
                        <span className="rounded-md fr-inset px-1.5 py-0.5 text-[10px] font-bold text-amber-400">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs fr-text-secondary leading-relaxed">{item.description}</p>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
