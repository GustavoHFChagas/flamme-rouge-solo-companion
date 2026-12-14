import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  CloudSun,
  Coffee,
  FolderOpen,
  Play,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import { formatGcGap, formatStageDelta } from '../../../adapters/championship_adapter';
import {
  GRAND_TOUR_TRAIT_DETAILS,
  isLightRiderColor,
  MODE_LABELS,
  SPECIALIST_DETAILS,
  WEATHER_LABELS,
} from '../../../adapters/race_adapter';
import type { StageController } from '../../../controllers/stage_controller';
import type { SpecialistId } from '../../../models/deck';
import type { GameMode, GrandTourTraitId, TourChampionship } from '../../../models/tour';
import { JerseyIcon, LanterneRougeIcon, RiderSilhouetteIcon } from './CyclingIcons';
import { PodiumBanner, type PodiumEntry } from './PodiumBanner';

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
  const [savedList, setSavedList] = useState<readonly TourChampionship[]>([]);
  const [creatingNew, setCreatingNew] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [selectedCatalogId, setSelectedCatalogId] = useState<string>(catalogs[0]?.id ?? 'tdf-2026');
  const [mode, setMode] = useState<GameMode>('OSK_SOLO');
  const [useSpecialists, setUseSpecialists] = useState(true);
  const [useMuscleBots, setUseMuscleBots] = useState(false);
  const [muscleTeamCount, setMuscleTeamCount] = useState<1 | 2>(1);
  const [initialExh, setInitialExh] = useState(3);
  const [playerSpecialists, setPlayerSpecialists] = useState<Record<string, SpecialistId>>({});
  const [playerTraits, setPlayerTraits] = useState<Record<string, GrandTourTraitId>>({});

  useEffect(() => {
    void controller.listSavedChampionships().then(setSavedList);
  }, [controller, championship]);

  const refreshSaved = async () => {
    const list = await controller.listSavedChampionships();
    setSavedList(list);
  };

  const handleStartChampionship = async () => {
    const cleanSpecs: Record<string, SpecialistId> = {};
    for (const [k, v] of Object.entries(playerSpecialists)) {
      if (v) cleanSpecs[k] = v;
    }
    const cleanTraits: Record<string, GrandTourTraitId> = {};
    for (const [k, v] of Object.entries(playerTraits)) {
      if (v) cleanTraits[k] = v;
    }

    const created = await controller.startChampionship({
      tourCatalogId: selectedCatalogId,
      config: {
        mode,
        useMuscleBots,
        useSpecialists,
        muscleTeamCount,
        initialPlayerExhaustion: mode === 'OFFICIAL_GRAND_TOUR' ? initialExh : 0,
        ...(Object.keys(cleanSpecs).length > 0 ? { playerSpecialists: cleanSpecs } : {}),
        ...(mode === 'OFFICIAL_GRAND_TOUR' && Object.keys(cleanTraits).length > 0
          ? { playerTraits: cleanTraits }
          : {}),
      },
    });
    setCreatingNew(false);
    await refreshSaved();
    onChampionshipChanged(created);
    onGoToRaceTab();
  };

  const handleSwitchSaved = async (id: string) => {
    const switched = await controller.switchChampionship(id);
    if (switched) {
      setCreatingNew(false);
      onChampionshipChanged(switched);
    }
  };

  const handleDeleteSaved = async (id: string) => {
    await controller.deleteChampionship(id);
    setConfirmDeleteId(null);
    const remaining = await controller.listSavedChampionships();
    setSavedList(remaining);
    if (championship?.id === id) {
      const fallback = remaining[0] ?? null;
      if (fallback) {
        const switched = await controller.switchChampionship(fallback.id);
        onChampionshipChanged(switched);
      } else {
        onChampionshipChanged(null);
      }
    }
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

  const playerSlots =
    mode === 'OSK_SOLO'
      ? ([
          { id: 'player-spr', label: 'Seu Sprinteur', group: 'SPRINTEUR' as const },
          { id: 'player-grm', label: 'Seu Grimpeur', group: 'ROULEUR' as const },
          { id: 'player-rlr', label: 'Seu Rouleur', group: 'ROULEUR' as const },
        ] as const)
      : ([
          { id: 'player-rlr', label: 'Seu Rouleur', group: 'ROULEUR' as const },
          { id: 'player-spr', label: 'Seu Sprinteur', group: 'SPRINTEUR' as const },
        ] as const);

  // Painel de múltiplos campeonatos salvos em paralelo
  const savedSwitcherSection = savedList.length > 0 && (
    <section className="fr-panel rounded-2xl overflow-hidden">
      <div className="fr-ribbon px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FolderOpen className="h-4 w-4 text-amber-300" />
          <h3 className="text-xs font-bold">
            Meus Campeonatos Salvos em Paralelo ({savedList.length})
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setCreatingNew((prev) => !prev)}
          className="inline-flex items-center gap-1 rounded bg-amber-300 hover:bg-amber-200 text-[#1e1712] px-2.5 py-0.5 text-[11px] font-black uppercase normal-case tracking-normal font-sans"
        >
          <Plus className="h-3.5 w-3.5" />
          {creatingNew ? 'Voltar ao Ativo' : 'Novo Campeonato'}
        </button>
      </div>

      <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {savedList.map((saved) => {
          const cat = catalogs.find((c) => c.id === saved.tourCatalogId);
          const totalStages = cat?.stages.length ?? 21;
          const isActive = championship?.id === saved.id && !creatingNew;
          const leader = [...saved.standings].sort((a, b) => a.gcTimeSeconds - b.gcTimeSeconds)[0];

          return (
            <div
              key={saved.id}
              className={`rounded-xl border-2 p-2.5 flex flex-col justify-between gap-2 ${
                isActive ? 'fr-panel border-[#9b1b1b] ring-1 ring-amber-500' : 'fr-panel-alt'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <JerseyIcon
                    variant={tourJerseyVariant(saved.tourCatalogId)}
                    className="h-6 w-6 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="fr-font-display text-xs font-bold fr-text-ink truncate">
                      {saved.name}
                    </p>
                    <p className="text-[10px] fr-text-muted">
                      {saved.status === 'COMPLETED'
                        ? 'Concluído'
                        : `Etapa ${saved.currentStageIndex + 1}/${totalStages}`}{' '}
                      · {saved.completedStages.length} fechadas
                    </p>
                  </div>
                </div>
                {isActive && (
                  <span className="rounded bg-[#9b1b1b] px-1.5 py-0.5 text-[9px] font-bold text-white shrink-0">
                    ATIVO
                  </span>
                )}
              </div>

              {leader && (
                <p className="text-[10px] fr-text-secondary truncate">
                  Líder GC: <strong>{leader.name}</strong> ({formatGcGap(leader.gcTimeSeconds)})
                </p>
              )}

              <div className="flex items-center justify-between gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => void handleSwitchSaved(saved.id)}
                  className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                    isActive ? 'fr-btn-primary' : 'fr-btn-secondary'
                  }`}
                >
                  <Play className="h-2.5 w-2.5" />
                  {isActive ? 'Selecionado' : 'Abrir'}
                </button>

                {confirmDeleteId === saved.id ? (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleDeleteSaved(saved.id)}
                      className="rounded bg-red-700 hover:bg-red-600 px-2 py-1 text-[10px] font-bold text-white"
                    >
                      Excluir
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded fr-inset px-1.5 py-1 text-[10px] font-semibold"
                    >
                      Não
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    title="Excluir este campeonato salvo"
                    onClick={() => setConfirmDeleteId(saved.id)}
                    className="rounded-lg fr-inset hover:border-red-600 p-1.5 fr-text-muted hover:text-red-500 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );

  if (!championship || creatingNew) {
    const selectedCatalog = catalogs.find((c) => c.id === selectedCatalogId) ?? catalogs[0]!;
    return (
      <div className="space-y-4">
        {savedSwitcherSection}

        <section className="fr-panel rounded-2xl overflow-hidden">
          <div className="fr-ribbon px-4 py-2 flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-300" />
            <h2 className="text-sm font-bold">
              Iniciar Novo Campeonato — Grand Tour Roadbook
            </h2>
          </div>

          <div className="p-4 space-y-4">
            <p className="text-xs fr-text-secondary">
              Complete todas as etapas em sequência com Classificação Geral (GC em tempo),
              Classificação por Equipes, Pódio, 4 Camisas Oficiais, Lanterne Rouge, Rest Days,
              Exhaustion e Météo 2d6.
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
                className={`rounded-xl border-2 p-3 text-left transition ${
                  mode === 'OSK_SOLO'
                    ? 'border-[#9b1b1b] bg-red-950/30 fr-text-ink'
                    : 'fr-panel-alt fr-text-muted'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <Shield className="h-4 w-4 text-red-500" />
                  OSK Solo (3 ciclistas + Gruppetto)
                </div>
                <p className="text-[11px] fr-text-muted mt-1">
                  Ideal para completar as 21 etapas de um Tour de France / Giro / Vuelta.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('OFFICIAL_GRAND_TOUR');
                  setUseMuscleBots(true);
                }}
                className={`rounded-xl border-2 p-3 text-left transition ${
                  mode === 'OFFICIAL_GRAND_TOUR'
                    ? 'border-amber-500 bg-amber-950/30 fr-text-ink'
                    : 'fr-panel-alt fr-text-muted'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <CloudSun className="h-4 w-4 text-amber-500" />
                  Grand Tour Oficial Solo (2 ciclistas)
                </div>
                <p className="text-[11px] fr-text-muted mt-1">
                  Peloton Team + Muscle Team(s), Special Traits oficiais, GC, Tour Points e fadiga.
                </p>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              {mode === 'OSK_SOLO' ? (
                <>
                  <label className="inline-flex items-center gap-2 rounded-lg fr-inset px-3 py-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useSpecialists}
                      onChange={(e) => setUseSpecialists(e.target.checked)}
                      className="accent-red-600"
                    />
                    <span>Especialistas nos Bots</span>
                  </label>
                  <label className="inline-flex items-center gap-2 rounded-lg fr-inset px-3 py-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useMuscleBots}
                      onChange={(e) => setUseMuscleBots(e.target.checked)}
                      className="accent-red-600"
                    />
                    <span>Muscle Bots (+1/-1)</span>
                  </label>
                </>
              ) : (
                <>
                  <div className="inline-flex items-center gap-2 rounded-lg fr-inset px-3 py-1.5">
                    <span className="fr-text-muted">Muscle Teams:</span>
                    {([1, 2] as const).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setMuscleTeamCount(n)}
                        className={`rounded px-2 py-0.5 font-bold ${
                          muscleTeamCount === n ? 'fr-btn-gold' : 'fr-btn-secondary'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <label className="inline-flex items-center gap-2 rounded-lg fr-inset px-3 py-1.5">
                    <span className="fr-text-muted">Exhaustion inicial:</span>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={initialExh}
                      onChange={(e) => setInitialExh(Number(e.target.value))}
                      className="w-12 rounded fr-panel px-1.5 py-0.5 text-center font-bold"
                    />
                  </label>
                </>
              )}
            </div>

            {/* Especialistas & Special Traits selecionáveis para o SEU TIME */}
            <div className="rounded-xl fr-panel-alt p-3 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold fr-text-ink">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span>
                  Personalizar Seu Time — Especialistas (Grand Tour)
                  {mode === 'OFFICIAL_GRAND_TOUR' ? ' & Special Traits' : ''}
                </span>
              </div>
              <p className="text-[11px] fr-text-muted">
                Opcional: escolha Especialistas para destacar suas cartas especiais (6+, 7+, 3[7▼],
                10, 11) direto no seu Player Board durante o campeonato.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {playerSlots.map((slot) => {
                  const availableSpecs = SPECIALIST_DETAILS.filter(
                    (s) => s.baseGroup === slot.group,
                  );
                  const chosenSpec = playerSpecialists[slot.id] ?? '';
                  const chosenTrait = playerTraits[slot.id] ?? '';
                  return (
                    <div key={slot.id} className="rounded-lg fr-panel p-2.5 space-y-2 text-xs">
                      <p className="font-extrabold fr-text-ink">{slot.label}</p>
                      <label className="block space-y-0.5">
                        <span className="text-[10px] fr-text-muted font-semibold">Especialista</span>
                        <select
                          value={chosenSpec}
                          onChange={(e) => {
                            const val = e.target.value as SpecialistId | '';
                            setPlayerSpecialists((prev) => {
                              const next = { ...prev };
                              if (!val) {
                                delete next[slot.id];
                              } else {
                                next[slot.id] = val;
                              }
                              return next;
                            });
                          }}
                          className="w-full rounded-lg fr-inset px-2 py-1 text-xs font-semibold"
                        >
                          <option value="">Padrão (sem especialista)</option>
                          {availableSpecs.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.swapSummary})
                            </option>
                          ))}
                        </select>
                      </label>

                      {mode === 'OFFICIAL_GRAND_TOUR' && (
                        <label className="block space-y-0.5">
                          <span className="text-[10px] fr-text-muted font-semibold">
                            Special Trait Oficial
                          </span>
                          <select
                            value={chosenTrait}
                            onChange={(e) => {
                              const val = e.target.value as GrandTourTraitId | '';
                              setPlayerTraits((prev) => {
                                const next = { ...prev };
                                if (!val) {
                                  delete next[slot.id];
                                } else {
                                  next[slot.id] = val;
                                }
                                return next;
                              });
                            }}
                            className="w-full rounded-lg fr-inset px-2 py-1 text-xs font-semibold"
                          >
                            <option value="">Sem Special Trait</option>
                            {GRAND_TOUR_TRAIT_DETAILS.map((tr) => (
                              <option key={tr.id} value={tr.id}>
                                {tr.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>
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
  const teamStandings = controller.getTeamStandings(championship);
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

  const latestStage = championship.completedStages[championship.completedStages.length - 1];
  const standingById = new Map(championship.standings.map((s) => [s.riderId, s]));

  const finalPodiumEntries: PodiumEntry[] = gcSorted.slice(0, 3).map((st, idx) => ({
    rank: (idx + 1) as 1 | 2 | 3,
    name: st.name,
    shortCode: st.shortCode,
    colorHex: st.colorHex,
    profile: st.profile,
    timeSeconds: st.gcTimeSeconds,
    subtitle: `${st.tourPoints} TP · ${st.stageWins}W`,
  }));

  const latestStagePodiumEntries: PodiumEntry[] = latestStage
    ? latestStage.results.slice(0, 3).map((res, idx) => {
        const st = standingById.get(res.riderId);
        return {
          rank: (idx + 1) as 1 | 2 | 3,
          name: res.riderName,
          shortCode: st?.shortCode ?? 'R',
          colorHex: st?.colorHex ?? '#9b1b1b',
          profile: st?.profile ?? 'ROULEUR',
          timeSeconds: res.stageTimeSeconds,
          isStageDelta: true,
          subtitle: res.tourPointsEarned > 0 ? `+${res.tourPointsEarned} TP` : '',
        };
      })
    : [];

  return (
    <div className="space-y-4">
      {savedSwitcherSection}

      {/* Pódio Final (quando concluído) ou Pódio da Última Etapa Concluída */}
      {championship.status === 'COMPLETED' ? (
        <PodiumBanner
          title={`Pódio Final — ${championship.name}`}
          subtitle="Bônus finais de Tour Points (+3 / +2 / +1 TP) aplicados!"
          jerseyVariant={tourJerseyVariant(championship.tourCatalogId)}
          entries={finalPodiumEntries}
        />
      ) : latestStage && latestStagePodiumEntries.length > 0 ? (
        <PodiumBanner
          title={`Pódio da Última Etapa · E${latestStage.stageNumber}`}
          subtitle={`${latestStage.stageName} · ${latestStage.turnsPlayed} turnos`}
          jerseyVariant={tourJerseyVariant(championship.tourCatalogId)}
          entries={latestStagePodiumEntries}
        />
      ) : null}

      {/* Cabeçalho do Campeonato Ativo */}
      <section className="fr-panel rounded-2xl overflow-hidden">
        <div className="fr-ribbon px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-amber-200 normal-case font-sans">
              Campeonato Ativo · {MODE_LABELS[championship.config.mode]}
            </p>
            <h2 className="text-base font-bold">
              {championship.name} ({championship.completedStages.length}/{catalog.stages.length}{' '}
              concluídas)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {championship.activeRace && (
              <button
                type="button"
                onClick={onGoToRaceTab}
                className="fr-font-display fr-btn-gold inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold uppercase"
              >
                <Play className="h-3.5 w-3.5" />
                Jogar Etapa {championship.currentStageIndex + 1}
              </button>
            )}
          </div>
        </div>

        <div className="p-4 space-y-3">
          {/* Barra de Progresso Sequencial do Campeonato */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] fr-text-muted">
              <span>
                Progresso sequencial:{' '}
                <strong className="fr-text-ink">{championship.completedStages.length}</strong> de{' '}
                <strong className="fr-text-ink">{catalog.stages.length}</strong> etapas
              </span>
              {championship.status === 'IN_PROGRESS' && (
                <span className="text-amber-500 font-bold">
                  Em andamento: E{championship.currentStageIndex + 1}
                  {catalog.stages[championship.currentStageIndex + 1]
                    ? ` → Próxima: E${championship.currentStageIndex + 2}`
                    : ' (Última etapa!)'}
                </span>
              )}
            </div>
            <div className="h-2.5 w-full rounded-full fr-inset overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#b47b09] to-[#facc15] transition-all"
                style={{
                  width: `${Math.min(100, Math.round((championship.completedStages.length / Math.max(1, catalog.stages.length)) * 100))}%`,
                }}
              />
            </div>
          </div>

          {/* 4 Camisas Oficiais */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            <div className="rounded-xl border border-yellow-600/45 bg-yellow-950/25 p-2.5 flex items-center gap-2.5">
              <JerseyIcon
                variant={tourJerseyVariant(championship.tourCatalogId)}
                className="h-8 w-8 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[10px] uppercase font-bold text-yellow-400">Líder (GC)</p>
                <p className="text-xs font-extrabold fr-text-ink truncate">
                  {gcLeader ? `${gcLeader.name} (${formatGcGap(gcLeader.gcTimeSeconds)})` : '—'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-600/45 bg-emerald-950/25 p-2.5 flex items-center gap-2.5">
              <JerseyIcon variant="GREEN" className="h-8 w-8 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase font-bold text-emerald-400">Verde (Sprint)</p>
                <p className="text-xs font-extrabold fr-text-ink truncate">
                  {sprintLeader ? `${sprintLeader.name} (${sprintLeader.sprintPoints} pts)` : '—'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-red-600/45 bg-red-950/25 p-2.5 flex items-center gap-2.5">
              <JerseyIcon variant="KOM" className="h-8 w-8 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase font-bold text-red-400">Bolinhas (KOM)</p>
                <p className="text-xs font-extrabold fr-text-ink truncate">
                  {komLeader ? `${komLeader.name} (${komLeader.komPoints} pts)` : '—'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-amber-600/45 bg-amber-950/25 p-2.5 flex items-center gap-2.5">
              <JerseyIcon variant="COMBATIVE" className="h-8 w-8 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase font-bold text-amber-400">Super Combativo</p>
                <p className="text-xs font-extrabold fr-text-ink truncate">
                  {combativeLeader
                    ? `${combativeLeader.name} (${combativeLeader.combativeStagePoints} pt · ${combativeLeader.combativeTotalTokens} tk)`
                    : '—'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tabela Completa de Classificação Geral (GC) Individual */}
      <section className="fr-panel rounded-2xl overflow-hidden">
        <div className="fr-ribbon px-4 py-2">
          <h3 className="text-xs font-bold">
            Classificação Geral Individual (GC), Pontos &amp; Exhaustion Carregada
          </h3>
        </div>
        <div className="p-3.5 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-800 text-[10px] uppercase fr-text-muted">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">Ciclista</th>
                <th className="py-2 px-2 text-right">Tempo GC</th>
                <th className="py-2 px-2 text-right text-emerald-400">Sprint</th>
                <th className="py-2 px-2 text-right text-red-400">KOM</th>
                <th className="py-2 px-2 text-right text-amber-400">Comb.</th>
                <th className="py-2 px-2 text-right text-sky-400">TP</th>
                <th className="py-2 pl-2 text-right fr-text-muted">Exh Próx.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {gcSorted.map((st, idx) => {
                const lightText = !isLightRiderColor(st.colorHex);
                return (
                  <tr key={st.riderId} className={st.isHuman ? 'bg-red-950/15' : ''}>
                    <td className="py-2 pr-2 font-mono fr-text-muted font-bold">{idx + 1}º</td>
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
                        <span className="font-bold fr-text-ink">{st.name}</span>
                        {st.stageWins > 0 && (
                          <span className="rounded bg-amber-500/20 px-1 text-[10px] text-amber-400 font-mono font-bold">
                            {st.stageWins}W
                          </span>
                        )}
                        {lanterneRouge &&
                          lanterneRouge.riderId === st.riderId &&
                          championship.completedStages.length > 0 && (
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
                    <td className="py-2 px-2 text-right font-mono font-bold text-yellow-400">
                      {formatGcGap(st.gcTimeSeconds)}
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-emerald-400">
                      {st.sprintPoints}
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-red-400">{st.komPoints}</td>
                    <td className="py-2 px-2 text-right font-mono text-amber-400">
                      {st.combativeStagePoints} ({st.combativeTotalTokens})
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-sky-400">{st.tourPoints}</td>
                    <td className="py-2 pl-2 text-right font-mono fr-text-secondary">
                      {st.carriedExhaustion}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Classificação por Equipes (Équipe) */}
      <section className="fr-panel rounded-2xl overflow-hidden">
        <div className="fr-ribbon px-4 py-2 flex items-center gap-2">
          <Users className="h-4 w-4 text-amber-300" />
          <h3 className="text-xs font-bold">
            Classificação por Equipes (Équipe — Soma dos Tempos GC)
          </h3>
        </div>
        <div className="p-3.5 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-800 text-[10px] uppercase fr-text-muted">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">Equipe</th>
                <th className="py-2 px-2 text-right">Diferença</th>
                <th className="py-2 px-2 text-right">Vitórias</th>
                <th className="py-2 pl-2 text-right text-sky-400">Tour Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {teamStandings.map((team, idx) => (
                <tr key={team.teamId} className={team.isHuman ? 'bg-red-950/15' : ''}>
                  <td className="py-2 pr-2 font-mono font-bold fr-text-muted">{idx + 1}º</td>
                  <td className="py-2 pr-2">
                    <div className="flex items-center gap-2">
                      <span
                        style={{ backgroundColor: team.colorHex }}
                        className="h-3.5 w-3.5 rounded-full border border-black/40 shrink-0"
                      />
                      <span className="font-extrabold fr-text-ink">{team.teamName}</span>
                      <span className="text-[10px] fr-text-muted">({team.riderCount} ciclistas)</span>
                    </div>
                  </td>
                  <td className="py-2 px-2 text-right font-mono font-bold text-yellow-400">
                    {formatGcGap(team.gapSeconds)}
                  </td>
                  <td className="py-2 px-2 text-right font-mono text-amber-400">
                    {team.stageWins}
                  </td>
                  <td className="py-2 pl-2 text-right font-mono font-bold text-sky-400">
                    {team.tourPoints} TP
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Calendário Completo das Etapas */}
      <section className="fr-panel rounded-2xl overflow-hidden">
        <div className="fr-ribbon px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-amber-300" />
            <h3 className="text-xs font-bold">
              Calendário do Campeonato ({catalog.stages.length} Etapas)
            </h3>
          </div>
          <span className="text-[11px] text-[#fde68a] normal-case tracking-normal font-sans">
            Clima atual: {WEATHER_LABELS[championship.currentWeather].name} · Próx:{' '}
            {WEATHER_LABELS[championship.nextWeather].name}
          </span>
        </div>

        <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {catalog.stages.map((st, idx) => {
            const completed = championship.completedStages.find((c) => c.stageId === st.id);
            const isCurrent =
              championship.status === 'IN_PROGRESS' && idx === championship.currentStageIndex;

            return (
              <div
                key={st.id}
                className={`rounded-xl border-2 p-2.5 space-y-1 ${
                  isCurrent
                    ? 'border-[#9b1b1b] bg-red-950/25'
                    : completed
                      ? 'border-emerald-700/50 bg-emerald-950/15'
                      : 'fr-panel-alt'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold fr-text-ink truncate">
                    E{st.stageNumber}. {st.name.split(': ')[1] ?? st.name}
                  </span>
                  {completed ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  ) : isCurrent ? (
                    <span className="rounded bg-[#9b1b1b] px-1.5 py-0.5 text-[9px] font-bold text-white shrink-0">
                      ATUAL
                    </span>
                  ) : null}
                </div>
                <p className="text-[10px] fr-text-muted">{st.subtitle}</p>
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
                  <p className="text-[10px] text-emerald-400 font-semibold pt-0.5">
                    🏆 {completed.winnerName} ({completed.turnsPlayed} turnos ·{' '}
                    {formatStageDelta(completed.results[0]?.stageTimeSeconds ?? 0)})
                  </p>
                )}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => void handleSelectStage(idx)}
                    className={`w-full inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                      isCurrent ? 'fr-btn-primary' : 'fr-btn-secondary'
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
