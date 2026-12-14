import { Layers, Minus, Plus } from 'lucide-react';
import {
  isLightRiderColor,
  PROFILE_LABELS,
  RIDER_COLOR_PRESETS,
  SPECIALIST_LABELS,
} from '../../../adapters/race_adapter';
import type { StageController } from '../../../controllers/stage_controller';
import type { StageRaceState } from '../../../models/race';
import { JerseyIcon, RiderSilhouetteIcon } from './CyclingIcons';

interface BotsAndStandingsTabProps {
  readonly controller: StageController;
  readonly race: StageRaceState;
  readonly onRaceUpdated: (next: StageRaceState) => void;
}

export function BotsAndStandingsTab({
  controller,
  race,
  onRaceUpdated,
}: BotsAndStandingsTabProps) {
  const orderedRiders = [...race.riders].sort((a, b) => {
    if (a.finished && b.finished) {
      return (a.finishOrder ?? 99) - (b.finishOrder ?? 99);
    }
    if (a.finished !== b.finished) {
      return a.finished ? -1 : 1;
    }
    return b.squareIndex - a.squareIndex || a.lane - b.lane;
  });

  const handleNudge = async (riderId: string, delta: number) => {
    const next = await controller.adjustRiderSquare(race, riderId, delta);
    onRaceUpdated(next);
  };

  const handleColorPick = async (riderId: string, hex: string) => {
    const next = await controller.setRiderColor(race, riderId, hex, false);
    onRaceUpdated(next);
  };

  const leaderCombative = [...race.riders]
    .filter((r) => !r.isGruppetto && r.combativeTokens > 0)
    .sort((a, b) => b.combativeTokens - a.combativeTokens)[0];

  const leaderSprint = [...race.riders]
    .filter((r) => !r.isGruppetto && r.sprintPoints > 0)
    .sort((a, b) => b.sprintPoints - a.sprintPoints)[0];

  const leaderKom = [...race.riders]
    .filter((r) => !r.isGruppetto && r.komPoints > 0)
    .sort((a, b) => b.komPoints - a.komPoints)[0];

  return (
    <div className="space-y-4">
      {/* Resumo de Camisas na Etapa */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-emerald-700/40 bg-emerald-950/25 p-3 flex items-center gap-3">
          <JerseyIcon variant="GREEN" className="h-8 w-8 shrink-0" />
          <div>
            <p className="text-[11px] uppercase font-bold text-emerald-400">Sprint (Verde)</p>
            <p className="text-sm font-bold text-zinc-100">
              {leaderSprint ? `${leaderSprint.name} (${leaderSprint.sprintPoints} pts)` : '—'}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-red-700/40 bg-red-950/25 p-3 flex items-center gap-3">
          <JerseyIcon variant="KOM" className="h-8 w-8 shrink-0" />
          <div>
            <p className="text-[11px] uppercase font-bold text-red-400">Montanha (KOM)</p>
            <p className="text-sm font-bold text-zinc-100">
              {leaderKom ? `${leaderKom.name} (${leaderKom.komPoints} pts)` : '—'}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-amber-700/40 bg-amber-950/25 p-3 flex items-center gap-3">
          <JerseyIcon variant="COMBATIVE" className="h-8 w-8 shrink-0" />
          <div>
            <p className="text-[11px] uppercase font-bold text-amber-400">Super Combativo</p>
            <p className="text-sm font-bold text-zinc-100">
              {leaderCombative
                ? `${leaderCombative.name} (${leaderCombative.combativeTokens} tk)`
                : '—'}
            </p>
          </div>
        </div>
      </section>

      {/* Tabela ao Vivo de Posições + Baralhos + Ajuste Manual */}
      <section className="fr-panel rounded-2xl overflow-hidden">
        <div className="fr-ribbon px-4 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-amber-300" />
            <h2 className="text-xs font-bold">
              Ordem na Pista, Baralhos dos Bots &amp; Sincronia Manual
            </h2>
          </div>
          <span className="text-[11px] text-[#fde68a] normal-case tracking-normal font-sans">
            Use −/+ para ajustar casa se precisar
          </span>
        </div>

        <div className="p-3.5 space-y-2">
          {orderedRiders.map((r, pos) => {
            const racePos = r.squareIndex - race.track.startLineIndex + 1;
            const remaining = r.deck?.drawPile.length ?? 0;
            const played = r.deck?.playedCards.length ?? 0;
            const lightText = !isLightRiderColor(r.colorHex);

            return (
              <div
                key={r.id}
                className="fr-panel-alt rounded-xl p-3 space-y-2 border-l-4"
                style={{ borderLeftColor: r.colorHex }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-6 text-center text-xs font-mono fr-text-muted font-bold">
                      {pos + 1}º
                    </span>
                    <RiderSilhouetteIcon
                      riderClass={r.profile}
                      accentHex={r.colorHex}
                      className="h-6 w-7 shrink-0"
                    />
                    <span
                      style={{ backgroundColor: r.colorHex }}
                      className={`fr-font-display px-2 py-0.5 text-xs font-bold border border-black/40 shrink-0 ${
                        r.profile === 'SPRINTEUR' ? 'rounded-[3px]' : 'rounded-full'
                      } ${lightText ? 'text-white' : 'text-zinc-950'}`}
                    >
                      {r.shortCode}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-zinc-100 truncate">
                        {r.name}
                        {r.inBreakaway && (
                          <span className="ml-1.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                            Fuga
                          </span>
                        )}
                        {r.finished && (
                          <span className="ml-1.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                            Meta {r.finishOrder}º (T{r.finishTurn})
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {PROFILE_LABELS[r.profile]}
                        {r.specialist ? ` · Esp: ${SPECIALIST_LABELS[r.specialist]}` : ''}
                        {r.isHuman
                          ? ` · Cartas físicas · Exh: ${r.exhaustionTaken}`
                          : r.isGruppetto
                            ? ' · Velocidade fixa (5 plano / 3 subida / 6 descida)'
                            : r.deck
                              ? ` · Deck: ${remaining} rest. / ${played} jog.`
                              : ' · Compartilha deck Peloton'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="text-right text-[11px] font-mono text-zinc-300">
                      <div>
                        Casa #{racePos} (F{r.lane + 1})
                      </div>
                      <div className="text-zinc-500">
                        S:{r.sprintPoints} · M:{r.komPoints} · C:{r.combativeTokens}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Recuar ${r.name}`}
                        onClick={() => void handleNudge(r.id, -1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-300"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Avançar ${r.name}`}
                        onClick={() => void handleNudge(r.id, 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-300"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Paleta rápida para trocar cor da miniatura a qualquer momento */}
                <div className="flex flex-wrap items-center gap-1.5 pl-8 pt-1 border-t border-zinc-800/70">
                  <span className="text-[10px] text-zinc-500 mr-1">Cor:</span>
                  {RIDER_COLOR_PRESETS.map((preset) => {
                    const active = r.colorHex.toLowerCase() === preset.hex.toLowerCase();
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={preset.name}
                        aria-label={`Cor ${preset.name} para ${r.name}`}
                        onClick={() => void handleColorPick(r.id, preset.hex)}
                        style={{ backgroundColor: preset.hex }}
                        className={`h-4 w-4 rounded-full border transition ${
                          active
                            ? 'ring-2 ring-amber-400 border-white scale-110'
                            : 'border-zinc-500/60 opacity-75 hover:opacity-100'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
