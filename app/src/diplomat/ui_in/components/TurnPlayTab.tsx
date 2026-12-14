import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Flame,
  Play,
  RefreshCw,
  SkipForward,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  GRAND_TOUR_TRAIT_DETAILS,
  isLightRiderColor,
  METEO_TOKEN_LABELS,
  PROFILE_LABELS,
  SPECIALIST_DETAILS,
  TERRAIN_LABELS,
} from '../../../adapters/race_adapter';
import type { StageController } from '../../../controllers/stage_controller';
import type { PlayerCardInput, RiderState, StageRaceState } from '../../../models/race';
import type { TourChampionship } from '../../../models/tour';
import {
  ExhaustionIcon,
  MeteoTokenIcon,
  RiderSilhouetteIcon,
  SlipstreamIcon,
  TerrainBadgeIcon,
} from './CyclingIcons';
import { EnergyCardButton } from './EnergyCardButton';
import { StartGridEditor } from './StartGridEditor';

interface TurnPlayTabProps {
  readonly controller: StageController;
  readonly race: StageRaceState;
  readonly championship: TourChampionship | null;
  readonly onRaceUpdated: (next: StageRaceState) => void;
  readonly onCompleteChampionshipStage: () => void;
}

interface CardChoiceOption {
  readonly key: string;
  readonly label: string;
  readonly value: number;
  readonly isExhaustion?: boolean;
  readonly isRedAscent?: boolean;
  readonly ascentBonus?: 0 | 1;
  readonly isStrongDescent?: boolean;
}

function getQuickCardOptions(rider: RiderState): readonly CardChoiceOption[] {
  const exh: CardChoiceOption = { key: 'exh', label: '2', value: 2, isExhaustion: true };
  let base: CardChoiceOption[];
  switch (rider.profile) {
    case 'SPRINTEUR':
      base = [
        exh,
        { key: '2', label: '2', value: 2 },
        { key: '3', label: '3', value: 3 },
        { key: '4', label: '4', value: 4 },
        { key: '5', label: '5', value: 5 },
        { key: '9', label: '9', value: 9 },
        { key: '10', label: '10', value: 10 },
        { key: '11', label: '11', value: 11 },
      ];
      break;
    case 'GRIMPEUR':
      base = [
        exh,
        { key: '2', label: '2', value: 2 },
        { key: '3', label: '3', value: 3 },
        { key: '5', label: '5', value: 5 },
        { key: '6r', label: '6▲', value: 6, isRedAscent: true },
        { key: '7r', label: '7▲', value: 7, isRedAscent: true },
        { key: '6p', label: '6+', value: 6, isRedAscent: true, ascentBonus: 1 },
        { key: '7p', label: '7+', value: 7, isRedAscent: true, ascentBonus: 1 },
      ];
      break;
    case 'ROULEUR':
      base = [
        exh,
        { key: '3', label: '3', value: 3 },
        { key: '4', label: '4', value: 4 },
        { key: '5', label: '5', value: 5 },
        { key: '6', label: '6', value: 6 },
        { key: '7', label: '7', value: 7 },
        { key: '8', label: '8', value: 8 },
      ];
      break;
    default:
      base = [
        exh,
        { key: '2', label: '2', value: 2 },
        { key: '3', label: '3', value: 3 },
        { key: '4', label: '4', value: 4 },
        { key: '5', label: '5', value: 5 },
        { key: '6r', label: '6▲', value: 6, isRedAscent: true },
        { key: '7r', label: '7▲', value: 7, isRedAscent: true },
        { key: '8', label: '8', value: 8 },
        { key: '9', label: '9', value: 9 },
      ];
      break;
  }

  const addIfMissing = (opt: CardChoiceOption) => {
    if (!base.some((c) => c.key === opt.key)) {
      base.push(opt);
    }
  };

  // Adiciona cartas especiais conforme o Especialista escolhido para o jogador
  if (rider.specialist === 'SPRINTEUR_DESCENDEUR') {
    addIfMissing({ key: '3d7', label: '3[7▼]', value: 3, isStrongDescent: true });
  } else if (rider.specialist === 'ROULEUR_GRIMPEUR') {
    addIfMissing({ key: '6p', label: '6+', value: 6, isRedAscent: true, ascentBonus: 1 });
    addIfMissing({ key: '7p', label: '7+', value: 7, isRedAscent: true, ascentBonus: 1 });
  } else if (
    rider.specialist === 'ROULEUR_BAROUDEUR' ||
    rider.specialist === 'ROULEUR_PUNCHEUR' ||
    rider.specialist === 'SPRINTEUR_MOUNTAINEER'
  ) {
    addIfMissing({ key: '6r', label: '6▲', value: 6, isRedAscent: true });
    addIfMissing({ key: '7r', label: '7▲', value: 7, isRedAscent: true });
    addIfMissing({ key: '8', label: '8', value: 8 });
  } else if (rider.specialist === 'SPRINTEUR_POLYVALENT' || rider.specialist === 'SPRINTEUR_FLAHUTE') {
    addIfMissing({ key: '6', label: '6', value: 6 });
  }

  return base;
}

