import { useEffect, useState } from 'react';
import { Flag, Layers, Settings2, Undo2 } from 'lucide-react';
import { MODE_LABELS, WEATHER_LABELS } from '../../adapters/race_adapter';
import type { StageController } from '../../controllers/stage_controller';
import type { StageRaceState } from '../../models/race';
import { BotsAndStandingsTab } from './components/BotsAndStandingsTab';
import { FlammeRougePennant, WeatherBadgeIcon } from './components/CyclingIcons';
import { StageSetupTab } from './components/StageSetupTab';
import { TrackStripSvg } from './components/TrackStripSvg';
import { TurnPlayTab } from './components/TurnPlayTab';

interface AppProps {
  readonly controller: StageController;
}

type ActiveTab = 'RACE' | 'STANDINGS' | 'SETUP';

export function App({ controller }: AppProps) {
  const [race, setRace] = useState<StageRaceState | null>(null);
  const [tab, setTab] = useState<ActiveTab>('RACE');

  useEffect(() => {
    void controller.loadOrCreateRace().then(setRace);
  }, [controller]);

  const handleUndo = async () => {
    if (!race || race.history.length === 0) return;
    const prev = await controller.undoTurn(race);
    setRace(prev);
  };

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
                Flamme Rouge Solo
              </p>
              <h1 className="text-sm sm:text-base font-extrabold text-zinc-100 leading-tight">
                {race ? MODE_LABELS[race.mode] : 'Carregando...'}
              </h1>
            </div>
          </div>

          {race && (
            <div className="flex items-center gap-2">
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
            </div>
          )}
        </div>
      </header>

      {/* Navegação por Abas */}
      <nav className="border-b border-zinc-800 bg-zinc-900/60 px-3.5">
        <div className="mx-auto max-w-5xl flex gap-1.5 py-2">
          <button
            type="button"
            onClick={() => setTab('RACE')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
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
            onClick={() => setTab('STANDINGS')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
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
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              tab === 'SETUP'
                ? 'bg-red-600 text-white'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            Nova Etapa / Modo
          </button>
        </div>
      </nav>

      <main className="mx-auto w-full max-w-5xl flex-1 p-3.5 sm:p-4 space-y-4">
        {!race ? (
          <p className="text-sm text-zinc-400">Carregando corrida...</p>
        ) : (
          <>
            <TrackStripSvg race={race} />

            {tab === 'RACE' && (
              <TurnPlayTab controller={controller} race={race} onRaceUpdated={setRace} />
            )}

            {tab === 'STANDINGS' && (
              <BotsAndStandingsTab controller={controller} race={race} onRaceUpdated={setRace} />
            )}

            {tab === 'SETUP' && (
              <StageSetupTab
                controller={controller}
                race={race}
                onRaceUpdated={(next) => {
                  setRace(next);
                  setTab('RACE');
                }}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
