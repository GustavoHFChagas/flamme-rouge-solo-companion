import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Flame,
  Play,
  SkipForward,
  Wind,
  Zap,
} from 'lucide-react';
import {
  isLightRiderColor,
  METEO_TOKEN_LABELS,
  PROFILE_LABELS,
  TERRAIN_LABELS,
} from '../../../adapters/race_adapter';
import type { StageController } from '../../../controllers/stage_controller';
import type { PlayerCardInput, RiderState, StageRaceState } from '../../../models/race';
import type { TourChampionship } from '../../../models/tour';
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
  const exh: CardChoiceOption = { key: 'exh', label: '2 Exh', value: 2, isExhaustion: true };
  switch (rider.profile) {
    case 'SPRINTEUR':
      return [
        exh,
        { key: '2', label: '2', value: 2 },
        { key: '3', label: '3', value: 3 },
        { key: '4', label: '4', value: 4 },
        { key: '5', label: '5', value: 5 },
        { key: '9', label: '9', value: 9 },
        { key: '10', label: '10', value: 10 },
        { key: '11', label: '11', value: 11 },
      ];
    case 'GRIMPEUR':
      return [
        exh,
        { key: '2', label: '2', value: 2 },
        { key: '3', label: '3', value: 3 },
        { key: '5', label: '5', value: 5 },
        { key: '6r', label: '6▲', value: 6, isRedAscent: true },
        { key: '7r', label: '7▲', value: 7, isRedAscent: true },
        { key: '6p', label: '6+', value: 6, isRedAscent: true, ascentBonus: 1 },
        { key: '7p', label: '7+', value: 7, isRedAscent: true, ascentBonus: 1 },
      ];
    case 'ROULEUR':
      return [
        exh,
        { key: '3', label: '3', value: 3 },
        { key: '4', label: '4', value: 4 },
        { key: '5', label: '5', value: 5 },
        { key: '6', label: '6', value: 6 },
        { key: '7', label: '7', value: 7 },
        { key: '8', label: '8', value: 8 },
      ];
    default:
      return [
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
  }
}

