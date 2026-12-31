import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CloudSun,
  Dices,
  Flag,
  Minus,
  Plus,
  RotateCcw,
  Scale,
  Shuffle,
  Trash2,
  Users,
} from 'lucide-react';
import {
  isLightRiderColor,
  METEO_TOKEN_LABELS,
  RIDER_COLOR_PRESETS,
  STAGE_CLASS_LABELS,
  WEATHER_LABELS,
} from '../../../adapters/race_adapter';
import type { StageController } from '../../../controllers/stage_controller';
import type {
  CompetitiveBalanceMode,
  CompetitiveDraftResult,
  CompetitivePlayerSeed,
  CompetitivePoolKind,
  CompetitiveStageMeteo,
  CompetitiveTerrainFocus,
} from '../../../models/competitive';
import {
  ExhaustionIcon,
  JerseyIcon,
  MeteoTokenIcon,
  RiderSilhouetteIcon,
  SlipstreamIcon,
  TerrainBadgeIcon,
  WeatherBadgeIcon,
} from './CyclingIcons';

interface CompetitiveHelperTabProps {
  readonly controller: StageController;
}

interface LivePlayerScore {
  readonly sprint: number;
  readonly kom: number;
  readonly finish: number;
  readonly exhaustion: number;
}

interface PersistedCompetitiveState {
  readonly players: readonly CompetitivePlayerSeed[];
  readonly ridersPerTeam: 2 | 3;
  readonly poolKind: CompetitivePoolKind;
  readonly balanceMode: CompetitiveBalanceMode;
  readonly terrainFocus: CompetitiveTerrainFocus;
  readonly allowDuplicates: boolean;
  readonly draftResult: CompetitiveDraftResult | null;
  readonly snakeClaimedBy: Readonly<Record<string, string>>;
  readonly selectedStageId: string;
  readonly useOskMeteo: boolean;
  readonly stageMeteo: CompetitiveStageMeteo | null;
  readonly turn: number;
  readonly phaseStep: 1 | 2 | 3;
  readonly scores: Readonly<Record<string, LivePlayerScore>>;
}

const STORAGE_KEY = 'flamme-rouge-competitive-helper-v1';

const DEFAULT_PLAYERS: readonly CompetitivePlayerSeed[] = [
  { id: 'comp-1', name: 'Jogador 1', colorHex: '#dc2626' },
  { id: 'comp-2', name: 'Jogador 2', colorHex: '#2563eb' },
  { id: 'comp-3', name: 'Jogador 3', colorHex: '#16a34a' },
  { id: 'comp-4', name: 'Jogador 4', colorHex: '#18181b' },
];

const EMPTY_SCORE: LivePlayerScore = { sprint: 0, kom: 0, finish: 0, exhaustion: 0 };

function loadPersistedState(defaultStageId: string): PersistedCompetitiveState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedCompetitiveState>;
      if (Array.isArray(parsed.players) && parsed.players.length >= 2) {
        return {
          players: parsed.players,
          ridersPerTeam: parsed.ridersPerTeam === 3 ? 3 : 2,
          poolKind: parsed.poolKind ?? 'GRAND_TOUR_SPECIALISTS',
          balanceMode: parsed.balanceMode ?? 'BALANCED_ASYMMETRIC',
          terrainFocus: parsed.terrainFocus ?? 'BALANCED',
          allowDuplicates: Boolean(parsed.allowDuplicates),
          draftResult: parsed.draftResult ?? null,
          snakeClaimedBy: parsed.snakeClaimedBy ?? {},
          selectedStageId: parsed.selectedStageId ?? defaultStageId,
          useOskMeteo: Boolean(parsed.useOskMeteo),
          stageMeteo: parsed.stageMeteo ?? null,
          turn: typeof parsed.turn === 'number' ? parsed.turn : 1,
          phaseStep:
            parsed.phaseStep === 2 || parsed.phaseStep === 3 ? parsed.phaseStep : 1,
          scores: parsed.scores ?? {},
        };
      }
    }
  } catch {
    // Fallback limpo
  }

  return {
    players: DEFAULT_PLAYERS,
    ridersPerTeam: 2,
    poolKind: 'GRAND_TOUR_SPECIALISTS',
    balanceMode: 'BALANCED_ASYMMETRIC',
    terrainFocus: 'BALANCED',
    allowDuplicates: false,
    draftResult: null,
    snakeClaimedBy: {},
    selectedStageId: defaultStageId,
    useOskMeteo: false,
    stageMeteo: null,
    turn: 1,
    phaseStep: 1,
    scores: {},
  };
}

