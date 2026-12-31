import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  BookOpen,
  Download,
  Flag,
  Layers,
  Moon,
  RotateCcw,
  Settings2,
  Smartphone,
  Sun,
  Trophy,
  Undo2,
  Upload,
  Users,
} from 'lucide-react';
import { MODE_LABELS, WEATHER_LABELS } from '../../adapters/race_adapter';
import type { StageController } from '../../controllers/stage_controller';
import type { StageRaceState } from '../../models/race';
import type { TourChampionship } from '../../models/tour';
import { BotsAndStandingsTab } from './components/BotsAndStandingsTab';
import { ChampionshipTab } from './components/ChampionshipTab';
import { CheatSheetTab } from './components/CheatSheetTab';
import { CompetitiveHelperTab } from './components/CompetitiveHelperTab';
import { WeatherBadgeIcon } from './components/CyclingIcons';
import { StageSetupTab } from './components/StageSetupTab';
import { TrackStripSvg } from './components/TrackStripSvg';
import { TurnPlayTab } from './components/TurnPlayTab';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface AppProps {
  readonly controller: StageController;
}

type ActiveTab = 'RACE' | 'CHAMPIONSHIP' | 'COMPETITIVE' | 'STANDINGS' | 'SETUP' | 'CHEATSHEET';
type UiTheme = 'journal' | 'nocturne';

const THEME_STORAGE_KEY = 'flamme-rouge-ui-theme';

function loadSavedTheme(): UiTheme {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'nocturne' || saved === 'journal') {
      return saved;
    }
  } catch {
    // Fallback seguro em ambientes restritos
  }
  return 'journal';
}

