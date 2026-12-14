import { useState } from 'react';
import { Calendar, CheckCircle2, CloudSun, Coffee, Play, Shield, Trophy } from 'lucide-react';
import { formatGcGap, formatStageDelta } from '../../../adapters/championship_adapter';
import { isLightRiderColor, MODE_LABELS, WEATHER_LABELS } from '../../../adapters/race_adapter';
import type { StageController } from '../../../controllers/stage_controller';
import type { GameMode, TourChampionship } from '../../../models/tour';
import { JerseyIcon, LanterneRougeIcon, RiderSilhouetteIcon } from './CyclingIcons';

function tourJerseyVariant(tourId: string): 'YELLOW' | 'PINK' | 'RED' | 'GREEN' {
  if (tourId.startsWith('giro')) return 'PINK';
  if (tourId.startsWith('vuelta')) return 'RED';
  if (tourId.startsWith('official')) return 'GREEN';
  return 'YELLOW';
}

interface ChampionshipTabProps {
  readonly controller: StageController;
  readonly championship: TourChampionship | null;
  readonly onChampionshipChanged: (next: TourChampionship | null) => void;
  readonly onGoToRaceTab: () => void;
}

export function ChampionshipTab({
  controller,
  championship,
  onChampionshipChanged,
  onGoToRaceTab,
}: ChampionshipTabProps) {
  const catalogs = controller.getTourCatalogs();
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>(catalogs[0]?.id ?? 'tdf-2025');
  const [mode, setMode] = useState<GameMode>('OSK_SOLO');
  const [useSpecialists, setUseSpecialists] = useState(true);
  const [useMuscleBots, setUseMuscleBots] = useState(false);
  const [muscleTeamCount, setMuscleTeamCount] = useState<1 | 2>(1);
  const [initialExh, setInitialExh] = useState(3);

  const handleStartChampionship = async () => {
    const created = await controller.startChampionship({
      tourCatalogId: selectedCatalogId,
      config: {
        mode,
        useMuscleBots,
        useSpecialists,
        muscleTeamCount,
        initialPlayerExhaustion: mode === 'OFFICIAL_GRAND_TOUR' ? initialExh : 0,
      },
    });
    onChampionshipChanged(created);
    onGoToRaceTab();
  };

  const handleExitChampionship = async () => {
    await controller.exitChampionship();
    onChampionshipChanged(null);
  };

  const handleSelectStage = async (stageIndex: number) => {
    if (!championship) return;
    if (championship.status === 'IN_PROGRESS' && stageIndex === championship.currentStageIndex) {
      onGoToRaceTab();
      return;
    }
    const updated = await controller.jumpToChampionshipStage(championship, stageIndex);
    onChampionshipChanged(updated);
    onGoToRaceTab();
  };

  if (!championship) {
    const selectedCatalog = catalogs.find((c) => c.id === selectedCatalogId) ?? catalogs[0]!;
    return (
      <div className="space-y-4">
        <section className="fr-panel rounded-2xl overflow-hidden">
          <div className="fr-ribbon px-4 py-2 flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-300" />
            <h2 className="text-sm font-bold">
              Iniciar Modo Campeonato — Grand Tour Roadbook
            </h2>
          </div>

          <div className="p-4 space-y-4">
            <p className="text-xs fr-text-secondary">
              Complete todas as etapas em sequência com Classificação Geral (GC em tempo), 4
              Camisas Oficiais, Lanterne Rouge, Tour Points, Rest Days, Exhaustion e Météo 2d6.
            </p>

            {/* Escolha do Campeonato estilo Cartazes de Grand Tour */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {catalogs.map((cat) => {
                const active = cat.id === selectedCatalogId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCatalogId(cat.id)}
                    style={{ borderLeftColor: cat.accentHex }}
                    className={`rounded-xl border-2 border-l-[6px] p-3 text-left transition space-y-1.5 ${
                      active
                        ? 'fr-panel ring-2 ring-amber-500/70 border-[#9b1b1b]'
                        : 'fr-panel-alt hover:border-[#9b1b1b]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <JerseyIcon
                          variant={tourJerseyVariant(cat.id)}
                          className="h-6 w-6 shrink-0"
                        />
                        <span className="fr-font-display text-sm font-bold tracking-wide fr-text-ink truncate">
                          {cat.name}
                        </span>
                      </div>
                      <span
                        style={{ borderColor: cat.accentHex }}
                        className="rounded-full border fr-inset px-2 py-0.5 text-[10px] font-bold shrink-0"
                      >
                        {cat.stages.length} etapas
                      </span>
                    </div>
                    <p className="text-[11px] fr-text-muted leading-snug">{cat.description}</p>
                  </button>
                );
              })}
            </div>

          {/* Modo de Jogo do Campeonato */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setMode('OSK_SOLO');
                setUseMuscleBots(false);
              }}
              className={`rounded-xl border p-3 text-left transition ${
                mode === 'OSK_SOLO'
                  ? 'border-red-500 bg-red-950/35 text-zinc-100'
                  : 'border-zinc-800 bg-zinc-950/60 text-zinc-400'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold">
                <Shield className="h-4 w-4 text-red-400" />
                OSK Solo (3 ciclistas + Gruppetto)
              </div>
              <p className="text-[11px] text-zinc-400 mt-1">
                Ideal para completar as 21 etapas de um Tour de France / Giro / Vuelta.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('OFFICIAL_GRAND_TOUR');
                setUseMuscleBots(true);
              }}
              className={`rounded-xl border p-3 text-left transition ${
                mode === 'OFFICIAL_GRAND_TOUR'
                  ? 'border-amber-500 bg-amber-950/35 text-zinc-100'
                  : 'border-zinc-800 bg-zinc-950/60 text-zinc-400'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold">
                <CloudSun className="h-4 w-4 text-amber-400" />
                Grand Tour Oficial Solo (2 ciclistas)
              </div>
              <p className="text-[11px] text-zinc-400 mt-1">
                Peloton Team + Muscle Team(s), GC oficial, Tour Points e fadiga entre etapas.
              </p>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {mode === 'OSK_SOLO' ? (
              <>
                <label className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useSpecialists}
                    onChange={(e) => setUseSpecialists(e.target.checked)}
                    className="accent-red-500"
                  />
                  <span>Especialistas nos Bots</span>
                </label>
                <label className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useMuscleBots}
                    onChange={(e) => setUseMuscleBots(e.target.checked)}
                    className="accent-red-500"
                  />
                  <span>Muscle Bots (+1/-1)</span>
                </label>
              </>
            ) : (
              <>
                <div className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5">
                  <span className="text-zinc-400">Muscle Teams:</span>
                  {([1, 2] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setMuscleTeamCount(n)}
                      className={`rounded px-2 py-0.5 font-bold ${
                        muscleTeamCount === n
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <label className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5">
                  <span className="text-zinc-400">Exhaustion inicial:</span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={initialExh}
                    onChange={(e) => setInitialExh(Number(e.target.value))}
                    className="w-12 rounded bg-zinc-900 px-1.5 py-0.5 text-center font-bold text-zinc-100"
                  />
                </label>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => void handleStartChampionship()}
            className="fr-font-display fr-btn-gold w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold uppercase tracking-wide transition"
          >
            <Play className="h-4 w-4" />
            Iniciar {selectedCatalog.name} ({selectedCatalog.stages.length} Etapas)
          </button>
          </div>
        </section>
      </div>
    );
  }

  const catalog = catalogs.find((c) => c.id === championship.tourCatalogId) ?? catalogs[0]!;
  const gcSorted = [...championship.standings].sort(
    (a, b) => a.gcTimeSeconds - b.gcTimeSeconds || (a.lastStageRank ?? 99) - (b.lastStageRank ?? 99),
  );
  const sprintLeader = [...championship.standings]
    .filter((s) => s.sprintPoints > 0)
    .sort((a, b) => b.sprintPoints - a.sprintPoints)[0];
  const komLeader = [...championship.standings]
    .filter((s) => s.komPoints > 0)
    .sort((a, b) => b.komPoints - a.komPoints)[0];
  const combativeLeader = [...championship.standings]
    .filter((s) => s.combativeStagePoints > 0 || s.combativeTotalTokens > 0)
    .sort(
      (a, b) =>
        b.combativeStagePoints - a.combativeStagePoints ||
        b.combativeTotalTokens - a.combativeTotalTokens,
    )[0];
  const gcLeader = gcSorted[0];
  const lanterneRouge = gcSorted.length > 1 ? gcSorted[gcSorted.length - 1] : undefined;

  return (
    <div className="space-y-4">
      {/* Cabeçalho do Campeonato Ativo */}
      <section className="rounded-2xl border border-amber-500/40 bg-zinc-900/85 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
              Campeonato Ativo · {MODE_LABELS[championship.config.mode]}
            </p>
            <h2 className="text-base font-extrabold text-zinc-100">
              {championship.name}{' '}
              <span className="text-amber-300 font-mono text-sm">
                ({championship.completedStages.length}/{catalog.stages.length} concluídas)
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {championship.activeRace && (
              <button
                type="button"
                onClick={onGoToRaceTab}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-500 px-3.5 py-1.5 text-xs font-bold text-white"
              >
                <Play className="h-3.5 w-3.5" />
                Jogar Etapa {championship.currentStageIndex + 1}
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleExitChampionship()}
              className="rounded-xl border border-zinc-700 bg-zinc-950 hover:bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-400"
            >
              Encerrar / Trocar Campeonato
            </button>
          </div>
        </div>

        {/* Barra de Progresso Sequencial do Campeonato */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span>
              Progresso sequencial: <strong className="text-zinc-200">{championship.completedStages.length}</strong> de{' '}
              <strong className="text-zinc-200">{catalog.stages.length}</strong> etapas
            </span>
            {championship.status === 'IN_PROGRESS' && (
              <span className="text-amber-300 font-semibold">
                Em andamento: E{championship.currentStageIndex + 1}
                {catalog.stages[championship.currentStageIndex + 1]
                  ? ` → Próxima: E${championship.currentStageIndex + 2}`
                  : ' (Última etapa!)'}
              </span>
            )}
          </div>
          <div className="h-2 w-full rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all"
              style={{
                width: `${Math.min(100, Math.round((championship.completedStages.length / Math.max(1, catalog.stages.length)) * 100))}%`,
              }}
            />
          </div>
        </div>

        {championship.status === 'COMPLETED' && (
          <div className="rounded-xl border border-amber-400/60 bg-amber-950/40 p-3 flex items-center gap-3">
            <Trophy className="h-6 w-6 text-amber-300 shrink-0" />
            <div>
              <p className="text-sm font-extrabold text-amber-100">
                Campeonato Concluído! Campeão Geral (Camisa Amarela): {gcLeader?.name ?? '—'}
              </p>
              <p className="text-xs text-amber-200/80">
                Bônus finais de Tour Points (+3 / +2 / +1 TP para o Top 3 da GC) já foram somados!
              </p>
            </div>
          </div>
        )}

        {/* 4 Camisas Oficiais */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          <div className="rounded-xl border border-yellow-500/40 bg-yellow-950/25 p-2.5 flex items-center gap-2.5">
            <JerseyIcon variant="YELLOW" className="h-8 w-8 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] uppercase font-bold text-yellow-400">Amarela (GC)</p>
              <p className="text-xs font-bold text-zinc-100 truncate">
                {gcLeader ? `${gcLeader.name} (${formatGcGap(gcLeader.gcTimeSeconds)})` : '—'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-2.5 flex items-center gap-2.5">
            <JerseyIcon variant="GREEN" className="h-8 w-8 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] uppercase font-bold text-emerald-400">Verde (Sprint)</p>
              <p className="text-xs font-bold text-zinc-100 truncate">
                {sprintLeader ? `${sprintLeader.name} (${sprintLeader.sprintPoints} pts)` : '—'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-red-500/40 bg-red-950/25 p-2.5 flex items-center gap-2.5">
            <JerseyIcon variant="KOM" className="h-8 w-8 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] uppercase font-bold text-red-400">Bolinhas (KOM)</p>
              <p className="text-xs font-bold text-zinc-100 truncate">
                {komLeader ? `${komLeader.name} (${komLeader.komPoints} pts)` : '—'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/40 bg-amber-950/25 p-2.5 flex items-center gap-2.5">
            <JerseyIcon variant="COMBATIVE" className="h-8 w-8 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] uppercase font-bold text-amber-400">Super Combativo</p>
              <p className="text-xs font-bold text-zinc-100 truncate">
                {combativeLeader
                  ? `${combativeLeader.name} (${combativeLeader.combativeStagePoints} pt · ${combativeLeader.combativeTotalTokens} tk)`
                  : '—'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Tabela Completa de Classificação Geral (GC) */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/85 p-4 space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
          Classificação Geral (GC), Pontos &amp; Exhaustion Carregada
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-800 text-[10px] uppercase text-zinc-400">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">Ciclista</th>
                <th className="py-2 px-2 text-right">Tempo GC</th>
                <th className="py-2 px-2 text-right text-emerald-400">Sprint</th>
                <th className="py-2 px-2 text-right text-red-400">KOM</th>
                <th className="py-2 px-2 text-right text-amber-400">Comb.</th>
                <th className="py-2 px-2 text-right text-sky-400">TP</th>
                <th className="py-2 pl-2 text-right text-zinc-400">Exh Próx.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {gcSorted.map((st, idx) => {
                const lightText = !isLightRiderColor(st.colorHex);
                return (
                  <tr key={st.riderId} className={st.isHuman ? 'bg-red-950/15' : ''}>
                    <td className="py-2 pr-2 font-mono text-zinc-500">{idx + 1}º</td>
                    <td className="py-2 pr-2">
                      <div className="flex items-center gap-2">
                        <RiderSilhouetteIcon
                          riderClass={st.profile}
                          accentHex={st.colorHex}
                          className="h-5 w-6 shrink-0"
                        />
                        <span
                          style={{ backgroundColor: st.colorHex }}
                          className={`fr-font-display px-1.5 py-0.5 text-[10px] font-bold border border-black/40 ${
                            st.profile === 'SPRINTEUR' ? 'rounded-[3px]' : 'rounded-full'
                          } ${lightText ? 'text-white' : 'text-zinc-950'}`}
                        >
                          {st.shortCode}
                        </span>
                        <span className="font-bold text-zinc-100">{st.name}</span>
                        {st.stageWins > 0 && (
                          <span className="rounded bg-amber-500/20 px-1 text-[10px] text-amber-300 font-mono">
                            {st.stageWins}W
                          </span>
                        )}
                        {lanterneRouge && lanterneRouge.riderId === st.riderId && championship.completedStages.length > 0 && (
                          <span
                            title="Lanterne Rouge (último da Classificação Geral)"
                            className="inline-flex items-center gap-0.5 rounded bg-red-700/20 px-1 py-0.5 text-[9px] font-bold text-red-400"
                          >
                            <LanterneRougeIcon className="h-3.5 w-3.5" />
                            Lanterne
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2 px-2 text-right font-mono font-bold text-yellow-300">
                      {formatGcGap(st.gcTimeSeconds)}
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-emerald-300">
                      {st.sprintPoints}
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-red-300">{st.komPoints}</td>
                    <td className="py-2 px-2 text-right font-mono text-amber-300">
                      {st.combativeStagePoints} ({st.combativeTotalTokens})
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-sky-300">{st.tourPoints}</td>
                    <td className="py-2 pl-2 text-right font-mono text-zinc-300">
                      {st.carriedExhaustion}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Calendário Completo das Etapas */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/85 p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-amber-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
              Calendário do Campeonato ({catalog.stages.length} Etapas)
            </h3>
          </div>
          <span className="text-[11px] text-sky-300">
            Clima atual: {WEATHER_LABELS[championship.currentWeather].name} · Próx:{' '}
            {WEATHER_LABELS[championship.nextWeather].name}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {catalog.stages.map((st, idx) => {
            const completed = championship.completedStages.find((c) => c.stageId === st.id);
            const isCurrent =
              championship.status === 'IN_PROGRESS' && idx === championship.currentStageIndex;

            return (
              <div
                key={st.id}
                className={`rounded-xl border p-2.5 space-y-1 ${
                  isCurrent
                    ? 'border-red-500 bg-red-950/30'
                    : completed
                      ? 'border-emerald-800/50 bg-emerald-950/15'
                      : 'border-zinc-800 bg-zinc-950/60 opacity-80'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-zinc-100 truncate">
                    E{st.stageNumber}. {st.name.split(': ')[1] ?? st.name}
                  </span>
                  {completed ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  ) : isCurrent ? (
                    <span className="rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-bold text-white shrink-0">
                      ATUAL
                    </span>
                  ) : null}
                </div>
                <p className="text-[10px] text-zinc-400">{st.subtitle}</p>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {st.isTimeTrial && (
                    <span className="rounded bg-amber-950 border border-amber-700/50 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                      ITT
                    </span>
                  )}
                  {st.isLongRace && (
                    <span className="rounded bg-sky-950 border border-sky-700/50 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">
                      Long Race
                    </span>
                  )}
                  {st.restDayAfter && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-emerald-950 border border-emerald-700/50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                      <Coffee className="h-2.5 w-2.5" />
                      Rest Day após
                    </span>
                  )}
                </div>
                {completed && (
                  <p className="text-[10px] text-emerald-300 font-semibold pt-0.5">
                    🏆 {completed.winnerName} ({completed.turnsPlayed} turnos ·{' '}
                    {formatStageDelta(completed.results[0]?.stageTimeSeconds ?? 0)})
                  </p>
                )}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => void handleSelectStage(idx)}
                    className={`w-full inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                      isCurrent
                        ? 'bg-red-600 hover:bg-red-500 text-white'
                        : 'border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-300'
                    }`}
                  >
                    <Play className="h-2.5 w-2.5" />
                    {isCurrent
                      ? 'Jogar Etapa Atual'
                      : completed
                        ? `Rejogar E${st.stageNumber}`
                        : `Ir para E${st.stageNumber}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
