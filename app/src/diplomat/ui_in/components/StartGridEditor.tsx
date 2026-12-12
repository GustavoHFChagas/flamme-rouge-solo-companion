import { useState } from 'react';
import { ArrowRight, Check, Palette } from 'lucide-react';
import {
  isLightRiderColor,
  PROFILE_LABELS,
  RIDER_COLOR_PRESETS,
} from '../../../adapters/race_adapter';
import type { StageController } from '../../../controllers/stage_controller';
import type { StageRaceState } from '../../../models/race';

interface StartGridEditorProps {
  readonly controller: StageController;
  readonly race: StageRaceState;
  readonly onRaceUpdated: (next: StageRaceState) => void;
}

export function StartGridEditor({ controller, race, onRaceUpdated }: StartGridEditorProps) {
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

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-amber-500/40 bg-zinc-900/90 p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-amber-300 uppercase tracking-wider">
              Grid de Largada &amp; Cores das Miniaturas
            </h2>
            <p className="text-xs text-zinc-400">
              Toque em um ciclista e depois na casa/faixa desejada para trocar de posição. Quem
              larga mais à frente e na <strong>Faixa 1 (Direita)</strong> move primeiro!
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white shadow transition"
          >
            <Check className="h-4 w-4" />
            {hasBreakaway ? 'Confirmar Grid → Breakaway' : 'Confirmar Grid → Largar'}
          </button>
        </div>

        {/* Grid Visual do Tile de Largada */}
        <div className="rounded-xl border border-yellow-600/40 bg-yellow-950/15 p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-yellow-400 border-b border-yellow-600/30 pb-1.5">
            <span>🏁 LINHA DE LARGADA (FRENTE)</span>
            <span>
              {selectedRider
                ? `Selecionado: ${selectedRider.name} — toque em outro espaço para mover/trocar`
                : 'Toque em qualquer ciclista para reposicionar'}
            </span>
          </div>

          <div
            className="grid gap-1.5 text-[10px] text-center font-semibold text-zinc-400"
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
              <div className="flex flex-col items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950/80 py-2 text-xs font-mono font-bold text-yellow-300">
                <span>G{sq.index + 1}</span>
                <span className="text-[9px] text-zinc-500">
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
                    className={`min-h-[54px] rounded-xl border p-2 text-left transition flex items-center justify-between gap-1.5 ${
                      isSelected
                        ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/60'
                        : selectedRiderId
                          ? 'border-dashed border-zinc-600 bg-zinc-950/80 hover:border-amber-400 hover:bg-zinc-900'
                          : 'border-zinc-800 bg-zinc-950/75 hover:border-zinc-600'
                    }`}
                  >
                    {occupant ? (
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          style={{ backgroundColor: occupant.colorHex }}
                          className={`rounded-md px-1.5 py-1 text-[11px] font-black shrink-0 border border-zinc-500/40 ${
                            lightText ? 'text-white' : 'text-zinc-950'
                          }`}
                        >
                          {occupant.shortCode}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-zinc-100 truncate">
                            {occupant.name}
                          </p>
                          <p className="text-[10px] text-zinc-400 truncate">
                            {occupant.isGruppetto
                              ? 'Gruppetto'
                              : PROFILE_LABELS[occupant.profile]}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <span className="text-[11px] text-zinc-600 mx-auto">Livre</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Ordem de Movimentação Resultante */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-2.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-400">
            <ArrowRight className="h-3.5 w-3.5 text-amber-400" />
            Ordem de Movimentação no Turno 1:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {moveOrder.map((r, idx) => {
              const lightText = !isLightRiderColor(r.colorHex);
              return (
                <span
                  key={r.id}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px]"
                >
                  <span className="font-mono text-zinc-500">{idx + 1}º</span>
                  <span
                    style={{ backgroundColor: r.colorHex }}
                    className={`rounded px-1 text-[10px] font-bold border border-zinc-500/40 ${
                      lightText ? 'text-white' : 'text-zinc-950'
                    }`}
                  >
                    {r.shortCode}
                  </span>
                  <span className="text-zinc-200">{r.name}</span>
                </span>
              );
            })}
          </div>
        </div>
      </section>

      {/* Seletor de Cores das Miniaturas */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/85 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-red-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
              Cores das Miniaturas na Mesa (por Ciclista)
            </h3>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={applyToTeam}
              onChange={(e) => setApplyToTeam(e.target.checked)}
              className="accent-red-500"
            />
            <span>Aplicar cor ao time inteiro</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {race.riders.map((r) => {
            const lightText = !isLightRiderColor(r.colorHex);
            return (
              <div
                key={r.id}
                className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-2.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    style={{ backgroundColor: r.colorHex }}
                    className={`rounded-md px-2 py-0.5 text-xs font-black border border-zinc-500/40 shrink-0 ${
                      lightText ? 'text-white' : 'text-zinc-950'
                    }`}
                  >
                    {r.shortCode}
                  </span>
                  <span className="text-xs font-bold text-zinc-200 truncate">{r.name}</span>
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
                        className={`h-5 w-5 rounded-full border transition ${
                          active
                            ? 'ring-2 ring-amber-400 border-white scale-110'
                            : 'border-zinc-500/60 opacity-80 hover:opacity-100'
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