function mapTerrainToBadge(
  terrain: string,
): 'ASCENT' | 'DESCENT' | 'SUPPLY' | 'COBBLESTONES' | 'FLAT' {
  if (
    terrain === 'ASCENT' ||
    terrain === 'DESCENT' ||
    terrain === 'SUPPLY' ||
    terrain === 'COBBLESTONES'
  ) {
    return terrain;
  }
  return 'FLAT';
}

export function TurnPlayTab({
  controller,
  race,
  championship,
  onRaceUpdated,
  onCompleteChampionshipStage,
}: TurnPlayTabProps) {
  const humanRiders = useMemo(() => race.riders.filter((r) => r.isHuman), [race.riders]);
  const activeHumanRiders = useMemo(() => humanRiders.filter((r) => !r.finished), [humanRiders]);

  const [selectedByRider, setSelectedByRider] = useState<Record<string, CardChoiceOption>>({});
  const [baRiderId, setBaRiderId] = useState<string>(humanRiders[0]?.id ?? '');
  const [baCard1, setBaCard1] = useState<number>(5);
  const [baCard2, setBaCard2] = useState<number>(6);

  if (race.phase === 'GRID_SETUP') {
    return (
      <StartGridEditor
        controller={controller}
        race={race}
        championship={championship}
        onRaceUpdated={onRaceUpdated}
      />
    );
  }

  const handleSelectCard = (riderId: string, option: CardChoiceOption) => {
    setSelectedByRider((prev) => ({ ...prev, [riderId]: option }));
  };

  const allHumanSelected = activeHumanRiders.every((r) => selectedByRider[r.id] !== undefined);

  const handleResolveMovement = async () => {
    if (!allHumanSelected) return;
    const inputs: PlayerCardInput[] = activeHumanRiders.map((r) => {
      const opt = selectedByRider[r.id]!;
      return {
        riderId: r.id,
        cardValue: opt.value,
        ...(opt.isExhaustion ? { isExhaustion: true } : {}),
        ...(opt.isRedAscent ? { isRedAscent: true } : {}),
        ...(opt.ascentBonus ? { ascentBonus: opt.ascentBonus } : {}),
        ...(opt.isStrongDescent ? { isStrongDescent: true } : {}),
      };
    });
    const next = await controller.playMovementPhase(race, inputs);
    setSelectedByRider({});
    onRaceUpdated(next);
  };

  const handleApplySlipstream = async () => {
    const next = await controller.applySlipstreamPhase(race);
    onRaceUpdated(next);
  };

  const handleRunBreakaway = async () => {
    const targetId = baRiderId || humanRiders[0]?.id;
    const next = await controller.runBreakaway(
      race,
      targetId ? { riderId: targetId, firstCard: baCard1, secondCard: baCard2 } : null,
    );
    onRaceUpdated(next);
  };

  const handleSkipBreakaway = async () => {
    const next = await controller.skipBreakaway(race);
    onRaceUpdated(next);
  };

  const handleLongRaceRefresh = async () => {
    const next = await controller.triggerLongRaceRefresh(race);
    onRaceUpdated(next);
  };

  const hasRefreshCheckpoint = race.track.checkpoints.some((c) => c.kind === 'REFRESH');
  const refreshCount = race.refreshesApplied ?? 0;

  return (
    <div className="space-y-4">
      {/* FASE DE BREAKAWAY (OSK com tile 2) */}
      {race.phase === 'BREAKAWAY' && (
        <section className="fr-panel rounded-2xl overflow-hidden">
          <div className="fr-ribbon px-4 py-2 flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-300" />
            <h2 className="text-sm font-bold">Leilão de Breakaway (Tile 2 · OSK)</h2>
          </div>

          <div className="p-4 space-y-3">
            <p className="text-xs fr-text-secondary">
              Escolha 1 ciclista do seu time para tentar a fuga e informe as 2 cartas físicas do seu
              lance. Todos os bots (exceto Peloton) dão lance automático até 11 (Baroudeur soma +1).
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label className="space-y-1 text-xs">
                <span className="fr-text-muted font-semibold">Seu Ciclista</span>
                <select
                  value={baRiderId || humanRiders[0]?.id || ''}
                  onChange={(e) => setBaRiderId(e.target.value)}
                  className="w-full rounded-xl fr-inset px-3 py-2 text-sm font-semibold"
                >
                  {humanRiders.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({PROFILE_LABELS[r.profile]})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="fr-text-muted font-semibold">1ª Carta (Rodada 1)</span>
                <input
                  type="number"
                  min={2}
                  max={11}
                  value={baCard1}
                  onChange={(e) => setBaCard1(Number(e.target.value))}
                  className="w-full rounded-xl fr-inset px-3 py-2 text-sm font-bold"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="fr-text-muted font-semibold">2ª Carta (Rodada 2)</span>
                <input
                  type="number"
                  min={2}
                  max={11}
                  value={baCard2}
                  onChange={(e) => setBaCard2(Number(e.target.value))}
                  className="w-full rounded-xl fr-inset px-3 py-2 text-sm font-bold"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => void handleRunBreakaway()}
                className="fr-font-display fr-btn-gold inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wide transition"
              >
                <Zap className="h-4 w-4" />
                Resolver Leilão (Total: {baCard1 + baCard2})
              </button>
              <button
                type="button"
                onClick={() => void handleSkipBreakaway()}
                className="fr-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
              >
                <SkipForward className="h-3.5 w-3.5" />
                Pular Breakaway e Largar
              </button>
            </div>
          </div>
        </section>
      )}

      {/* RESUMO DO BREAKAWAY */}
      {race.breakawaySummary.length > 0 && race.turn === 0 && (
        <section className="fr-panel rounded-2xl p-3.5 space-y-2">
          <h3 className="fr-font-display text-xs font-bold uppercase tracking-wider text-amber-400">
            Resultado do Leilão de Breakaway
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
            {race.breakawaySummary.map((b) => (
              <div
                key={b.riderId}
                className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 ${
                  b.wonBreakaway
                    ? 'border-amber-500 bg-amber-950/40 text-amber-100 font-bold'
                    : 'fr-inset fr-text-muted'
                }`}
              >
                <span>
                  {b.wonBreakaway ? '★ ' : ''}
                  {b.riderName}
                </span>
                <span className="font-mono">
                  {b.firstCard} + {b.secondCard}
                  {b.baroudeurBonus > 0 ? ' +1' : ''} = <strong>{b.totalBid}</strong>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ETAPA FINALIZADA (ou encerrar etapa no Campeonato após alguém cruzar a meta) */}
      {(race.phase === 'FINISHED' ||
        (championship && race.riders.some((r) => !r.isGruppetto && r.finished))) && (
        <section className="rounded-2xl border-2 border-emerald-700 bg-emerald-950/35 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
            <div>
              <h2 className="fr-font-display text-base font-bold text-emerald-200 uppercase">
                {race.phase === 'FINISHED'
                  ? 'Etapa Concluída!'
                  : 'Primeiros ciclistas cruzaram a meta'}
              </h2>
              <p className="text-xs text-emerald-200/90">
                {race.phase === 'FINISHED'
                  ? `Todos os ciclistas cruzaram a linha de chegada em ${race.turn} turnos.`
                  : 'Continue jogando os turnos finais até todos cruzarem, ou feche a etapa agora para contabilizar a GC.'}
              </p>
            </div>
          </div>

          {championship && (
            <button
              type="button"
              onClick={onCompleteChampionshipStage}
              className="fr-font-display fr-btn-gold inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wide transition"
            >
              Fechar Etapa {championship.currentStageIndex + 1}, Somar GC &amp; Próxima Etapa
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </section>
      )}

      {/* FASE 2 DO TURNO: VÁCUO (SLIPSTREAMING) + EXHAUSTION + PONTOS */}
      {race.phase === 'SLIPSTREAM' && (
        <section className="fr-panel rounded-2xl overflow-hidden border-2 border-sky-600">
          <div className="bg-gradient-to-r from-[#0c4a6e] to-[#075985] text-[#f0f9ff] px-4 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlipstreamIcon className="h-5 w-5 text-sky-200" />
              <h2 className="fr-font-display text-sm font-bold uppercase tracking-wider">
                Turno {race.turn} · Passo 2 de 2 — Fase de Vácuo (Slipstreaming)
              </h2>
            </div>
          </div>

          <div className="p-4 space-y-3">
            <p className="text-xs fr-text-secondary">
              Mova as miniaturas na mesa conforme o guia de <strong>Movimentação</strong> abaixo (se
              precisar corrigir alguma casa, ajuste em <em>Bots &amp; Placar</em>) e depois clique
              para aplicar o <strong>Vácuo + Checkpoints + Exhaustion</strong>.
            </p>

            <button
              type="button"
              onClick={() => void handleApplySlipstream()}
              className="fr-font-display w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] border-2 border-[#082f49] py-3 text-sm sm:text-base font-bold uppercase tracking-wider text-white shadow transition"
            >
              <SlipstreamIcon className="h-5 w-5" />
              2. Aplicar Vácuo (Slipstreaming) &amp; Encerrar Turno {race.turn}
            </button>
          </div>
        </section>
      )}

      {/* FASE 1 DO TURNO: PLAYER BOARDS & CARTAS FÍSICAS CLICÁVEIS */}
      {race.phase === 'RACING' && (
        <section className="fr-panel rounded-2xl overflow-hidden">
          <div className="fr-ribbon px-4 py-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold">
              Turno {race.turn + 1} · Passo 1 de 2 — Suas Cartas Físicas (Player Board)
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {hasRefreshCheckpoint && (
                <button
                  type="button"
                  onClick={() => void handleLongRaceRefresh()}
                  title="Long Race Refresh: recompõe decks dos bots até energia 24–25 e ressorteia Météo 2d6"
                  className="inline-flex items-center gap-1 rounded bg-sky-300 hover:bg-sky-200 text-[#082f49] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide transition"
                >
                  <RefreshCw className="h-3 w-3" />
                  Refresh Long Race {refreshCount > 0 ? `(${refreshCount}×)` : ''}
                </button>
              )}
              {race.weather === 'HEATWAVE' && race.mode === 'OSK_SOLO' && (
                <span className="inline-flex items-center gap-1 rounded bg-amber-300 text-[#261812] px-2 py-0.5 text-[10px] font-black uppercase">
                  <Flame className="h-3 w-3" />
                  Heatwave: Exhaustion no TOPO!
                </span>
              )}
            </div>
          </div>

          <div className="p-3.5 sm:p-4 space-y-3.5">
            <p className="text-xs fr-text-muted">
              Escolha suas cartas físicas na mesa e toque nas cartas correspondentes abaixo. Primeiro
              resolvemos apenas a <strong>Movimentação</strong>, depois o <strong>Vácuo</strong>.
            </p>

            <div className="space-y-3">
              {activeHumanRiders.map((rider) => {
                const sq = race.track.squares[rider.squareIndex];
                const racePos = rider.squareIndex - race.track.startLineIndex + 1;
                const token = sq ? race.tileWeatherTokens[sq.tileIndex] : undefined;
                const options = getQuickCardOptions(rider);
                const picked = selectedByRider[rider.id];
                const lightText = !isLightRiderColor(rider.colorHex);
                const specDetail = rider.specialist
                  ? SPECIALIST_DETAILS.find((s) => s.id === rider.specialist)
                  : undefined;
                const traitId = championship?.config.playerTraits?.[rider.id];
                const traitDetail = traitId
                  ? GRAND_TOUR_TRAIT_DETAILS.find((t) => t.id === traitId)
                  : undefined;

                return (
                  <div
                    key={rider.id}
                    className="fr-panel-alt rounded-xl p-3 space-y-2.5 border-l-4"
                    style={{ borderLeftColor: rider.colorHex }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        {/* Silhueta da miniatura na cor do ciclista */}
                        <div className="flex h-10 w-12 items-center justify-center rounded-lg fr-inset border border-black/20">
                          <RiderSilhouetteIcon
                            riderClass={rider.profile}
                            accentHex={rider.colorHex}
                            className="h-7 w-9"
                          />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span
                              style={{ backgroundColor: rider.colorHex }}
                              className={`fr-font-display px-2 py-0.5 text-[11px] font-bold border border-black/40 ${
                                rider.profile === 'SPRINTEUR' ? 'rounded-[3px]' : 'rounded-full'
                              } ${lightText ? 'text-white' : 'text-zinc-950'}`}
                            >
                              {rider.shortCode}
                            </span>
                            <span className="text-sm font-extrabold fr-text-ink">{rider.name}</span>
                            {rider.crashed && (
                              <span className="rounded bg-red-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                CAÍDO (-2)
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] fr-text-muted mt-0.5">
                            <span className="font-mono font-bold">
                              Casa #{racePos} · Faixa {rider.lane + 1}
                            </span>
                            {rider.exhaustionTaken > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-red-400 font-bold">
                                <ExhaustionIcon className="h-3.5 w-3.5" />
                                {rider.exhaustionTaken} Exh
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {sq && (
                          <span className="inline-flex items-center gap-1 rounded-md fr-inset px-2 py-0.5 font-bold">
                            <TerrainBadgeIcon
                              terrain={mapTerrainToBadge(sq.terrain)}
                              className="h-4 w-4"
                            />
                            <span>{TERRAIN_LABELS[sq.terrain]}</span>
                          </span>
                        )}
                        {token && (
                          <span
                            title={METEO_TOKEN_LABELS[token]}
                            className="inline-flex items-center gap-1 rounded-md fr-inset px-2 py-0.5 font-bold"
                          >
                            <MeteoTokenIcon token={token} className="h-4 w-4" />
                            <span>{token}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Badges de Especialista / Trait Oficial no Player Board */}
                    {(specDetail || traitDetail) && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {specDetail && (
                          <span
                            title={specDetail.powerHint}
                            className="inline-flex items-center gap-1 rounded-md border border-amber-600/50 bg-amber-950/25 px-2 py-0.5 font-semibold"
                          >
                            <Sparkles className="h-3 w-3 text-amber-500 shrink-0" />
                            <strong>{specDetail.name}</strong>
                            <span className="fr-text-muted">({specDetail.swapSummary})</span>
                            <span className="hidden sm:inline fr-text-secondary">
                              — {specDetail.powerHint}
                            </span>
                          </span>
                        )}
                        {traitDetail && (
                          <span
                            title={traitDetail.summary}
                            className="inline-flex items-center gap-1 rounded-md border border-sky-600/50 bg-sky-950/25 px-2 py-0.5 font-semibold"
                          >
                            <strong>Trait: {traitDetail.name}</strong>
                            <span className="hidden sm:inline fr-text-secondary">
                              — {traitDetail.summary}
                            </span>
                          </span>
                        )}
                      </div>
                    )}

                    {/* Mão de Cartas Físicas Clicáveis */}
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      {options.map((opt) => (
                        <EnergyCardButton
                          key={opt.key}
                          value={opt.value}
                          label={opt.label}
                          selected={picked?.key === opt.key}
                          isExhaustion={opt.isExhaustion}
                          isRedAscent={opt.isRedAscent}
                          riderClass={rider.profile}
                          accentColorHex={rider.colorHex}
                          onClick={() => handleSelectCard(rider.id, opt)}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              disabled={!allHumanSelected}
              onClick={() => void handleResolveMovement()}
              className={`fr-font-display w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm sm:text-base font-bold uppercase tracking-wider transition ${
                allHumanSelected
                  ? 'fr-btn-primary'
                  : 'fr-inset fr-text-muted opacity-60 cursor-not-allowed'
              }`}
            >
              <Play className="h-4 w-4" />
              {allHumanSelected
                ? `1. Resolver Movimentação (Turno ${race.turn + 1})`
                : `Selecione a carta de todos os seus ciclistas (${Object.keys(selectedByRider).length}/${activeHumanRiders.length})`}
            </button>
          </div>
        </section>
      )}

      {/* DECISÕES DOS BOTS NO TURNO COM MINI CARTAS REVELADAS */}
      {race.lastBotDecisions.length > 0 && (
        <section className="fr-panel rounded-2xl overflow-hidden">
          <div className="fr-ribbon px-4 py-1.5">
            <h3 className="text-xs font-bold">
              Cartas Reveladas pelos Bots — Turno {race.turn}
            </h3>
          </div>
          <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {race.lastBotDecisions.map((d) => {
              const botRider = race.riders.find((r) => r.id === d.riderId);
              const isAttack = d.chosenCard.label.includes('Attack') || d.chosenCard.label.includes('/');
              return (
                <div
                  key={d.riderId}
                  className="fr-panel-alt rounded-xl p-2.5 flex items-center gap-2.5"
                >
                  <EnergyCardButton
                    value={d.chosenCard.value}
                    label={isAttack ? '2/9' : d.chosenCard.label}
                    isExhaustion={d.chosenCard.isExhaustion}
                    isRedAscent={d.chosenCard.isRedAscent}
                    isAttack={isAttack}
                    isMuscle={d.chosenCard.label.includes('Muscle') || d.chosenCard.label.includes('★')}
                    riderClass={botRider?.profile ?? 'ROULEUR'}
                    accentColorHex={botRider?.colorHex ?? '#52525b'}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold fr-text-ink truncate">
                        {d.riderName}
                      </span>
                    </div>
                    <p className="text-[11px] fr-text-secondary leading-snug">{d.reason}</p>
                    <p className="text-[10px] fr-text-muted font-mono truncate">
                      Mão: [{d.drawnCards.map((c) => c.label).join(', ')}]
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* LOG DE VÁCUO & FIM DE TURNO */}
      {race.lastSlipstreamEvents.length > 0 && (
        <section className="fr-panel rounded-2xl p-4 space-y-2">
          <h3 className="fr-font-display text-xs font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
            <SlipstreamIcon className="h-4 w-4" />
            Fase 2 · Vácuo (Slipstreaming), Checkpoints &amp; Exhaustion — Turno {race.turn}
          </h3>
          <ul className="space-y-1.5 text-xs">
            {race.lastSlipstreamEvents.map((ev, idx) => {
              const isAlert = ev.kind === 'EXHAUSTION';
              const isHighlight =
                ev.kind === 'SLIPSTREAM' ||
                ev.kind === 'CHECKPOINT' ||
                ev.kind === 'FINISH' ||
                ev.kind === 'COMBATIVE';
              return (
                <li
                  key={`${ev.kind}-${idx}`}
                  className={`flex items-start gap-2 rounded-lg px-2.5 py-1.5 border ${
                    isAlert
                      ? 'bg-red-950/40 border-red-700/60 text-red-200 font-semibold'
                      : isHighlight
                        ? 'bg-sky-950/30 border-sky-700/40 font-semibold'
                        : 'fr-inset fr-text-secondary'
                  }`}
                >
                  {isAlert && <ExhaustionIcon className="h-4 w-4 mt-0.5 shrink-0" />}
                  <span>{ev.message}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* LOG DE MOVIMENTAÇÃO */}
      {race.lastTurnEvents.length > 0 && (
        <section className="fr-panel rounded-2xl p-4 space-y-2">
          <h3 className="fr-font-display text-xs font-bold uppercase tracking-wider fr-text-muted">
            Fase 1 · Ordem de Movimentação — Turno {race.turn}
          </h3>
          <ul className="space-y-1.5 text-xs">
            {race.lastTurnEvents.map((ev, idx) => {
              const isAlert = ev.kind === 'CRASH' || ev.kind === 'GRUPPETTO_SWAP';
              return (
                <li
                  key={`${ev.kind}-${idx}`}
                  className={`flex items-start gap-2 rounded-lg px-2.5 py-1.5 border ${
                    isAlert
                      ? 'bg-red-950/40 border-red-800/50 text-red-200 font-semibold'
                      : 'fr-inset fr-text-secondary'
                  }`}
                >
                  {isAlert && (
                    <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-red-400" />
                  )}
                  <span>{ev.message}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