export function App({ controller }: AppProps) {
  const [race, setRace] = useState<StageRaceState | null>(null);
  const [championship, setChampionship] = useState<TourChampionship | null>(null);
  const [tab, setTab] = useState<ActiveTab>('RACE');
  const [theme, setTheme] = useState<UiTheme>(loadSavedTheme);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    readonly kind: 'ok' | 'error';
    readonly text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'journal' ? '#9b1b1b' : '#151210');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignora erro de storage
    }
  }, [theme]);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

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

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
      showBanner('ok', 'Flamme Rouge instalado como aplicativo offline!');
    }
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
    <div className="min-h-dvh fr-paper flex flex-col">
      {/* Banner Hero Vintage 1930s + Masthead L'Auto */}
      <header className="relative overflow-hidden border-b-2 border-[#2b211a]">
        <div
          className="relative bg-cover bg-center"
          style={{
            backgroundImage: `linear-gradient(90deg, rgba(28,19,14,0.82) 0%, rgba(28,19,14,0.52) 48%, rgba(28,19,14,0.72) 100%), url('./hero-banner.webp')`,
          }}
        >
          <div className="mx-auto max-w-5xl px-3.5 py-3 sm:py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src="./pwa-192x192.png"
                alt="Flamme Rouge"
                className="h-12 w-12 shrink-0 rounded-xl border-2 border-[#fdf6e4]/85 shadow-md object-cover"
              />
              <div>
                <h1 className="fr-masthead-title text-2xl sm:text-3xl leading-none tracking-wider">
                  FLAMME ROUGE
                </h1>
                <p className="text-[11px] font-semibold tracking-wide text-[#f6e8cf] mt-0.5 drop-shadow">
                  {championship
                    ? `${championship.name} · Etapa ${championship.currentStageIndex + 1}/${activeCatalogTotalStages}`
                    : race
                      ? `Grand Tour & OSK Solo · ${MODE_LABELS[race.mode]}`
                      : 'Grand Tour & OSK Solo Companion'}
                </p>
              </div>
            </div>

            {/* Ações Rápidas + Instalar PWA + Toggle Tema */}
            <div className="flex flex-wrap items-center gap-1.5">
              {installPrompt && (
                <button
                  type="button"
                  onClick={() => void handleInstallApp()}
                  title="Instalar Flamme Rouge como aplicativo offline no dispositivo"
                  className="fr-btn-gold inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Instalar App</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'journal' ? 'nocturne' : 'journal'))}
                title={
                  theme === 'journal'
                    ? 'Alternar para tema Nocturne (Escuro)'
                    : 'Alternar para tema Jornal 1932 (Pergaminho Claro)'
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#fdf6e4]/40 bg-[#1e1712]/75 hover:bg-[#1e1712] px-2.5 py-1.5 text-xs font-bold text-[#fdf6e4] backdrop-blur-sm transition"
              >
                {theme === 'journal' ? (
                  <>
                    <Moon className="h-3.5 w-3.5 text-amber-300" />
                    <span className="hidden sm:inline">Nocturne</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-300" />
                    <span className="hidden sm:inline">Jornal 1932</span>
                  </>
                )}
              </button>

              {race && (
                <>
                  <button
                    type="button"
                    disabled={race.history.length === 0}
                    onClick={() => void handleUndo()}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold backdrop-blur-sm transition ${
                      race.history.length > 0
                        ? 'border-[#fdf6e4]/40 bg-[#1e1712]/75 text-[#fdf6e4] hover:bg-[#1e1712]'
                        : 'border-white/15 bg-black/35 text-white/35 cursor-not-allowed'
                    }`}
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    Undo
                  </button>

                  {confirmRestart ? (
                    <div className="inline-flex items-center gap-1 rounded-lg border border-amber-400 bg-[#5c1010] px-2 py-1 text-xs text-[#fffaf0]">
                      <span className="font-bold">Reiniciar?</span>
                      <button
                        type="button"
                        onClick={() => void handleConfirmRestart()}
                        className="rounded bg-amber-400 hover:bg-amber-300 px-2 py-0.5 font-extrabold text-[#1e1712]"
                      >
                        Sim
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRestart(false)}
                        className="rounded bg-black/40 hover:bg-black/60 px-2 py-0.5 font-semibold text-white"
                      >
                        Não
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmRestart(true)}
                      title="Reiniciar etapa atual do zero (volta para o Grid de Largada)"
                      className="inline-flex items-center gap-1 rounded-lg border border-red-300/45 bg-[#8c1616]/85 hover:bg-[#a61c1c] px-2.5 py-1.5 text-xs font-bold text-[#fffaf0] backdrop-blur-sm transition"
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
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300/40 bg-[#14532d]/85 hover:bg-[#166534] px-2.5 py-1.5 text-xs font-bold text-[#f0fdf4] backdrop-blur-sm transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">Salvar</span> JSON
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Importar Campeonato ou Etapa de um arquivo JSON"
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300/45 bg-[#854d0e]/85 hover:bg-[#a16207] px-2.5 py-1.5 text-xs font-bold text-[#fefce8] backdrop-blur-sm transition"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">Carregar</span>
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) => void handleImportFileChange(e)}
                    className="hidden"
                  />
                </>
              )}
            </div>
          </div>
        </div>

        {/* Faixa Editorial estilo Jornal L'Auto 1932 */}
        {race && (
          <div className="fr-panel-alt border-x-0 border-t-0 px-3.5 py-1.5">
            <div className="mx-auto max-w-5xl flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-2 font-semibold fr-text-secondary">
                <span className="fr-font-serif italic text-[11px]">
                  Édition Solo · {MODE_LABELS[race.mode]}
                </span>
                <span className="opacity-40">|</span>
                <span className="font-bold fr-text-ink">{race.track.name}</span>
              </div>

              <div
                title={`${WEATHER_LABELS[race.weather].summary} · Próx. etapa: ${WEATHER_LABELS[race.nextWeather].name}`}
                className="inline-flex items-center gap-1.5 rounded-full fr-inset px-2.5 py-0.5 text-[11px] font-bold"
              >
                <WeatherBadgeIcon weather={race.weather} className="h-4 w-4" />
                <span>Météo: {WEATHER_LABELS[race.weather].name}</span>
                {race.mode === 'OSK_SOLO' && (
                  <span className="fr-text-muted font-semibold">
                    → {WEATHER_LABELS[race.nextWeather].name}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Barra de Navegação das Abas com filete duplo */}
      <nav className="sticky top-0 z-20 fr-panel border-x-0 border-t-0 px-3.5 overflow-x-auto">
        <div className="mx-auto max-w-5xl flex gap-1.5 py-2">
          <button
            type="button"
            onClick={() => setTab('RACE')}
            className={`fr-font-display inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold uppercase tracking-wide shrink-0 transition ${
              tab === 'RACE' ? 'fr-btn-primary' : 'fr-btn-secondary'
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            Corrida &amp; Turno
          </button>

          <button
            type="button"
            onClick={() => setTab('CHAMPIONSHIP')}
            className={`fr-font-display inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold uppercase tracking-wide shrink-0 transition ${
              tab === 'CHAMPIONSHIP' ? 'fr-btn-gold' : 'fr-btn-secondary'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            Campeonato (GC)
            {championship && activeCatalogTotalStages && (
              <span className="rounded bg-black/15 px-1.5 py-0.5 text-[10px] font-mono">
                E{championship.currentStageIndex + 1}/{activeCatalogTotalStages}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab('COMPETITIVE')}
            className={`fr-font-display inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold uppercase tracking-wide shrink-0 transition ${
              tab === 'COMPETITIVE' ? 'fr-btn-gold' : 'fr-btn-secondary'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Competitivo
          </button>

          <button
            type="button"
            onClick={() => setTab('STANDINGS')}
            className={`fr-font-display inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold uppercase tracking-wide shrink-0 transition ${
              tab === 'STANDINGS' ? 'fr-btn-primary' : 'fr-btn-secondary'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Bots &amp; Placar
          </button>

          <button
            type="button"
            onClick={() => setTab('SETUP')}
            className={`fr-font-display inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold uppercase tracking-wide shrink-0 transition ${
              tab === 'SETUP' ? 'fr-btn-primary' : 'fr-btn-secondary'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            Etapas &amp; Tours
          </button>

          <button
            type="button"
            onClick={() => setTab('CHEATSHEET')}
            className={`fr-font-display inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold uppercase tracking-wide shrink-0 transition ${
              tab === 'CHEATSHEET' ? 'fr-btn-primary' : 'fr-btn-secondary'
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
            className={`rounded-xl border-2 px-3.5 py-2 text-xs font-bold ${
              statusBanner.kind === 'ok'
                ? 'border-emerald-700 bg-emerald-950/60 text-emerald-200'
                : 'border-red-700 bg-red-950/60 text-red-200'
            }`}
          >
            {statusBanner.text}
          </div>
        )}

        {!race ? (
          <p className="text-sm fr-text-muted">Carregando corrida...</p>
        ) : (
          <>
            {tab !== 'CHAMPIONSHIP' && tab !== 'CHEATSHEET' && tab !== 'COMPETITIVE' && (
              <TrackStripSvg race={race} />
            )}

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

            {tab === 'COMPETITIVE' && <CompetitiveHelperTab controller={controller} />}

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
