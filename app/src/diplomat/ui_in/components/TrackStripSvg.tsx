import {
  isLightRiderColor,
  METEO_TOKEN_LABELS,
  STAGE_CLASS_LABELS,
} from '../../../adapters/race_adapter';
import type { StageRaceState } from '../../../models/race';
import type { TerrainType } from '../../../models/track';

interface TrackStripSvgProps {
  readonly race: StageRaceState;
}

const TERRAIN_FILL: Readonly<Record<TerrainType, string>> = {
  START: '#ca8a04',
  FLAT: '#52525b',
  ASCENT: '#dc2626',
  DESCENT: '#2563eb',
  SUPPLY: '#06b6d4',
  COBBLESTONES: '#a16207',
  FINISH: '#eab308',
};

const TERRAIN_BG_CLASS: Readonly<Record<TerrainType, string>> = {
  START: 'bg-yellow-900/50 border-yellow-600/50',
  FLAT: 'bg-zinc-800/70 border-zinc-700/60',
  ASCENT: 'bg-red-950/80 border-red-600/70',
  DESCENT: 'bg-blue-950/80 border-blue-600/70',
  SUPPLY: 'bg-cyan-950/80 border-cyan-500/70',
  COBBLESTONES: 'bg-amber-950/80 border-amber-700/70',
  FINISH: 'bg-yellow-600/30 border-yellow-400/80',
};

