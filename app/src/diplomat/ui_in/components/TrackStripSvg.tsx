import {
  isLightRiderColor,
  METEO_TOKEN_LABELS,
  STAGE_CLASS_LABELS,
} from '../../../adapters/race_adapter';
import type { StageRaceState } from '../../../models/race';
import type { TerrainType } from '../../../models/track';
import {
  FlammeRougePennant,
  MeteoTokenIcon,
  TerrainBadgeIcon,
} from './CyclingIcons';

interface TrackStripSvgProps {
  readonly race: StageRaceState;
}

const TERRAIN_STROKE: Readonly<Record<TerrainType, string>> = {
  START: '#ca8a04',
  FLAT: '#52525b',
  ASCENT: '#b91c1c',
  DESCENT: '#1d4ed8',
  SUPPLY: '#0284c7',
  COBBLESTONES: '#855834',
  FINISH: '#eab308',
};

function getTileSurfaceStyle(terrain: TerrainType): {
  readonly bg: string;
  readonly border: string;
  readonly badge?: string;
} {
  switch (terrain) {
    case 'START':
      return { bg: '#d9a41a', border: '#713f12', badge: 'START' };
    case 'FINISH':
      return { bg: '#eab308', border: '#713f12', badge: 'META' };
    case 'ASCENT':
      return { bg: '#991b1b', border: '#450a0a', badge: '▲5' };
    case 'DESCENT':
      return { bg: '#1e40af', border: '#172554', badge: '▼5' };
    case 'SUPPLY':
      return { bg: '#0369a1', border: '#082f49', badge: '4+' };
    case 'COBBLESTONES':
      return { bg: '#7c5332', border: '#3b2413', badge: 'PAVÉ' };
    default:
      return { bg: '#575c63', border: '#27272a' };
  }
}

