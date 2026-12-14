import { useState } from 'react';
import { ArrowRight, Check, Coffee, Palette, Timer } from 'lucide-react';
import {
  isLightRiderColor,
  PROFILE_LABELS,
  RIDER_COLOR_PRESETS,
} from '../../../adapters/race_adapter';
import type { StageController } from '../../../controllers/stage_controller';
import type { StageRaceState } from '../../../models/race';
import type { TourChampionship } from '../../../models/tour';
import { ExhaustionIcon, RiderSilhouetteIcon } from './CyclingIcons';

interface StartGridEditorProps {
  readonly controller: StageController;
  readonly race: StageRaceState;
  readonly championship?: TourChampionship | null;
  readonly onRaceUpdated: (next: StageRaceState) => void;
}

export function StartGridEditor({
  controller,
  race,
  championship = null,
  onRaceUpdated,
}: StartGridEditorProps) {
  const [selectedRiderId, setSelectedRiderId] = useState<string | null>(null);
  const [applyToTeam, setApplyToTeam] = useState<boolean>(false);

  const startSquares = race.track.squares
    .filter((sq) => sq.index < race.track.startLineIndex)
    .sort((a, b) => b.index - a.index); // Frente (G4) primeiro

  const maxLanes = startSquares[0]?.lanes ?? 2;

  // Ordem exata de movimentação na largada (frente -> trás, faixa direita 0 -> esquerda)
  const moveOrder = [...race.riders].sort(
    (a, b) => b.squareIndex - a.squareIndex || a.lane - b.lane,
  );

  const selectedRider = race.riders.find((r) => r.id === selectedRiderId) ?? null;

  const handleCellClick = async (squareIndex: number, lane: number) => {
    const occupant = race.riders.find((r) => r.squareIndex === squareIndex && r.lane === lane);

    if (!selectedRiderId) {
      if (occupant) {
        setSelectedRiderId(occupant.id);
      }
      return;
    }

    if (occupant && occupant.id === selectedRiderId) {
      setSelectedRiderId(null);
      return;
    }

    const next = await controller.placeOnStartGrid(race, selectedRiderId, squareIndex, lane);
    setSelectedRiderId(null);
    onRaceUpdated(next);
  };

  const handleColorPick = async (riderId: string, hex: string) => {
    const next = await controller.setRiderColor(race, riderId, hex, applyToTeam);
    onRaceUpdated(next);
  };

  const handleConfirm = async () => {
    const next = await controller.confirmGrid(race);
    onRaceUpdated(next);
  };

  const hasBreakaway =
    race.mode === 'OSK_SOLO' && !race.isTimeTrial && race.track.setupTokens.includes('2');

  const humanStandings = championship
    ? championship.standings.filter((s) => s.isHuman)
    : [];
  const botsWithCarriedExh = championship
    ? race.riders
        .filter((r) => !r.isHuman && !r.isGruppetto && r.deck !== null)
        .map((r) => ({
          rider: r,
          exhCount: r.deck!.drawPile.filter((c) => c.isExhaustion).length,
        }))
        .filter((entry) => entry.exhCount > 0)
    : [];

  const prevStageWasRestDay = (() => {
    if (!championship || championship.completedStages.length === 0) return false;
    const cat = controller.getTourCatalogs().find((c) => c.id === championship.tourCatalogId);
    const prevStage = cat?.stages[championship.currentStageIndex - 1];
    return Boolean(prevStage?.restDayAfter);
  })();

  const showDeckChecklist =
    race.isTimeTrial ||
    prevStageWasRestDay ||
    humanStandings.some((s) => s.carriedExhaustion > 0) ||
    botsWithCarriedExh.length > 0;

  return (
    <div className="space-y-4">
      {/* Checklist de Preparação dos Baralhos Físicos & Bots entre Etapas */}
      {showDeckChecklist && (
        <section className="fr-panel rounded-2xl overflow-hidden border-2 border-[#9b1b1b]">
          <div className="fr-ribbon px-4 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ExhaustionIcon className="h-4 w-4 shrink-0" />
              <h2 className="text-xs sm:text-sm font-bold">
                Preparação dos Baralhos para esta Etapa
              </h2>
            </div>
            {race.isTimeTrial && (
              <span className="inline-flex items-center gap-1 rounded bg-amber-300 text-[#261812] px-2 py-0.5 text-[10px] font-black uppercase">
                <Timer className="h-3 w-3" />
                Contrarrelógio (ITT)
              </span>
            )}
          </div>

          <div className="p-3.5 space-y-2.5 text-xs">
            {prevStageWasRestDay && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-700/50 bg-emerald-950/25 px-3 py-2 font-semibold text-emerald-300">
                <Coffee className="h-4 w-4 shrink-0" />
                <span>
                  Dia de Descanso (Rest Day) aplicado após a etapa anterior — toda a fadiga
                  (Exhaustion) acumulada foi zerada! Comece com baralhos limpos.
                </span>
              </div>
            )}

            {race.isTimeTrial && (
              <div className="rounded-xl border border-amber-600/50 bg-amber-950/25 px-3 py-2 fr-text-ink">
                <strong className="text-amber-400">Regra de Contrarrelógio (ITT):</strong> nos seus
                baralhos físicos, remova <strong>1 carta de cada valor</strong> (1/3 do baralho; os
                bots já foram ajustados automaticamente). Se houver Exhaustion acumulada, mantenha
                apenas <strong>1/3 (arredondado p/ cima)</strong>.
              </div>
            )}

            {humanStandings.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider fr-text-muted">
                  Seus baralhos físicos na mesa (embaralhe todas as cartas de Energia + Exhaustion
                  abaixo):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {humanStandings.map((st) => {
                    const effectiveExh =
                      st.carriedExhaustion > 0
                        ? race.isTimeTrial
                          ? Math.ceil(st.carriedExhaustion / 3)
                          : st.carriedExhaustion
                        : 0;
                    return (
                      <div
                        key={st.riderId}
                        className="fr-panel-alt rounded-xl px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <RiderSilhouetteIcon
                            riderClass={st.profile}
                            accentHex={st.colorHex}
                            className="h-5 w-6 shrink-0"
                          />
                          <span className="font-bold fr-text-ink truncate">{st.name}</span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-extrabold shrink-0 ${
                            effectiveExh > 0
                              ? 'bg-red-700 text-white'
                              : 'fr-inset fr-text-muted'
                          }`}
                        >
                          {effectiveExh > 0 ? `+${effectiveExh} Exh` : '0 Exh (limpo)'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {botsWithCarriedExh.length > 0 && (
              <div className="rounded-xl fr-inset px-3 py-2 text-[11px] fr-text-secondary">
                <strong className="fr-text-ink">Bots (automático no app):</strong> cartas de
                Exhaustion acumuladas já foram embaralhadas automaticamente nos decks de{' '}
                {botsWithCarriedExh
                  .map((b) => `${b.rider.name} (+${b.exhCount} Exh)`)
                  .join(', ')}
                .
              </div>
            )}
          </div>
        </section>
      )}
      <section className="fr-panel rounded-2xl overflow-hidden">
        <div className="fr-ribbon px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold">Grid de Largada &amp; Cores das Miniaturas</h2>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            className="fr-font-display fr-btn-gold inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1 text-xs font-bold uppercase tracking-wide transition"
          >
            <Check className="h-3.5 w-3.5" />
            {hasBreakaway ? 'Confirmar Grid → Breakaway' : 'Confirmar Grid → Largar'}
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          <p className="text-xs fr-text-secondary">
            Toque em um ciclista e depois na casa/faixa desejada para trocar de posição. Quem larga
            mais à frente e na <strong>Faixa 1 (Direita · Linha Dupla)</strong> move primeiro!
          </p>

          {/* Grid Visual do Tile de Largada estilo asfalto amarelo/xadrez */}
          <div className="rounded-xl border-2 border-[#713f12]/60 bg-amber-950/25 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold text-amber-400 border-b border-amber-600/35 pb-1.5">
              <span className="fr-font-display text-xs tracking-wider uppercase">
                🏁 Linha de Largada (Frente)
              </span>
              <span className="text-[11px]">
                {selectedRider
                  ? `Selecionado: ${selectedRider.name} — toque em outro espaço para mover/trocar`
                  : 'Toque em qualquer ciclista para reposicionar'}
              </span>
            </div>

            <div
              className="grid gap-1.5 text-[10px] text-center font-bold fr-text-muted"
              style={{ gridTemplateColumns: `64px repeat(${maxLanes}, minmax(0, 1fr))` }}
            >
              <div>Linha</div>
              {Array.from({ length: maxLanes }, (_, lane) => (
                <div key={lane}>
                  Faixa {lane + 1}{' '}
                  {lane === 0 ? '(Direita · 1º)' : lane === maxLanes - 1 ? '(Esquerda)' : '(Meio)'}
                </div>
              ))}
            </div>

            {startSquares.map((sq) => (
              <div
                key={sq.index}
                className="grid gap-1.5 items-stretch"
                style={{ gridTemplateColumns: `64px repeat(${maxLanes}, minmax(0, 1fr))` }}
              >
                <div className="flex flex-col items-center justify-center rounded-lg fr-inset py-2 text-xs font-mono font-bold">
                  <span>G{sq.index + 1}</span>
                  <span className="text-[9px] fr-text-muted">
                    {sq.index === race.track.startLineIndex - 1
                      ? 'Frente'
                      : sq.index === 0
                        ? 'Fundo'
                        : ''}
                  </span>
                </div>

                {Array.from({ length: maxLanes }, (_, lane) => {
                  const occupant = race.riders.find(
                    (r) => r.squareIndex === sq.index && r.lane === lane,
                  );
                  const isSelected = occupant?.id === selectedRiderId;
                  const lightText = occupant ? !isLightRiderColor(occupant.colorHex) : true;

                  return (
                    <button
                      key={lane}
                      type="button"
                      onClick={() => void handleCellClick(sq.index, lane)}
                      className={`min-h-[58px] rounded-xl border-2 p-2 text-left transition flex items-center justify-between gap-1.5 ${
                        isSelected
                          ? 'border-amber-500 bg-amber-500/20 ring-2 ring-amber-400/60'
                          : selectedRiderId
                            ? 'border-dashed fr-panel-alt hover:border-amber-500'
                            : 'fr-panel hover:border-[#9b1b1b]'
                      }`}
                    >
                      {occupant ? (
                        <div className="flex items-center gap-2 min-w-0">
                          <RiderSilhouetteIcon
                            riderClass={occupant.profile}
                            accentHex={occupant.colorHex}
                            className="h-6 w-8 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <span
                                style={{ backgroundColor: occupant.colorHex }}
                                className={`fr-font-display px-1.5 py-0.5 text-[10px] font-bold shrink-0 border border-black/40 ${
                                  occupant.profile === 'SPRINTEUR' ? 'rounded-[3px]' : 'rounded-full'
                                } ${lightText ? 'text-white' : 'text-zinc-950'}`}
                              >
                                {occupant.shortCode}
                              </span>
                              <p className="text-xs font-extrabold fr-text-ink truncate">
                                {occupant.name}
                              </p>
                            </div>
                            <p className="text-[10px] fr-text-muted truncate">
                              {occupant.isGruppetto
                                ? 'Gruppetto'
                                : PROFILE_LABELS[occupant.profile]}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <span className="text-[11px] fr-text-muted mx-auto">Livre</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Ordem de Movimentação Resultante */}
          <div className="rounded-xl fr-inset p-2.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold fr-text-secondary">
              <ArrowRight className="h-3.5 w-3.5 text-amber-500" />
              Ordem de Movimentação no Turno 1:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {moveOrder.map((r, idx) => {
                const lightText = !isLightRiderColor(r.colorHex);
                return (
                  <span
                    key={r.id}
                    className="inline-flex items-center gap-1 rounded-lg fr-panel px-2 py-0.5 text-[11px]"
                  >
                    <span className="font-mono fr-text-muted">{idx + 1}º</span>
                    <span
                      style={{ backgroundColor: r.colorHex }}
                      className={`fr-font-display px-1.5 text-[10px] font-bold border border-black/40 ${
                        r.profile === 'SPRINTEUR' ? 'rounded-[3px]' : 'rounded-full'
                      } ${lightText ? 'text-white' : 'text-zinc-950'}`}
                    >
                      {r.shortCode}
                    </span>
                    <span className="font-semibold fr-text-ink">{r.name}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Seletor de Cores das Miniaturas */}
      <section className="fr-panel rounded-2xl overflow-hidden">
        <div className="fr-ribbon px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-amber-300" />
            <h3 className="text-xs font-bold">Cores das Miniaturas na Mesa (por Ciclista)</h3>
          </div>
          <label className="inline-flex items-center gap-1.5 text-[11px] text-[#fdf8ef] cursor-pointer normal-case tracking-normal font-sans">
            <input
              type="checkbox"
              checked={applyToTeam}
              onChange={(e) => setApplyToTeam(e.target.checked)}
              className="accent-amber-400"
            />
            <span>Aplicar cor ao time inteiro</span>
          </label>
        </div>

        <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {race.riders.map((r) => {
            const lightText = !isLightRiderColor(r.colorHex);
            return (
              <div
                key={r.id}
                className="fr-panel-alt rounded-xl p-2.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <RiderSilhouetteIcon
                    riderClass={r.profile}
                    accentHex={r.colorHex}
                    className="h-6 w-8 shrink-0"
                  />
                  <span
                    style={{ backgroundColor: r.colorHex }}
                    className={`fr-font-display px-2 py-0.5 text-[11px] font-bold border border-black/40 shrink-0 ${
                      r.profile === 'SPRINTEUR' ? 'rounded-[3px]' : 'rounded-full'
                    } ${lightText ? 'text-white' : 'text-zinc-950'}`}
                  >
                    {r.shortCode}
                  </span>
                  <span className="text-xs font-bold fr-text-ink truncate">{r.name}</span>
                </div>

                <div className="flex flex-wrap gap-1 justify-end">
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
                        className={`h-5 w-5 rounded-full border-2 transition ${
                          active
                            ? 'ring-2 ring-amber-500 border-white scale-110'
                            : 'border-black/35 opacity-85 hover:opacity-100'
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