const PRIORITY_STYLE: Readonly<Record<1 | 2 | 3 | 4, string>> = {
  1: 'border-emerald-500/60 bg-emerald-950/50 text-emerald-200',
  2: 'border-yellow-500/60 bg-yellow-950/50 text-yellow-200',
  3: 'border-orange-500/60 bg-orange-950/50 text-orange-200',
  4: 'border-red-500/60 bg-red-950/50 text-red-200',
};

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
    return <StartGridEditor controller={controller} race={race} onRaceUpdated={onRaceUpdated} />;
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

  return (
    <div className="space-y-4">
      {/* FASE DE BREAKAWAY (OSK com tile 2) */}
      {race.phase === 'BREAKAWAY' && (
        <section className="rounded-2xl border border-amber-600/50 bg-amber-950/25 p-4 space-y-3">
          <div className="flex items-center gap-2 text-amber-300">
            <Zap className="h-5 w-5" />
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Leilão de Breakaway (Tile 2 · OSK)
            </h2>
          </div>
          <p className="text-xs text-zinc-300">
            Escolha 1 ciclista do seu time para tentar a fuga e informe as 2 cartas físicas do seu
            lance. Todos os bots (exceto Peloton) dão lance automático até 11 (Baroudeur soma +1).
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <label className="space-y-1 text-xs">
              <span className="text-zinc-400">Seu Ciclista</span>
              <select
                value={baRiderId || humanRiders[0]?.id || ''}
                onChange={(e) => setBaRiderId(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              >
                {humanRiders.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({PROFILE_LABELS[r.profile]})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="text-zinc-400">1ª Carta (Rodada 1)</span>
              <input
                type="number"
                min={2}
                max={11}
                value={baCard1}
                onChange={(e) => setBaCard1(Number(e.target.value))}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm font-bold text-zinc-100"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="text-zinc-400">2ª Carta (Rodada 2)</span>
              <input
                type="number"
                min={2}
                max={11}
                value={baCard2}
                onChange={(e) => setBaCard2(Number(e.target.value))}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm font-bold text-zinc-100"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleRunBreakaway()}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 transition"
            >
              <Zap className="h-4 w-4" />
              Resolver Leilão (Total: {baCard1 + baCard2})
            </button>
            <button
              type="button"
              onClick={() => void handleSkipBreakaway()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-300"
            >
              <SkipForward className="h-3.5 w-3.5" />
              Pular Breakaway e Largar
            </button>
          </div>
        </section>
      )}

      {/* RESUMO DO BREAKAWAY */}
      {race.breakawaySummary.length > 0 && race.turn === 0 && (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3.5 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
            Resultado do Leilão de Breakaway
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
            {race.breakawaySummary.map((b) => (
              <div
                key={b.riderId}
                className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 ${
                  b.wonBreakaway
                    ? 'border-amber-500/60 bg-amber-950/40 text-amber-100'
                    : 'border-zinc-800 bg-zinc-950/60 text-zinc-400'
                }`}
              >
                <span className="font-semibold">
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
        <section className="rounded-2xl border border-emerald-600/60 bg-emerald-950/35 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-emerald-100">
                {race.phase === 'FINISHED'
                  ? 'Etapa Concluída!'
                  : 'Primeiros ciclistas cruzaram a meta'}
              </h2>
              <p className="text-xs text-emerald-200/80">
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
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-zinc-950 shadow transition"
            >
              Fechar Etapa {championship.currentStageIndex + 1}, Somar GC &amp; Próxima Etapa
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </section>
      )}

      {/* FASE 2 DO TURNO: VÁCUO (SLIPSTREAMING) + EXHAUSTION + PONTOS */}
      {race.phase === 'SLIPSTREAM' && (
        <section className="rounded-2xl border-2 border-sky-500/70 bg-sky-950/35 p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-300">
              <Wind className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-400">
                Turno {race.turn} · Passo 2 de 2
              </p>
              <h2 className="text-sm font-bold text-zinc-100">
                Movimentação concluída — agora aplique o Vácuo (Slipstreaming)
              </h2>
              <p className="text-xs text-zinc-300 mt-0.5">
                Mova as miniaturas na mesa conforme o guia de <strong>Movimentação</strong> abaixo
                (se precisar corrigir alguma casa, ajuste em <em>Bots &amp; Placar</em>) e depois
                clique para aplicar o <strong>Vácuo + Checkpoints + Exhaustion</strong>.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleApplySlipstream()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 py-3 text-sm font-extrabold text-zinc-950 shadow-lg shadow-sky-950/50 transition"
          >
            <Wind className="h-4 w-4" />
            2. Aplicar Vácuo (Slipstreaming) &amp; Encerrar Turno {race.turn}
          </button>
        </section>
      )}

      {/* FASE 1 DO TURNO: ENTRADA DAS CARTAS FÍSICAS & MOVIMENTAÇÃO */}
      {race.phase === 'RACING' && (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/85 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-red-400">
                Turno {race.turn + 1} · Passo 1 de 2 (Movimentação)
              </p>
              <h2 className="text-sm font-bold text-zinc-100">Suas Cartas Físicas</h2>
              <p className="text-xs text-zinc-400">
                Escolha suas cartas físicas na mesa e toque nos valores abaixo. Primeiro resolveremos
                só a <strong>Movimentação</strong>, depois o <strong>Vácuo</strong>.
              </p>
            </div>
            {race.weather === 'HEATWAVE' && race.mode === 'OSK_SOLO' && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-orange-600/60 bg-orange-950/50 px-2.5 py-1 text-[11px] font-bold text-orange-300">
                <Flame className="h-3.5 w-3.5" />
                Heatwave: Exhaustion vai pro TOPO!
              </span>
            )}
          </div>

          <div className="space-y-3">
            {activeHumanRiders.map((rider) => {
              const sq = race.track.squares[rider.squareIndex];
              const racePos = rider.squareIndex - race.track.startLineIndex + 1;
              const token = sq ? race.tileWeatherTokens[sq.tileIndex] : undefined;
              const options = getQuickCardOptions(rider);
              const picked = selectedByRider[rider.id];
              const lightText = !isLightRiderColor(rider.colorHex);

              return (
                <div
                  key={rider.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-950/75 p-3 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        style={{ backgroundColor: rider.colorHex }}
                        className={`rounded-md px-2 py-0.5 text-xs font-extrabold border border-zinc-500/40 ${
                          lightText ? 'text-white' : 'text-zinc-950'
                        }`}
                      >
                        {rider.shortCode}
                      </span>
                      <span className="text-sm font-bold text-zinc-100">{rider.name}</span>
                      {rider.crashed && (
                        <span className="rounded bg-red-600/30 border border-red-500/60 px-1.5 py-0.5 text-[10px] font-bold text-red-200">
                          CAÍDO (-2)
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="rounded bg-zinc-800 px-2 py-0.5 text-zinc-300 font-mono">
                        Casa #{racePos} (F{rider.lane + 1})
                      </span>
                      {sq && (
                        <span className="rounded bg-zinc-800/80 px-2 py-0.5 text-zinc-300">
                          {TERRAIN_LABELS[sq.terrain]}
                        </span>
                      )}
                      {token && (
                        <span
                          title={METEO_TOKEN_LABELS[token]}
                          className="rounded bg-sky-950 border border-sky-700/60 px-2 py-0.5 text-sky-200 font-semibold"
                        >
                          {token}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {options.map((opt) => {
                      const isSelected = picked?.key === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => handleSelectCard(rider.id, opt)}
                          className={`min-w-[46px] min-h-[42px] rounded-xl border px-2.5 text-sm font-bold transition ${
                            isSelected
                              ? 'border-red-400 bg-red-600 text-white shadow-sm'
                              : opt.isExhaustion
                                ? 'border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-500'
                                : opt.isRedAscent
                                  ? 'border-red-900/70 bg-red-950/40 text-red-200 hover:border-red-600'
                                  : 'border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-zinc-500'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!allHumanSelected}
            onClick={() => void handleResolveMovement()}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-extrabold transition ${
              allHumanSelected
                ? 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-950/50'
                : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
            }`}
          >
            <Play className="h-4 w-4" />
            {allHumanSelected
              ? `1. Resolver Movimentação (Turno ${race.turn + 1})`
              : `Selecione a carta de todos os seus ciclistas (${Object.keys(selectedByRider).length}/${activeHumanRiders.length})`}
          </button>
        </section>
      )}

      {/* DECISÕES DOS BOTS NO TURNO */}
      {race.lastBotDecisions.length > 0 && (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Cartas Jogadas pelos Bots — Turno {race.turn}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {race.lastBotDecisions.map((d) => {
              const badgeStyle = d.priorityTier
                ? PRIORITY_STYLE[d.priorityTier]
                : 'border-zinc-700 bg-zinc-950 text-zinc-200';
              return (
                <div key={d.riderId} className={`rounded-xl border p-2.5 space-y-1 ${badgeStyle}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{d.riderName}</span>
                    <span className="rounded-md bg-black/40 px-2 py-0.5 text-sm font-black font-mono">
                      {d.chosenCard.label}
                    </span>
                  </div>
                  <p className="text-[11px] opacity-90">{d.reason}</p>
                  <p className="text-[10px] opacity-75 font-mono">
                    Compradas: [{d.drawnCards.map((c) => c.label).join(', ')}]
                    {d.returnedToBottom.length > 0 &&
                      ` · Fundo: [${d.returnedToBottom.map((c) => c.label).join(', ')}]`}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* LOG DE VÁCUO & FIM DE TURNO (Separado!) */}
      {race.lastSlipstreamEvents.length > 0 && (
        <section className="rounded-2xl border border-sky-800/50 bg-sky-950/20 p-4 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">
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
                  className={`flex items-start gap-2 rounded-lg px-2.5 py-1.5 ${
                    isAlert
                      ? 'bg-red-950/55 border border-red-700/60 text-red-200 font-semibold'
                      : isHighlight
                        ? 'bg-sky-950/50 border border-sky-700/40 text-sky-100'
                        : 'bg-zinc-950/60 text-zinc-300'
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

      {/* LOG DE MOVIMENTAÇÃO (Separado!) */}
      {race.lastTurnEvents.length > 0 && (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Fase 1 · Ordem de Movimentação — Turno {race.turn}
          </h3>
          <ul className="space-y-1.5 text-xs">
            {race.lastTurnEvents.map((ev, idx) => {
              const isAlert = ev.kind === 'CRASH' || ev.kind === 'GRUPPETTO_SWAP';
              return (
                <li
                  key={`${ev.kind}-${idx}`}
                  className={`flex items-start gap-2 rounded-lg px-2.5 py-1.5 ${
                    isAlert
                      ? 'bg-red-950/45 border border-red-800/50 text-red-200 font-semibold'
                      : 'bg-zinc-950/60 text-zinc-300'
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