export function TrackStripSvg({ race }: TrackStripSvgProps) {
  const { track, riders, tileWeatherTokens } = race;
  const totalSquares = track.squares.length;
  const maxElev = Math.max(4, ...track.squares.map((s) => s.elevation));

  const svgWidth = 800;
  const svgHeight = 132;
  const padX = 18;
  const baseLineY = 98;
  const topY = 28;
  const usableW = svgWidth - padX * 2;
  const xFor = (idx: number) =>
    totalSquares <= 1 ? padX : padX + (idx / (totalSquares - 1)) * usableW;
  const yFor = (elev: number) => baseLineY - (elev / maxElev) * (baseLineY - topY);

  // Polígono preenchido no estilo clássico de perfil de etapa do Tour (verde campestre)
  const areaPoints = [
    `${xFor(0)},${baseLineY}`,
    ...track.squares.map((sq) => `${xFor(sq.index).toFixed(1)},${yFor(sq.elevation).toFixed(1)}`),
    `${xFor(totalSquares - 1)},${baseLineY}`,
  ].join(' ');

  // Janela focada nos ciclistas ativos para a faixa detalhada casa-a-casa
  const activeIndices = riders.map((r) => r.squareIndex);
  const minActive = Math.max(0, Math.min(...activeIndices) - 2);
  const maxActive = Math.min(totalSquares - 1, Math.max(...activeIndices) + 10);
  const visibleSquares = track.squares.slice(minActive, Math.max(minActive + 16, maxActive + 1));

  // Tokens Météo distribuídos nas retas
  const activeWeatherEntries = Object.entries(tileWeatherTokens).map(([tileIdx, token]) => {
    const firstSq = track.squares.find((s) => s.tileIndex === Number(tileIdx));
    return {
      tileIndex: Number(tileIdx),
      tileCode: firstSq?.tileCode ?? '?',
      squareIndex: firstSq?.index ?? 0,
      token,
    };
  });

  // Posição simbólica da Flamme Rouge (últimas 6 casas antes da meta)
  const flammeRougeSq = Math.max(track.startLineIndex + 1, track.finishLineIndex - 6);

  return (
    <section className="fr-panel rounded-2xl overflow-hidden">
      {/* Faixa Carmesim de Cabeçalho da Etapa */}
      <div className="fr-ribbon px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FlammeRougePennant className="h-4 w-4 text-[#fef08a] shrink-0" />
          <h2 className="text-sm font-bold tracking-wide truncate">{track.name}</h2>
        </div>
        <span className="text-[11px] font-semibold text-[#fde68a]">
          {STAGE_CLASS_LABELS[track.classification]} · {track.stats.totalRaceSquares} casas
        </span>
      </div>

      <div className="p-3.5 space-y-3">
        {/* Resumo de Terrenos + Tokens Météo com ícones oficiais */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="inline-flex items-center gap-1 rounded-md fr-inset px-2 py-0.5">
              <TerrainBadgeIcon terrain="ASCENT" className="h-4 w-4" />
              <span>{track.stats.ascent} subidas</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-md fr-inset px-2 py-0.5">
              <TerrainBadgeIcon terrain="DESCENT" className="h-4 w-4" />
              <span>{track.stats.descent} descidas</span>
            </span>
            {track.stats.supply > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md fr-inset px-2 py-0.5">
                <TerrainBadgeIcon terrain="SUPPLY" className="h-4 w-4" />
                <span>{track.stats.supply} supply</span>
              </span>
            )}
            {track.stats.cobblestones > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md fr-inset px-2 py-0.5">
                <TerrainBadgeIcon terrain="COBBLESTONES" className="h-4 w-4" />
                <span>{track.stats.cobblestones} pavé</span>
              </span>
            )}
          </div>

          {activeWeatherEntries.length > 0 && (
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {activeWeatherEntries.map((entry) => (
                <span
                  key={entry.tileIndex}
                  title={METEO_TOKEN_LABELS[entry.token]}
                  className="inline-flex items-center gap-1 rounded-md fr-inset px-2 py-0.5 font-bold"
                >
                  <MeteoTokenIcon token={entry.token} className="h-4 w-4 shrink-0" />
                  <span>
                    Tile {entry.tileCode}: {entry.token}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Perfil Altimétrico SVG estilo Roadbook do Tour */}
        <div className="rounded-xl border-2 border-[#2b211a]/40 bg-[#e9e1cf] dark:bg-[#161311] overflow-hidden">
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto block">
            <defs>
              <linearGradient id="frProfileSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#efe7d4" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#faf6eb" stopOpacity="0.85" />
              </linearGradient>
              <linearGradient id="frProfileHill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#84a946" />
                <stop offset="100%" stopColor="#58772b" />
              </linearGradient>
            </defs>

            {/* Fundo pergaminho suave do gráfico */}
            <rect x="0" y="0" width={svgWidth} height={baseLineY + 2} fill="url(#frProfileSky)" />
            <rect x="0" y={baseLineY + 2} width={svgWidth} height={svgHeight - baseLineY - 2} fill="#261d17" />

            {/* Linhas de grade verticais leves */}
            {[0.25, 0.5, 0.75].map((pct) => (
              <line
                key={pct}
                x1={padX + usableW * pct}
                y1={14}
                x2={padX + usableW * pct}
                y2={baseLineY}
                stroke="#8f7e63"
                strokeWidth="0.7"
                strokeDasharray="2 3"
                opacity="0.45"
              />
            ))}

            {/* Montanha/Colina verde clássica dos PDFs OSK */}
            <polygon points={areaPoints} fill="url(#frProfileHill)" opacity="0.92" />

            {/* Traçado da estrada colorido por terreno */}
            {track.squares.map((sq, idx) => {
              if (idx === 0) return null;
              const prev = track.squares[idx - 1]!;
              return (
                <line
                  key={sq.index}
                  x1={xFor(prev.index)}
                  y1={yFor(prev.elevation)}
                  x2={xFor(sq.index)}
                  y2={yFor(sq.elevation)}
                  stroke={TERRAIN_STROKE[sq.terrain]}
                  strokeWidth={sq.terrain === 'ASCENT' || sq.terrain === 'DESCENT' ? 4.5 : 3.2}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Bandeira Flamme Rouge (1 km final) */}
            {flammeRougeSq > track.startLineIndex && flammeRougeSq < track.finishLineIndex && (
              <g>
                <line
                  x1={xFor(flammeRougeSq)}
                  y1={18}
                  x2={xFor(flammeRougeSq)}
                  y2={baseLineY}
                  stroke="#b91c1c"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                  opacity="0.55"
                />
                <polygon
                  points={`${xFor(flammeRougeSq) - 4},10 ${xFor(flammeRougeSq) + 4},10 ${xFor(flammeRougeSq)},19`}
                  fill="#b91c1c"
                />
              </g>
            )}

            {/* Largada e Meta */}
            <line
              x1={xFor(track.startLineIndex)}
              y1={14}
              x2={xFor(track.startLineIndex)}
              y2={baseLineY + 2}
              stroke="#ca8a04"
              strokeDasharray="3 2"
              strokeWidth="1.8"
            />
            <line
              x1={xFor(track.finishLineIndex)}
              y1={12}
              x2={xFor(track.finishLineIndex)}
              y2={baseLineY + 2}
              stroke="#9b1b1b"
              strokeWidth="2.4"
            />
            <text
              x={xFor(track.finishLineIndex) - 5}
              y={13}
              textAnchor="end"
              fill="#9b1b1b"
              fontSize="9.5"
              fontFamily="Oswald, sans-serif"
              fontWeight="700"
            >
              META
            </text>

            {/* Checkpoints (Sprint / KOM / Refresh) */}
            {track.checkpoints.map((cp) => {
              const cx = xFor(Math.min(totalSquares - 1, cp.squareIndex));
              const fill =
                cp.kind === 'SPRINT' ? '#15803d' : cp.kind === 'KOM' ? '#b91c1c' : '#0284c7';
              return (
                <g key={cp.id}>
                  <line
                    x1={cx}
                    y1={20}
                    x2={cx}
                    y2={baseLineY}
                    stroke={fill}
                    strokeWidth="1"
                    strokeDasharray="2 2"
                    opacity="0.7"
                  />
                  <circle cx={cx} cy={17} r="6" fill={fill} stroke="#fffaf0" strokeWidth="1.2" />
                  <text
                    x={cx}
                    y={20}
                    textAnchor="middle"
                    fill="#fffaf0"
                    fontSize="7.5"
                    fontWeight="800"
                  >
                    {cp.kind === 'SPRINT' ? 'S' : cp.kind === 'KOM' ? 'M' : 'R'}
                  </text>
                </g>
              );
            })}

            {/* Marcadores de posição dos ciclistas no perfil */}
            {riders.map((rider) => {
              const sq = track.squares[rider.squareIndex];
              if (!sq) return null;
              const cx = xFor(sq.index);
              const cy = yFor(sq.elevation) - (rider.lane * 5.5 + 6);
              return (
                <g key={rider.id}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={rider.isHuman ? 5.2 : rider.isGruppetto ? 4.4 : 4}
                    fill={rider.colorHex}
                    stroke={rider.isHuman ? '#fde047' : '#1e1712'}
                    strokeWidth={rider.isHuman ? 2 : 1.2}
                  />
                </g>
              );
            })}

            {/* Rodapé escuro da régua */}
            <text
              x={padX}
              y={119}
              fill="#f3e6cb"
              fontSize="10"
              fontFamily="Oswald, sans-serif"
              fontWeight="600"
            >
              LARGADA
            </text>
            <text
              x={svgWidth / 2}
              y={119}
              textAnchor="middle"
              fill="#fde68a"
              fontSize="10.5"
              fontFamily="Oswald, sans-serif"
              fontWeight="700"
            >
              TURNO {race.turn} · {riders.filter((r) => r.finished).length}/
              {riders.filter((r) => !r.isGruppetto).length} NA META
            </text>
            <text
              x={svgWidth - padX}
              y={119}
              textAnchor="end"
              fill="#f3e6cb"
              fontSize="10"
              fontFamily="Oswald, sans-serif"
              fontWeight="600"
            >
              CASA #{track.stats.totalRaceSquares}
            </text>
          </svg>
        </div>

        {/* Faixa tática estilizada como Tiles Físicos de Estrada Flamme Rouge */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] fr-text-muted font-semibold">
            <span>Tiles físicos ao redor do pelotão (faixa superior = direita · linha dupla)</span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2.5 w-4 rounded-full bg-red-700 border border-black/40" />
                Rouleur/outros
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2.5 w-3 rounded-[2px] bg-red-700 border border-black/40" />
                Sprinteur
              </span>
            </span>
          </div>

          {/* Borda de acostamento verde clássico dos tiles do jogo */}
          <div className="rounded-xl bg-[#4f7c30] p-1.5 border-2 border-[#2d4a1b] overflow-x-auto">
            <div className="flex gap-0.5 min-w-max">
              {visibleSquares.map((sq) => {
                const ridersHere = riders
                  .filter((r) => r.squareIndex === sq.index)
                  .sort((a, b) => a.lane - b.lane);
                const raceNumber = sq.index - track.startLineIndex + 1;
                const token = tileWeatherTokens[sq.tileIndex];
                const cp = track.checkpoints.find((c) => c.squareIndex === sq.index);
                const surf = getTileSurfaceStyle(sq.terrain);
                const isFlammeRouge = sq.index === flammeRougeSq;

                return (
                  <div
                    key={sq.index}
                    style={{ backgroundColor: surf.bg, borderColor: surf.border }}
                    className={`relative min-w-[58px] shrink-0 rounded-md border-2 p-1.5 flex flex-col justify-between gap-1 text-white shadow-inner ${
                      sq.isFinishLine ? 'ring-2 ring-yellow-300' : ''
                    }`}
                  >
                    {/* Linha dupla na margem direita (faixa 1 preferencial, igual aos tiles reais!) */}
                    <div className="pointer-events-none absolute inset-x-0.5 top-0.5 h-[3px] border-t border-b border-white/60" />

                    <div className="flex items-center justify-between text-[10px] font-mono pt-1">
                      <span className="font-black text-white drop-shadow">
                        {sq.terrain === 'START'
                          ? `G${sq.index + 1}`
                          : sq.isFinishLine
                            ? 'META'
                            : `#${raceNumber}`}
                      </span>
                      <span className="rounded bg-black/35 px-1 text-[9px] font-bold text-amber-200">
                        {sq.tileCode}
                      </span>
                    </div>

                    {/* Indicadores de terreno / checkpoints / Météo / Flamme Rouge */}
                    <div className="flex items-center justify-between gap-0.5 min-h-[16px]">
                      {cp ? (
                        <span
                          className={`text-[8px] font-black px-1 py-0.5 rounded uppercase ${
                            cp.kind === 'SPRINT'
                              ? 'bg-emerald-500 text-zinc-950'
                              : cp.kind === 'KOM'
                                ? 'bg-white text-red-700'
                                : 'bg-sky-300 text-zinc-950'
                          }`}
                        >
                          {cp.kind}
                        </span>
                      ) : surf.badge ? (
                        <span className="text-[8px] font-black uppercase tracking-tight bg-black/30 px-1 rounded text-amber-100">
                          {surf.badge}
                        </span>
                      ) : (
                        <span className="text-[8px] text-white/65">{sq.lanes}f</span>
                      )}

                      {token ? (
                        <MeteoTokenIcon
                          token={token}
                          className="h-4 w-4 shrink-0"
                          aria-label={token}
                        />
                      ) : isFlammeRouge ? (
                        <FlammeRougePennant className="h-3.5 w-3.5 text-yellow-200" />
                      ) : null}
                    </div>

                    {/* Fichas dos ciclistas nas faixas: cápsula para Rouleur/outros vs quadrado para Sprinteur */}
                    <div className="min-h-[46px] flex flex-col gap-1 justify-center">
                      {ridersHere.length === 0 ? (
                        <div className="border-t border-dashed border-white/25 my-auto" />
                      ) : (
                        ridersHere.map((r) => {
                          const lightText = !isLightRiderColor(r.colorHex);
                          const isSprinteurShape = r.profile === 'SPRINTEUR';
                          return (
                            <span
                              key={r.id}
                              title={`${r.name} (Faixa ${r.lane + 1}${r.crashed ? ' · CAÍDO' : ''})`}
                              style={{ backgroundColor: r.colorHex }}
                              className={`fr-font-display px-1.5 py-0.5 text-[10px] font-bold text-center leading-none shadow border border-black/55 ${
                                isSprinteurShape ? 'rounded-[3px]' : 'rounded-full'
                              } ${lightText ? 'text-white' : 'text-zinc-950'} ${
                                r.isHuman ? 'ring-1.5 ring-yellow-300' : ''
                              } ${r.crashed ? 'opacity-65 line-through' : ''}`}
                            >
                              {r.shortCode}
                            </span>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