export function CompetitiveHelperTab({ controller }: CompetitiveHelperTabProps) {
  const catalogs = controller.getTourCatalogs();
  const defaultStageId = catalogs[0]?.stages[1]?.id ?? catalogs[0]?.stages[0]?.id ?? 'tdf-2026-s02';

  const [state, setState] = useState<PersistedCompetitiveState>(() =>
    loadPersistedState(defaultStageId),
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignora erro de quota
    }
  }, [state]);

  const compiledStage = useMemo(
    () => controller.compileStagePreview(state.selectedStageId),
    [controller, state.selectedStageId],
  );

  const selectedStageBlueprint = useMemo(() => {
    for (const cat of catalogs) {
      const found = cat.stages.find((s) => s.id === state.selectedStageId);
      if (found) return found;
    }
    return catalogs[0]?.stages[0] ?? null;
  }, [catalogs, state.selectedStageId]);

  const update = (patch: Partial<PersistedCompetitiveState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  };

  const handleAddPlayer = () => {
    if (state.players.length >= 6) return;
    const usedColors = new Set(state.players.map((p) => p.colorHex.toLowerCase()));
    const nextColor =
      RIDER_COLOR_PRESETS.find((c) => !usedColors.has(c.hex.toLowerCase()))?.hex ?? '#ec4899';
    const nextNum = state.players.length + 1;
    update({
      players: [
        ...state.players,
        { id: `comp-${Date.now().toString(36)}`, name: `Jogador ${nextNum}`, colorHex: nextColor },
      ],
    });
  };

  const handleRemovePlayer = (id: string) => {
    if (state.players.length <= 2) return;
    update({
      players: state.players.filter((p) => p.id !== id),
    });
  };

  const handlePlayerChange = (id: string, patch: Partial<CompetitivePlayerSeed>) => {
    update({
      players: state.players.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const handleGenerateDraft = () => {
    const result = controller.generateCompetitiveDraft({
      players: state.players,
      ridersPerTeam: state.ridersPerTeam,
      poolKind: state.poolKind,
      balanceMode: state.balanceMode,
      terrainFocus: state.terrainFocus,
      allowDuplicates: state.allowDuplicates,
    });
    update({
      draftResult: result,
      snakeClaimedBy: {},
    });
  };

  const handlePickRandomStage = () => {
    const picked = controller.pickCompetitiveStage(state.terrainFocus);
    const meteo = controller.rollCompetitiveMeteo(picked.id, state.useOskMeteo);
    update({
      selectedStageId: picked.id,
      stageMeteo: meteo,
    });
  };

  const handleRollMeteo = () => {
    const meteo = controller.rollCompetitiveMeteo(state.selectedStageId, state.useOskMeteo);
    update({ stageMeteo: meteo });
  };

  const handleAdjustScore = (
    playerId: string,
    field: keyof LivePlayerScore,
    delta: number,
  ) => {
    const current = state.scores[playerId] ?? EMPTY_SCORE;
    const nextVal = Math.max(0, current[field] + delta);
    update({
      scores: {
        ...state.scores,
        [playerId]: {
          ...current,
          [field]: nextVal,
        },
      },
    });
  };

  const handleNextTurn = () => {
    update({ turn: state.turn + 1, phaseStep: 1 });
  };

  const handleResetMatch = () => {
    update({
      turn: 1,
      phaseStep: 1,
      scores: {},
    });
  };

  // Snake draft: calcula de quem é a vez de escolher no pool
  const snakeOrder = useMemo(() => {
    if (!state.draftResult || state.draftResult.balanceMode !== 'SNAKE_DRAFT_POOL') return [];
    const sorted = [...state.draftResult.teams].sort(
      (a, b) => a.draftPickOrder - b.draftPickOrder,
    );
    const seq: typeof sorted = [];
    for (let round = 0; round < state.draftResult.ridersPerTeam; round += 1) {
      const roundList = round % 2 === 0 ? sorted : [...sorted].reverse();
      seq.push(...roundList);
    }
    return seq;
  }, [state.draftResult]);

  const snakeClaimsCount = Object.keys(state.snakeClaimedBy).length;
  const currentSnakePicker = snakeOrder[snakeClaimsCount] ?? null;

  const handleToggleSnakeClaim = (poolKey: string) => {
    if (state.snakeClaimedBy[poolKey]) {
      const next = { ...state.snakeClaimedBy };
      delete next[poolKey];
      update({ snakeClaimedBy: next });
      return;
    }
    if (!currentSnakePicker) return;
    update({
      snakeClaimedBy: {
        ...state.snakeClaimedBy,
        [poolKey]: currentSnakePicker.playerId,
      },
    });
  };

  // Líderes do placar competitivo ao vivo
  const sprintLeader = [...state.players]
    .map((p) => ({ p, pts: (state.scores[p.id] ?? EMPTY_SCORE).sprint }))
    .filter((x) => x.pts > 0)
    .sort((a, b) => b.pts - a.pts)[0];

  const komLeader = [...state.players]
    .map((p) => ({ p, pts: (state.scores[p.id] ?? EMPTY_SCORE).kom }))
    .filter((x) => x.pts > 0)
    .sort((a, b) => b.pts - a.pts)[0];

  const overallLeader = [...state.players]
    .map((p) => {
      const s = state.scores[p.id] ?? EMPTY_SCORE;
      return { p, pts: s.finish + s.sprint + s.kom };
    })
    .filter((x) => x.pts > 0)
    .sort((a, b) => b.pts - a.pts)[0];

  return (
    <div className="space-y-4">
      {/* =================================================================== */}
      {/* 1. SORTEADOR BALANCEADO DE CICLISTAS FORA DO PADRÃO (2–6 JOGADORES) */}
      {/* =================================================================== */}
      <section className="fr-panel rounded-2xl overflow-hidden">
        <div className="fr-ribbon px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-amber-300" />
            <h2 className="text-sm font-bold">
              Modo Competitivo — Sorteador Balanceado de Ciclistas (2–6 Jogadores)
            </h2>
          </div>
          <span className="text-[11px] text-[#fde68a] normal-case tracking-normal font-sans">
            Equilibra energia, subida e sprint entre times fora do padrão
          </span>
        </div>

        <div className="p-4 space-y-4">
          {/* Lista de Jogadores (2–6) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold fr-text-ink">
                <Users className="h-4 w-4 text-[#9b1b1b]" />
                <span>Jogadores na Mesa ({state.players.length}/6)</span>
              </div>
              <button
                type="button"
                disabled={state.players.length >= 6}
                onClick={handleAddPlayer}
                className="fr-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar Jogador
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {state.players.map((player) => (
                <div
                  key={player.id}
                  className="fr-panel-alt rounded-xl p-2.5 space-y-2 border-l-4"
                  style={{ borderLeftColor: player.colorHex }}
                >
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={player.name}
                      onChange={(e) => handlePlayerChange(player.id, { name: e.target.value })}
                      className="flex-1 min-w-0 rounded-lg fr-inset px-2 py-1 text-xs font-bold outline-none focus:border-[#9b1b1b]"
                    />
                    {state.players.length > 2 && (
                      <button
                        type="button"
                        title="Remover jogador"
                        onClick={() => handleRemovePlayer(player.id)}
                        className="rounded-lg fr-inset p-1.5 fr-text-muted hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {RIDER_COLOR_PRESETS.slice(0, 8).map((preset) => {
                      const active = player.colorHex.toLowerCase() === preset.hex.toLowerCase();
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          title={preset.name}
                          onClick={() => handlePlayerChange(player.id, { colorHex: preset.hex })}
                          style={{ backgroundColor: preset.hex }}
                          className={`h-4 w-4 rounded-full border transition ${
                            active
                              ? 'ring-2 ring-amber-400 border-white scale-110'
                              : 'border-black/40 opacity-80 hover:opacity-100'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Parâmetros do Sorteio Balanceado */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="font-bold fr-text-muted uppercase text-[10px]">
                Ciclistas por Time
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {([2, 3] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => update({ ridersPerTeam: n })}
                    className={`rounded-lg py-1.5 font-bold transition ${
                      state.ridersPerTeam === n ? 'fr-btn-primary' : 'fr-btn-secondary'
                    }`}
                  >
                    {n} Ciclistas
                  </button>
                ))}
              </div>
            </label>

            <label className="space-y-1">
              <span className="font-bold fr-text-muted uppercase text-[10px]">
                Pool de Ciclistas
              </span>
              <select
                value={state.poolKind}
                onChange={(e) => update({ poolKind: e.target.value as CompetitivePoolKind })}
                className="w-full rounded-lg fr-inset px-2.5 py-1.5 text-xs font-bold"
              >
                <option value="GRAND_TOUR_SPECIALISTS">Especialistas Grand Tour (12)</option>
                <option value="ASYMMETRIC_PROFILES">Perfis Assimétricos OSK</option>
                <option value="HYBRID_ALL">Híbrido Completo (Todos)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold fr-text-muted uppercase text-[10px]">
                Modo de Balanceamento
              </span>
              <select
                value={state.balanceMode}
                onChange={(e) =>
                  update({ balanceMode: e.target.value as CompetitiveBalanceMode })
                }
                className="w-full rounded-lg fr-inset px-2.5 py-1.5 text-xs font-bold"
              >
                <option value="BALANCED_ASYMMETRIC">Assimétrico Equilibrado (Rec.)</option>
                <option value="MIRROR_NONSTANDARD">Espelho Fora do Padrão (Δ = 0)</option>
                <option value="SNAKE_DRAFT_POOL">Pool p/ Snake Draft na Mesa</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold fr-text-muted uppercase text-[10px]">
                Foco de Terreno
              </span>
              <select
                value={state.terrainFocus}
                onChange={(e) =>
                  update({ terrainFocus: e.target.value as CompetitiveTerrainFocus })
                }
                className="w-full rounded-lg fr-inset px-2.5 py-1.5 text-xs font-bold"
              >
                <option value="BALANCED">Equilibrado (Geral)</option>
                <option value="FLAT">Plano (Flat · Sprints)</option>
                <option value="HILLY">Colinas (Hilly)</option>
                <option value="MOUNTAIN">Montanha (Mountain)</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-2 text-xs fr-text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={state.allowDuplicates}
                onChange={(e) => update({ allowDuplicates: e.target.checked })}
                className="accent-red-600"
              />
              <span>Permitir arquétipos repetidos entre jogadores</span>
            </label>

            <button
              type="button"
              onClick={handleGenerateDraft}
              className="fr-font-display fr-btn-gold w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold uppercase tracking-wide transition"
            >
              <Shuffle className="h-4 w-4" />
              Sortear Times Balanceados
            </button>
          </div>

          {/* Resultado do Sorteio Balanceado */}
          {state.draftResult && (
            <div className="space-y-3 pt-2 border-t border-zinc-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase ${
                      state.draftResult.fairnessLabel === 'EXCELENTE'
                        ? 'bg-emerald-700 text-white'
                        : state.draftResult.fairnessLabel === 'BOM'
                          ? 'bg-amber-600 text-white'
                          : 'bg-sky-700 text-white'
                    }`}
                  >
                    Equilíbrio {state.draftResult.fairnessLabel}
                  </span>
                  {state.draftResult.balanceMode !== 'SNAKE_DRAFT_POOL' && (
                    <span className="font-mono font-bold fr-text-secondary">
                      Diferença máx. de força: Δ {state.draftResult.maxPowerSpread.toFixed(1)} pts
                    </span>
                  )}
                </div>

                {/* Ordem sorteada de escolha do grid de largada */}
                <div className="flex flex-wrap items-center gap-1 text-[11px]">
                  <span className="font-bold fr-text-muted">Ordem Grid / Draft:</span>
                  {[...state.draftResult.teams]
                    .sort((a, b) => a.draftPickOrder - b.draftPickOrder)
                    .map((t) => {
                      const lightText = !isLightRiderColor(t.colorHex);
                      return (
                        <span
                          key={t.playerId}
                          style={{ backgroundColor: t.colorHex }}
                          className={`rounded-md px-1.5 py-0.5 font-bold border border-black/40 ${
                            lightText ? 'text-white' : 'text-zinc-950'
                          }`}
                        >
                          {t.draftPickOrder}º {t.playerName}
                        </span>
                      );
                    })}
                </div>
              </div>

              {/* Modo SNAKE DRAFT POOL */}
              {state.draftResult.balanceMode === 'SNAKE_DRAFT_POOL' ? (
                <div className="space-y-2.5">
                  <div className="rounded-xl fr-inset px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                    {currentSnakePicker ? (
                      <span>
                        Vez de escolher ({snakeClaimsCount + 1}/{snakeOrder.length}):{' '}
                        <strong className="fr-text-ink">{currentSnakePicker.playerName}</strong> —
                        toque em uma ficha abaixo!
                      </span>
                    ) : (
                      <span className="font-bold text-emerald-400">
                        ✅ Snake Draft completo! Todos os jogadores montaram seus times.
                      </span>
                    )}
                    {snakeClaimsCount > 0 && (
                      <button
                        type="button"
                        onClick={() => update({ snakeClaimedBy: {} })}
                        className="text-[11px] underline fr-text-muted hover:fr-text-ink"
                      >
                        Limpar escolhas
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {state.draftResult.draftPool.map((opt, idx) => {
                      const poolKey = `${opt.id}-${idx}`;
                      const claimedById = state.snakeClaimedBy[poolKey];
                      const owner = state.draftResult!.teams.find(
                        (t) => t.playerId === claimedById,
                      );
                      const ownerLight = owner ? !isLightRiderColor(owner.colorHex) : true;
                      return (
                        <button
                          key={poolKey}
                          type="button"
                          onClick={() => handleToggleSnakeClaim(poolKey)}
                          className={`rounded-xl border-2 p-2.5 text-left space-y-1 transition ${
                            owner
                              ? 'fr-panel border-amber-500 opacity-90'
                              : 'fr-panel-alt hover:border-[#9b1b1b]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <RiderSilhouetteIcon
                                riderClass={opt.profile}
                                accentHex={owner?.colorHex ?? '#9b1b1b'}
                                className="h-5 w-6 shrink-0"
                              />
                              <span className="text-xs font-extrabold fr-text-ink truncate">
                                {opt.displayName}
                              </span>
                            </div>
                            {owner ? (
                              <span
                                style={{ backgroundColor: owner.colorHex }}
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                                  ownerLight ? 'text-white' : 'text-zinc-950'
                                }`}
                              >
                                {owner.playerName}
                              </span>
                            ) : (
                              <span className="font-mono text-[10px] font-bold text-amber-400">
                                {opt.powerScore} pts
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] font-mono fr-text-secondary">
                            {opt.cardValuesSummary}
                          </p>
                          {opt.swapInstruction && (
                            <p className="text-[10px] fr-text-muted">{opt.swapInstruction}</p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Modos ASSIMÉTRICO EQUILIBRADO & ESPELHO FORA DO PADRÃO */
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {state.draftResult.teams.map((team) => {
                    const lightText = !isLightRiderColor(team.colorHex);
                    return (
                      <div
                        key={team.playerId}
                        className="fr-panel-alt rounded-xl p-3 space-y-2 border-l-4"
                        style={{ borderLeftColor: team.colorHex }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              style={{ backgroundColor: team.colorHex }}
                              className={`fr-font-display px-2 py-0.5 rounded-md text-xs font-bold border border-black/40 ${
                                lightText ? 'text-white' : 'text-zinc-950'
                              }`}
                            >
                              {team.draftPickOrder}º
                            </span>
                            <span className="text-sm font-extrabold fr-text-ink">
                              {team.playerName}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] font-mono font-bold">
                            <span className="rounded fr-inset px-1.5 py-0.5 text-amber-400">
                              Força {team.teamPowerScore.toFixed(1)}
                            </span>
                            <span className="rounded fr-inset px-1.5 py-0.5 fr-text-secondary">
                              Σ {team.teamEnergy}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          {team.riders.map((r, rIdx) => (
                            <div
                              key={`${team.playerId}-${r.id}-${rIdx}`}
                              className="rounded-lg fr-panel p-2 space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <RiderSilhouetteIcon
                                    riderClass={r.profile}
                                    accentHex={team.colorHex}
                                    className="h-5 w-7 shrink-0"
                                  />
                                  <span className="text-xs font-extrabold fr-text-ink truncate">
                                    {r.displayName}
                                  </span>
                                </div>
                                <span className="text-[10px] font-mono fr-text-muted shrink-0">
                                  E:{r.totalEnergy} · Sub:{r.ascentRating} · Spr:{r.sprintRating}
                                </span>
                              </div>
                              <p className="text-[10px] font-mono fr-text-secondary">
                                Cartas: <strong>{r.cardValuesSummary}</strong>
                              </p>
                              {r.swapInstruction && (
                                <p className="text-[10px] fr-text-muted">🔧 {r.swapInstruction}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* =================================================================== */}
      {/* 2. HELPER DE ETAPA & MÉTÉO PARA A MESA COMPETITIVA                  */}
      {/* =================================================================== */}
      <section className="fr-panel rounded-2xl overflow-hidden">
        <div className="fr-ribbon px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CloudSun className="h-4 w-4 text-amber-300" />
            <h2 className="text-sm font-bold">Helper de Etapa &amp; Météo na Mesa</h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handlePickRandomStage}
              className="inline-flex items-center gap-1 rounded bg-amber-300 hover:bg-amber-200 text-[#1e1712] px-2.5 py-0.5 text-[11px] font-black normal-case tracking-normal font-sans"
            >
              <Dices className="h-3.5 w-3.5" />
              Sortear Etapa ({state.terrainFocus === 'BALANCED' ? 'Qualquer' : state.terrainFocus})
            </button>
            <button
              type="button"
              onClick={handleRollMeteo}
              className="inline-flex items-center gap-1 rounded bg-sky-300 hover:bg-sky-200 text-[#082f49] px-2.5 py-0.5 text-[11px] font-black normal-case tracking-normal font-sans"
            >
              <CloudSun className="h-3.5 w-3.5" />
              Sortear Météo
            </button>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end text-xs">
            <label className="sm:col-span-2 space-y-1">
              <span className="font-bold fr-text-muted uppercase text-[10px]">
                Etapa Selecionada (195 disponíveis)
              </span>
              <select
                value={state.selectedStageId}
                onChange={(e) =>
                  update({ selectedStageId: e.target.value, stageMeteo: null })
                }
                className="w-full rounded-lg fr-inset px-2.5 py-2 text-xs font-bold"
              >
                {catalogs.map((cat) => (
                  <optgroup key={cat.id} label={cat.name}>
                    {cat.stages.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} ({st.subtitle})
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-2 rounded-lg fr-inset px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={state.useOskMeteo}
                onChange={(e) => update({ useOskMeteo: e.target.checked })}
                className="accent-red-600"
              />
              <span className="font-semibold">Usar Météo 2d6 OSK (incl. Fog)</span>
            </label>
          </div>

          {compiledStage && selectedStageBlueprint && (
            <div className="rounded-xl fr-panel-alt p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold fr-text-ink">
                    {selectedStageBlueprint.name}
                  </p>
                  <p className="text-[11px] fr-text-muted">
                    {STAGE_CLASS_LABELS[compiledStage.classification]} ·{' '}
                    {compiledStage.stats.totalRaceSquares} casas
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1 rounded fr-inset px-2 py-0.5">
                    <TerrainBadgeIcon terrain="ASCENT" className="h-3.5 w-3.5" />
                    {compiledStage.stats.ascent}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded fr-inset px-2 py-0.5">
                    <TerrainBadgeIcon terrain="DESCENT" className="h-3.5 w-3.5" />
                    {compiledStage.stats.descent}
                  </span>
                  {compiledStage.stats.supply > 0 && (
                    <span className="inline-flex items-center gap-1 rounded fr-inset px-2 py-0.5">
                      <TerrainBadgeIcon terrain="SUPPLY" className="h-3.5 w-3.5" />
                      {compiledStage.stats.supply}
                    </span>
                  )}
                  {compiledStage.stats.cobblestones > 0 && (
                    <span className="inline-flex items-center gap-1 rounded fr-inset px-2 py-0.5">
                      <TerrainBadgeIcon terrain="COBBLESTONES" className="h-3.5 w-3.5" />
                      {compiledStage.stats.cobblestones}
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-lg fr-inset px-2.5 py-1.5 text-xs font-mono font-bold overflow-x-auto">
                <span className="fr-text-muted mr-2 font-sans text-[10px] uppercase">
                  Setup Tiles:
                </span>
                {selectedStageBlueprint.setupTokens.join(' ')}
              </div>

              {state.stageMeteo && state.stageMeteo.stageId === state.selectedStageId && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 font-bold">
                      <WeatherBadgeIcon weather={state.stageMeteo.weather} className="h-4 w-4" />
                      Clima: {WEATHER_LABELS[state.stageMeteo.weather].name}
                    </span>
                    <span className="text-[11px] fr-text-muted">
                      ({WEATHER_LABELS[state.stageMeteo.weather].summary})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {state.stageMeteo.straightTokens.length === 0 ? (
                      <span className="text-xs fr-text-muted">
                        Nenhum token especial nas retas (Tempo Bom em toda a pista!).
                      </span>
                    ) : (
                      state.stageMeteo.straightTokens.map((entry) => (
                        <span
                          key={entry.tileIndex}
                          title={METEO_TOKEN_LABELS[entry.token]}
                          className="inline-flex items-center gap-1 rounded-lg fr-panel px-2 py-1 text-xs font-bold"
                        >
                          <MeteoTokenIcon token={entry.token} className="h-4 w-4 shrink-0" />
                          <span>
                            Reta <code>{entry.tileCode}</code>: {entry.token}
                          </span>
                        </span>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* =================================================================== */}
      {/* 3. PAINEL AO VIVO DE TURNO, FASES & PLACAR COMPETITIVO              */}
      {/* =================================================================== */}
      <section className="fr-panel rounded-2xl overflow-hidden">
        <div className="fr-ribbon px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-amber-300" />
            <h2 className="text-sm font-bold">
              Painel de Mesa ao Vivo — Turno {state.turn}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleNextTurn}
              className="inline-flex items-center gap-1 rounded bg-amber-300 hover:bg-amber-200 text-[#1e1712] px-2.5 py-0.5 text-[11px] font-black normal-case tracking-normal font-sans"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Próximo Turno ({state.turn + 1})
            </button>
            <button
              type="button"
              onClick={handleResetMatch}
              title="Zerar turnos e placar da partida competitiva"
              className="inline-flex items-center gap-1 rounded bg-black/25 hover:bg-black/45 px-2 py-0.5 text-[11px] font-bold text-[#fdf8ef] normal-case tracking-normal font-sans"
            >
              <RotateCcw className="h-3 w-3" />
              Zerar
            </button>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {/* Checklist das 3 Fases do Turno */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                {
                  step: 1 as const,
                  title: '1. Fase de Energia',
                  desc: 'Todos compram 4 cartas (Tailwind 5 / Headwind 3), escolhem 1 fechada por ciclista e devolvem o resto ao fundo.',
                },
                {
                  step: 2 as const,
                  title: '2. Fase de Movimento',
                  desc: 'Revelam simultaneamente e movem da FRENTE para TRÁS, da DIREITA (linha dupla) para ESQUERDA.',
                },
                {
                  step: 3 as const,
                  title: '3. Fim: Vácuo & Exhaustion',
                  desc: 'Aplique Slipstreaming (trás→frente, exceto Subida/Pavé/Crosswind/Caído) e dê 1 Exhaustion a quem ficou sem ninguém à frente.',
                },
              ] as const
            ).map((phase) => {
              const active = state.phaseStep === phase.step;
              return (
                <button
                  key={phase.step}
                  type="button"
                  onClick={() => update({ phaseStep: phase.step })}
                  className={`rounded-xl border-2 p-2.5 text-left transition space-y-1 ${
                    active
                      ? 'fr-panel border-[#9b1b1b] ring-1 ring-amber-500'
                      : 'fr-panel-alt opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="fr-font-display text-xs font-bold uppercase fr-text-ink">
                      {phase.title}
                    </span>
                    {phase.step === 3 && <SlipstreamIcon className="h-4 w-4 text-sky-500" />}
                  </div>
                  <p className="text-[11px] fr-text-muted leading-snug">{phase.desc}</p>
                </button>
              );
            })}
          </div>

          {/* Mini Resumo de Camisas Competitivas */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="rounded-xl border border-yellow-600/45 bg-yellow-950/20 p-2.5 flex items-center gap-2.5">
              <JerseyIcon variant="YELLOW" className="h-7 w-7 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase text-yellow-400">Líder Pontos</p>
                <p className="text-xs font-extrabold fr-text-ink truncate">
                  {overallLeader ? `${overallLeader.p.name} (${overallLeader.pts} pts)` : '—'}
                </p>
              </div>
            </div>
            <div className="rounded-xl border border-emerald-600/45 bg-emerald-950/20 p-2.5 flex items-center gap-2.5">
              <JerseyIcon variant="GREEN" className="h-7 w-7 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase text-emerald-400">Sprint (Verde)</p>
                <p className="text-xs font-extrabold fr-text-ink truncate">
                  {sprintLeader ? `${sprintLeader.p.name} (${sprintLeader.pts} pts)` : '—'}
                </p>
              </div>
            </div>
            <div className="rounded-xl border border-red-600/45 bg-red-950/20 p-2.5 flex items-center gap-2.5">
              <JerseyIcon variant="KOM" className="h-7 w-7 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase text-red-400">Montanha (KOM)</p>
                <p className="text-xs font-extrabold fr-text-ink truncate">
                  {komLeader ? `${komLeader.p.name} (${komLeader.pts} pts)` : '—'}
                </p>
              </div>
            </div>
          </div>

          {/* Placar Interativo por Jogador */}
          <div className="space-y-2">
            {state.players.map((p) => {
              const sc = state.scores[p.id] ?? EMPTY_SCORE;
              const total = sc.finish + sc.sprint + sc.kom;
              return (
                <div
                  key={p.id}
                  className="fr-panel-alt rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 border-l-4"
                  style={{ borderLeftColor: p.colorHex }}
                >
                  <div className="flex items-center gap-2 min-w-[120px]">
                    <span
                      style={{ backgroundColor: p.colorHex }}
                      className="h-3.5 w-3.5 rounded-full border border-black/40 shrink-0"
                    />
                    <span className="text-xs font-extrabold fr-text-ink">{p.name}</span>
                    <span className="rounded fr-inset px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-400">
                      {total} pts
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    {(
                      [
                        { key: 'finish' as const, label: 'Chegada', color: 'text-yellow-400' },
                        { key: 'sprint' as const, label: 'Sprint', color: 'text-emerald-400' },
                        { key: 'kom' as const, label: 'KOM', color: 'text-red-400' },
                        { key: 'exhaustion' as const, label: 'Exh', color: 'text-red-300' },
                      ] as const
                    ).map((col) => (
                      <div
                        key={col.key}
                        className="inline-flex items-center gap-1 rounded-lg fr-inset px-1.5 py-0.5"
                      >
                        {col.key === 'exhaustion' && <ExhaustionIcon className="h-3.5 w-3.5" />}
                        <span className={`font-bold ${col.color}`}>{col.label}</span>
                        <button
                          type="button"
                          onClick={() => handleAdjustScore(p.id, col.key, -1)}
                          className="rounded fr-panel p-0.5 hover:border-[#9b1b1b]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-4 text-center font-mono font-bold fr-text-ink">
                          {sc[col.key]}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAdjustScore(p.id, col.key, 1)}
                          className="rounded fr-panel p-0.5 hover:border-[#9b1b1b]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
