import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  BookOpen,
  Download,
  Flag,
  Layers,
  RotateCcw,
  Settings2,
  Trophy,
  Undo2,
  Upload,
} from 'lucide-react';
import { MODE_LABELS, WEATHER_LABELS } from '../../adapters/race_adapter';
import type { StageController } from '../../controllers/stage_controller';
import type { StageRaceState } from '../../models/race';
import type { TourChampionship } from '../../models/tour';
import { BotsAndStandingsTab } from './components/BotsAndStandingsTab';
import { ChampionshipTab } from './components/ChampionshipTab';
import { CheatSheetTab } from './components/CheatSheetTab';
import { FlammeRougePennant, WeatherBadgeIcon } from './components/CyclingIcons';
import { StageSetupTab } from './components/StageSetupTab';
import { TrackStripSvg } from './components/TrackStripSvg';
import { TurnPlayTab } from './components/TurnPlayTab';

interface AppProps {
  readonly controller: StageController;
}

type ActiveTab = 'RACE' | 'CHAMPIONSHIP' | 'STANDINGS' | 'SETUP' | 'CHEATSHEET';

export function App({ controller }: AppProps) {
  const [race, setRace] = useState<StageRaceState | null>(null);
  const [championship, setChampionship] = useState<TourChampionship | null>(null);
  const [tab, setTab] = useState<ActiveTab>('RACE');
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    readonly kind: 'ok' | 'error';
    readonly text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void Promise.all([controller.loadActiveChampionship(), controller.loadOrCreateRace()]).then(
      ([loadedChamp, loadedRace]) => {
        if (loadedChamp) {
          setChampionship(loadedChamp);
          setRace(loadedChamp.activeRace ?? loadedRace);
        } else {
          setRace(loadedRace);
        }
      },
    );
  }, [controller]);

  const showBanner = (kind: 'ok' | 'error', text: string) => {
    setStatusBanner({ kind, text });
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  };

  const handleRaceChange = (updated: StageRaceState) => {
    setRace(updated);
    if (championship && championship.activeRace) {
      void controller.syncChampionshipRace(championship, updated).then(setChampionship);
    }
  };

  const handleUndo = async () => {
    if (!race || race.history.length === 0) return;
    const prev = await controller.undoTurn(race);
    handleRaceChange(prev);
  };

  const handleConfirmRestart = async () => {
    if (!race) return;
    const fresh = await controller.restartCurrentStage(race);
    handleRaceChange(fresh);
    setConfirmRestart(false);
    setTab('RACE');
    showBanner('ok', 'Etapa reiniciada do início (cores das miniaturas mantidas).');
  };

  const handleCompleteChampionshipStage = async () => {
    if (!championship) return;
    const nextChamp = await controller.completeChampionshipStage(championship);
    setChampionship(nextChamp);
    if (nextChamp.activeRace) {
      setRace(nextChamp.activeRace);
      setTab('RACE');
      showBanner(
        'ok',
        `GC e Camisas atualizadas! Bem-vindo à Etapa ${nextChamp.currentStageIndex + 1} (${nextChamp.activeRace.track.name}).`,
      );
    } else {
      setTab('CHAMPIONSHIP');
      showBanner('ok', 'Campeonato concluído! Confira o pódio final e as camisas.');
    }
  };

  const handleExportJson = () => {
    if (!race && !championship) return;
    const { filename, content } = championship
      ? controller.exportChampionshipJson(championship)
      : controller.exportRaceJson(race!);

    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showBanner('ok', `Status salvo em ${filename}`);
  };

  const handleImportFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const restored = await controller.importSaveJson(text);
      if (restored.kind === 'CHAMPIONSHIP') {
        setChampionship(restored.championship);
        if (restored.championship.activeRace) {
          setRace(restored.championship.activeRace);
        }
        setTab('CHAMPIONSHIP');
        showBanner(
          'ok',
          `Campeonato carregado: ${restored.championship.name} (Etapa ${restored.championship.currentStageIndex + 1}).`,
        );
      } else {
        setChampionship(null);
        setRace(restored.race);
        setTab('RACE');
        showBanner(
          'ok',
          `Etapa carregada: ${restored.race.track.name} (Turno ${restored.race.turn}).`,
        );
      }
    } catch (err) {
      showBanner('error', err instanceof Error ? err.message : 'Erro ao importar arquivo JSON.');
    }
  };

  const activeCatalogTotalStages = championship
    ? (controller.getTourCatalogs().find((c) => c.id === championship.tourCatalogId)?.stages
        .length ?? 21)
    : null;

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100 flex flex-col">
      <header className="sticky top-0 z-20 border-b border-red-900/40 bg-zinc-900/90 backdrop-blur px-3.5 py-2.5">
        <div className="mx-auto max-w-5xl flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-700/20 border border-red-600/50 text-zinc-100">
              <FlammeRougePennant className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-red-400 font-bold">
                {championship
                  ? `${championship.name} · E${championship.currentStageIndex + 1}/${activeCatalogTotalStages}`
                  : 'Flamme Rouge Solo'}
              </p>
              <h1 className="text-sm sm:text-base font-extrabold text-zinc-100 leading-tight">
                {race ? MODE_LABELS[race.mode] : 'Carregando...'}
              </h1>
            </div>
          </div>

          {race && (
            <div className="flex flex-wrap items-center gap-1.5">
              <div
                title={`${WEATHER_LABELS[race.weather].summary} · Próx. etapa: ${WEATHER_LABELS[race.nextWeather].name}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-700/50 bg-sky-950/50 px-2.5 py-1 text-xs font-semibold text-sky-200"
              >
                <WeatherBadgeIcon weather={race.weather} className="h-4 w-4" />
                <span>{WEATHER_LABELS[race.weather].name}</span>
                {race.mode === 'OSK_SOLO' && (
                  <span className="text-[10px] text-sky-400">
                    → {WEATHER_LABELS[race.nextWeather].name}
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={race.history.length === 0}
                onClick={() => void handleUndo()}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  race.history.length > 0
                    ? 'border-zinc-700 bg-zinc-800 text-zinc-100 hover:bg-zinc-700'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-600 cursor-not-allowed'
                }`}
              >
                <Undo2 className="h-3.5 w-3.5" />
                Undo
              </button>

              {confirmRestart ? (
                <div className="inline-flex items-center gap-1 rounded-lg border border-red-600/70 bg-red-950/80 px-2 py-1 text-xs">
                  <span className="text-red-200 font-semibold">Reiniciar?</span>
                  <button
                    type="button"
                    onClick={() => void handleConfirmRestart()}
                    className="rounded bg-red-600 hover:bg-red-500 px-2 py-0.5 font-bold text-white"
                  >
                    Sim
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRestart(false)}
                    className="rounded bg-zinc-800 hover:bg-zinc-700 px-2 py-0.5 font-semibold text-zinc-300"
                  >
                    Não
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmRestart(true)}
                  title="Reiniciar etapa atual do zero (volta para o Grid de Largada)"
                  className="inline-flex items-center gap-1 rounded-lg border border-red-800/60 bg-red-950/40 hover:bg-red-900/50 px-2.5 py-1 text-xs font-semibold text-red-200 transition"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reiniciar
                </button>
              )}

              <button
                type="button"
                onClick={handleExportJson}
                title={
                  championship
                    ? 'Exportar todo o Campeonato (GC, etapas concluídas e corrida atual) em JSON'
                    : 'Exportar status atual da corrida em arquivo JSON'
                }
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-700/60 bg-emerald-950/40 hover:bg-emerald-900/50 px-2.5 py-1 text-xs font-semibold text-emerald-200 transition"
              >
                <Download className="h-3.5 w-3.5" />
                Salvar JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Importar Campeonato ou Etapa de um arquivo JSON"
                className="inline-flex items-center gap-1 rounded-lg border border-amber-700/60 bg-amber-950/40 hover:bg-amber-900/50 px-2.5 py-1 text-xs font-semibold text-amber-200 transition"
              >
                <Upload className="h-3.5 w-3.5" />
                Carregar JSON
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleImportFileChange(e)}
                className="hidden"
              />
            </div>
          )}
        </div>
      </header>

      {/* Navegação por Abas */}
      <nav className="border-b border-zinc-800 bg-zinc-900/60 px-3.5 overflow-x-auto">
        <div className="mx-auto max-w-5xl flex gap-1.5 py-2">
          <button
            type="button"
            onClick={() => setTab('RACE')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shrink-0 transition ${
              tab === 'RACE'
                ? 'bg-red-600 text-white'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            Corrida &amp; Turno
          </button>

          <button
            type="button"
            onClick={() => setTab('CHAMPIONSHIP')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shrink-0 transition ${
              tab === 'CHAMPIONSHIP'
                ? 'bg-amber-500 text-zinc-950'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            Campeonato (GC)
            {championship && activeCatalogTotalStages && (
              <span className="rounded bg-black/25 px-1.5 py-0.5 text-[10px] font-mono">
                E{championship.currentStageIndex + 1}/{activeCatalogTotalStages}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab('STANDINGS')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shrink-0 transition ${
              tab === 'STANDINGS'
                ? 'bg-red-600 text-white'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Bots &amp; Placar
          </button>

          <button
            type="button"
            onClick={() => setTab('SETUP')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shrink-0 transition ${
              tab === 'SETUP'
                ? 'bg-red-600 text-white'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            Etapas &amp; Tours
          </button>

          <button
            type="button"
            onClick={() => setTab('CHEATSHEET')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shrink-0 transition ${
              tab === 'CHEATSHEET'
                ? 'bg-sky-600 text-white'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Guia &amp; Regras
          </button>
        </div>
      </nav>

      <main className="mx-auto w-full max-w-5xl flex-1 p-3.5 sm:p-4 space-y-4">
        {statusBanner && (
          <div
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              statusBanner.kind === 'ok'
                ? 'border-emerald-600/60 bg-emerald-950/60 text-emerald-200'
                : 'border-red-600/60 bg-red-950/60 text-red-200'
            }`}
          >
            {statusBanner.text}
          </div>
        )}

        {!race ? (
          <p className="text-sm text-zinc-400">Carregando corrida...</p>
        ) : (
          <>
            {tab !== 'CHAMPIONSHIP' && tab !== 'CHEATSHEET' && <TrackStripSvg race={race} />}

            {tab === 'RACE' && (
              <TurnPlayTab
                controller={controller}
                race={race}
                championship={championship}
                onRaceUpdated={handleRaceChange}
                onCompleteChampionshipStage={() => void handleCompleteChampionshipStage()}
              />
            )}

            {tab === 'CHAMPIONSHIP' && (
              <ChampionshipTab
                controller={controller}
                championship={championship}
                onChampionshipChanged={(next) => {
                  setChampionship(next);
                  if (next?.activeRace) {
                    setRace(next.activeRace);
                  }
                }}
                onGoToRaceTab={() => setTab('RACE')}
              />
            )}

            {tab === 'STANDINGS' && (
              <BotsAndStandingsTab
                controller={controller}
                race={race}
                onRaceUpdated={handleRaceChange}
              />
            )}

            {tab === 'SETUP' && (
              <StageSetupTab
                controller={controller}
                race={race}
                onRaceUpdated={(next) => {
                  setChampionship(null);
                  void controller.exitChampionship();
                  setRace(next);
                  setTab('RACE');
                }}
                onStartChampionship={(created) => {
                  setChampionship(created);
                  if (created.activeRace) {
                    setRace(created.activeRace);
                  }
                  setTab('RACE');
                  showBanner('ok', `Campeonato iniciado: ${created.name} (Etapa 1)!`);
                }}
              />
            )}

            {tab === 'CHEATSHEET' && <CheatSheetTab />}
          </>
        )}
      </main>
    </div>
  );
}