export function TrackStripSvg({ race }: TrackStripSvgProps) {
  const { track, riders, tileWeatherTokens } = race;
  const totalSquares = track.squares.length;
  const maxElev = Math.max(4, ...track.squares.map((s) => s.elevation));

  const svgWidth = 800;
  const svgHeight = 124;
  const padX = 16;
  const baseLineY = 92;
  const topY = 26;
  const usableW = svgWidth - padX * 2;
  const xFor = (idx: number) =>
    totalSquares <= 1 ? padX : padX + (idx / (totalSquares - 1)) * usableW;
  const yFor = (elev: number) => baseLineY - (elev / maxElev) * (baseLineY - topY);

  // Polígono preenchido do perfil altimétrico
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

  // Agrupar tokens Météo para legenda
  const activeWeatherEntries = Object.entries(tileWeatherTokens).map(([tileIdx, token]) => {
    const firstSq = track.squares.find((s) => s.tileIndex === Number(tileIdx));
    return {
      tileIndex: Number(tileIdx),
      tileCode: firstSq?.tileCode ?? '?',
      squareIndex: firstSq?.index ?? 0,
      token,
    };
  });

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/85 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-zinc-100">{track.name}</h2>
          <p className="text-xs text-zinc-400">
            {STAGE_CLASS_LABELS[track.classification]} · {track.stats.totalRaceSquares} casas ·{' '}
            <span className="text-red-400">{track.stats.ascent} subidas</span> ·{' '}
            <span className="text-blue-400">{track.stats.descent} descidas</span>
            {track.stats.supply > 0 && (
              <>
                {' '}
                · <span className="text-cyan-400">{track.stats.supply} supply</span>
              </>
            )}
            {track.stats.cobblestones > 0 && (
              <>
                {' '}
                · <span className="text-amber-400">{track.stats.cobblestones} pavé</span>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {activeWeatherEntries.map((entry) => (
            <span
              key={entry.tileIndex}
              title={METEO_TOKEN_LABELS[entry.token]}
              className="rounded-md border border-sky-700/50 bg-sky-950/60 px-2 py-0.5 text-sky-200 font-medium"
            >
              Tile {entry.tileCode}: {entry.token}
            </span>
          ))}
        </div>
      </div>

      {/* Perfil Altimétrico SVG completo da etapa */}
      <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/90 p-2 overflow-hidden">
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto block">
          {/* Preenchimento base */}
          <polygon points={areaPoints} fill="#27272a" opacity="0.7" />

          {/* Segmentos coloridos por terreno */}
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
                stroke={TERRAIN_FILL[sq.terrain]}
                strokeWidth={sq.terrain === 'ASCENT' || sq.terrain === 'DESCENT' ? 4 : 3}
                strokeLinecap="round"
              />
            );
          })}

          {/* Linha de largada e chegada */}
          <line
            x1={xFor(track.startLineIndex)}
            y1={14}
            x2={xFor(track.startLineIndex)}
            y2={baseLineY + 6}
            stroke="#facc15"
            strokeDasharray="3 3"
            strokeWidth="1.5"
          />
          <line
            x1={xFor(track.finishLineIndex)}
            y1={14}
            x2={xFor(track.finishLineIndex)}
            y2={baseLineY + 6}
            stroke="#ef4444"
            strokeWidth="2"
          />
          <text
            x={xFor(track.finishLineIndex) - 4}
            y={12}
            textAnchor="end"
            fill="#f87171"
            fontSize="9"
            fontWeight="700"
          >
            META
          </text>

          {/* Checkpoints (Sprint / KOM / Refresh) */}
          {track.checkpoints.map((cp) => {
            const cx = xFor(Math.min(totalSquares - 1, cp.squareIndex));
            const color =
              cp.kind === 'SPRINT' ? '#22c55e' : cp.kind === 'KOM' ? '#ef4444' : '#38bdf8';
            return (
              <g key={cp.id}>
                <line
                  x1={cx}
                  y1={18}
                  x2={cx}
                  y2={baseLineY}
                  stroke={color}
                  strokeWidth="1"
                  strokeDasharray="2 2"
                  opacity="0.7"
                />
                <circle cx={cx} cy={16} r="5" fill={color} />
                <text
                  x={cx}
                  y={19}
                  textAnchor="middle"
                  fill="#09090b"
                  fontSize="7"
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
            const cy = yFor(sq.elevation) - (rider.lane * 5 + 5);
            return (
              <g key={rider.id}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={rider.isHuman ? 5 : rider.isGruppetto ? 4.5 : 3.8}
                  fill={rider.colorHex}
                  stroke={rider.isHuman ? '#fef08a' : '#09090b'}
                  strokeWidth={rider.isHuman ? 1.8 : 1}
                />
              </g>
            );
          })}

          {/* Régua de casas */}
          <text x={padX} y={114} fill="#a1a1aa" fontSize="9">
            Largada
          </text>
          <text x={svgWidth / 2} y={114} textAnchor="middle" fill="#71717a" fontSize="9">
            Turno {race.turn} · {riders.filter((r) => r.finished).length}/
            {riders.filter((r) => !r.isGruppetto).length} na meta
          </text>
          <text x={svgWidth - padX} y={114} textAnchor="end" fill="#a1a1aa" fontSize="9">
            Casa #{track.stats.totalRaceSquares}
          </text>
        </svg>
      </div>

      {/* Faixa detalhada casa-a-casa ao redor do pelotão */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] text-zinc-400">
          <span>Espelho tático da pista (casas ao redor do pelotão)</span>
          <span>Faixa superior = direita (preferencial)</span>
        </div>
        <div className="flex gap-1 overflow-x-auto pb-1.5">
          {visibleSquares.map((sq) => {
            const ridersHere = riders
              .filter((r) => r.squareIndex === sq.index)
              .sort((a, b) => a.lane - b.lane);
            const raceNumber = sq.index - track.startLineIndex + 1;
            const token = tileWeatherTokens[sq.tileIndex];
            const cp = track.checkpoints.find((c) => c.squareIndex === sq.index);

            return (
              <div
                key={sq.index}
                className={`min-w-[54px] shrink-0 rounded-lg border p-1.5 flex flex-col justify-between gap-1 ${TERRAIN_BG_CLASS[sq.terrain]}`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="font-bold text-zinc-200">
                    {sq.terrain === 'START'
                      ? `G${sq.index + 1}`
                      : sq.isFinishLine
                        ? 'META'
                        : `#${raceNumber}`}
                  </span>
                  <span className="text-zinc-400">{sq.tileCode}</span>
                </div>

                {cp && (
                  <span
                    className={`text-[9px] font-bold px-1 rounded text-center ${
                      cp.kind === 'SPRINT'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : cp.kind === 'KOM'
                          ? 'bg-red-500/25 text-red-200'
                          : 'bg-sky-500/25 text-sky-200'
                    }`}
                  >
                    {cp.kind}
                  </span>
                )}

                {token && (
                  <span className="text-[9px] text-sky-300 font-semibold truncate">{token}</span>
                )}

                <div className="min-h-[44px] flex flex-col gap-0.5 justify-center">
                  {ridersHere.length === 0 ? (
                    <span className="text-[10px] text-zinc-600 text-center">
                      {sq.lanes}f
                    </span>
                  ) : (
                    ridersHere.map((r) => {
                      const lightText = !isLightRiderColor(r.colorHex);
                      return (
                        <span
                          key={r.id}
                          title={`${r.name} (Faixa ${r.lane + 1}${r.crashed ? ' · CAÍDO' : ''})`}
                          style={{ backgroundColor: r.colorHex }}
                          className={`rounded px-1 py-0.5 text-[10px] font-bold text-center leading-none shadow-sm border border-zinc-500/40 ${
                            lightText ? 'text-white' : 'text-zinc-950'
                          } ${r.isHuman ? 'ring-1 ring-yellow-300' : ''} ${
                            r.crashed ? 'opacity-60 line-through' : ''
                          }`}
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
    </section>
  );
}
