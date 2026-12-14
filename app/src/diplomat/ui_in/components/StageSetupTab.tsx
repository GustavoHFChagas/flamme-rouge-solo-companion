import { useState } from 'react';
import { CloudSun, Coffee, Dices, Play, Shield, Trophy, Wrench } from 'lucide-react';
import { WEATHER_LABELS } from '../../../adapters/race_adapter';
import type { StageController } from '../../../controllers/stage_controller';
import type { StageRaceState } from '../../../models/race';
import type { GameMode, TourChampionship, WeatherCondition } from '../../../models/tour';
import { JerseyIcon } from './CyclingIcons';

function tourJersey(tourId: string): 'YELLOW' | 'PINK' | 'RED' | 'GREEN' {
  if (tourId.startsWith('giro')) return 'PINK';
  if (tourId.startsWith('vuelta')) return 'RED';
  if (tourId.startsWith('official')) return 'GREEN';
  return 'YELLOW';
}

interface StageSetupTabProps {
  readonly controller: StageController;
  readonly race: StageRaceState;
  readonly onRaceUpdated: (next: StageRaceState) => void;
  readonly onStartChampionship: (created: TourChampionship) => void;
}

const WEATHERS: readonly WeatherCondition[] = ['STORM', 'WIND', 'CLOUD', 'SUN', 'HEATWAVE'];

export function StageSetupTab({
  controller,
  race,
  onRaceUpdated,
  onStartChampionship,
}: StageSetupTabProps) {
  const catalogs = controller.getTourCatalogs();
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>(catalogs[0]?.id ?? 'tdf-2025');
  const activeCatalog = catalogs.find((c) => c.id === selectedCatalogId) ?? catalogs[0]!;

  const [mode, setMode] = useState<GameMode>(race.mode);
  const [selectedStageId, setSelectedStageId] = useState<string>(
    activeCatalog.stages[0]?.id ?? 'tdf-2025-s01',
  );
  const [useMuscleBots, setUseMuscleBots] = useState<boolean>(mode === 'OFFICIAL_GRAND_TOUR');
  const [useSpecialists, setUseSpecialists] = useState<boolean>(true);
  const [muscleTeamCount, setMuscleTeamCount] = useState<1 | 2>(1);
  const [weatherOverride, setWeatherOverride] = useState<WeatherCondition | 'AUTO'>('AUTO');

  const [customName, setCustomName] = useState('');
  const [customSetup, setCustomSetup] = useState('1 2 5b x e n 3 h o 8 9 p j 7b g I S 4 v');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSelectCatalog = (catalogId: string) => {
    setSelectedCatalogId(catalogId);
    const cat = catalogs.find((c) => c.id === catalogId);
    if (cat?.stages[0]) {
      setSelectedStageId(cat.stages[0].id);
    }
  };

  const handleStartFullChampionship = async () => {
    setErrorMsg(null);
    const champ = await controller.startChampionship({
      tourCatalogId: activeCatalog.id,
      config: {
        mode,
        useMuscleBots,
        useSpecialists,
        muscleTeamCount,
        initialPlayerExhaustion: mode === 'OFFICIAL_GRAND_TOUR' ? 3 : 0,
      },
    });
    onStartChampionship(champ);
  };

  const handleStartPreset = async () => {
    setErrorMsg(null);
    const next = await controller.startPresetStage({
      mode,
      stageId: selectedStageId,
      useMuscleBots,
      useSpecialists,
      muscleTeamCount,
      ...(weatherOverride !== 'AUTO' ? { weatherOverride } : {}),
    });
    onRaceUpdated(next);
  };

  const handleStartCustom = async () => {
    setErrorMsg(null);
    try {
      const next = await controller.startCustomStage({
        mode,
        name: customName || 'Etapa Customizada',
        setupString: customSetup,
        useMuscleBots,
        useSpecialists,
        muscleTeamCount,
      });
      onRaceUpdated(next);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao compilar a pista.');
    }
  };

  const handleRerollWeather = async () => {
    const next = await controller.rerollWeather(race);
    onRaceUpdated(next);
  };

  return (
    <div className="space-y-4">
      {/* 1. Seleção de Modo de Jogo */}
      <section className="fr-panel rounded-2xl overflow-hidden">
        <div className="fr-ribbon px-4 py-2">
          <h2 className="text-xs font-bold">1. Escolha o Modo de Jogo</h2>
        </div>
        <div className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setMode('OSK_SOLO');
              setUseMuscleBots(false);
            }}
            className={`rounded-xl border p-3.5 text-left transition ${
              mode === 'OSK_SOLO'
                ? 'border-red-500 bg-red-950/35 text-zinc-100'
                : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              <Shield className="h-4 w-4 text-red-400" />
              OSK Solo Mode (3 ciclistas)
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Seu Time (Sprinteur, Grimpeur, Rouleur) vs Bot A (3) vs Bot B (Peloton, Baroudeur,
              Puncheur) + Gruppetto · IA por terreno · Météo 2d6 · Super Combativo.
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('OFFICIAL_GRAND_TOUR');
              setUseMuscleBots(true);
            }}
            className={`rounded-xl border p-3.5 text-left transition ${
              mode === 'OFFICIAL_GRAND_TOUR'
                ? 'border-amber-500 bg-amber-950/35 text-zinc-100'
                : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              <CloudSun className="h-4 w-4 text-amber-400" />
              Grand Tour Oficial Solo (2 ciclistas)
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Seu Time (Rouleur + Sprinteur) vs Peloton Team (deck único + 2x Attack! 2/9) + 1 ou 2
              Muscle Teams · Météo oficial (13 tokens).
            </p>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
          {mode === 'OSK_SOLO' ? (
            <>
              <label className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useSpecialists}
                  onChange={(e) => setUseSpecialists(e.target.checked)}
                  className="accent-red-500"
                />
                <span>Usar Especialistas (Grand Tour) nos Bots</span>
              </label>
              <label className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useMuscleBots}
                  onChange={(e) => setUseMuscleBots(e.target.checked)}
                  className="accent-red-500"
                />
                <span>Ativar Muscle Bots (+1/-1 OSK)</span>
              </label>
            </>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5">
              <span className="text-zinc-400">Muscle Teams:</span>
              {([1, 2] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setMuscleTeamCount(n)}
                  className={`rounded px-2.5 py-1 font-bold ${
                    muscleTeamCount === n
                      ? 'bg-amber-500 text-zinc-950'
                      : 'bg-zinc-800 text-zinc-300'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5">
            <span className="text-zinc-400">Météo:</span>
            <select
              value={weatherOverride}
              onChange={(e) => setWeatherOverride(e.target.value as WeatherCondition | 'AUTO')}
              className="bg-transparent text-zinc-100 font-semibold outline-none"
            >
              <option value="AUTO" className="bg-zinc-900">
                Automático (Etapa / 2d6)
              </option>
              {WEATHERS.map((w) => (
                <option key={w} value={w} className="bg-zinc-900">
                  {WEATHER_LABELS[w].name}
                </option>
              ))}
            </select>
          </div>
        </div>
        </div>
      </section>

      {/* 2. Catálogo Organizado por Campeonato */}
      <section className="fr-panel rounded-2xl overflow-hidden">
        <div className="fr-ribbon px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold">
            2. Campeonatos &amp; Etapas ({catalogs.reduce((acc, c) => acc + c.stages.length, 0)}{' '}
            etapas cadastradas)
          </h2>
          <button
            type="button"
            onClick={() => void handleRerollWeather()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-black/25 hover:bg-black/40 border border-white/25 px-2.5 py-0.5 text-[11px] font-bold text-[#fef08a] normal-case tracking-normal font-sans"
          >
            <Dices className="h-3.5 w-3.5" />
            Rolar 2d6 Météo da Etapa Atual
          </button>
        </div>

        <div className="p-4 space-y-3">
        {/* Abas de Campeonato */}
        <div className="flex flex-wrap gap-1.5">
          {catalogs.map((cat) => {
            const active = cat.id === activeCatalog.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCatalog(cat.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'fr-btn-gold'
                    : 'fr-btn-secondary'
                }`}
              >
                <JerseyIcon variant={tourJersey(cat.id)} className="h-4 w-4 shrink-0" />
                <span>
                  {cat.name} ({cat.stages.length})
                </span>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-zinc-100">{activeCatalog.name}</p>
            <p className="text-[11px] text-zinc-400">{activeCatalog.description}</p>
          </div>
          <button
            type="button"
            onClick={() => void handleStartFullChampionship()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-zinc-950 transition shrink-0"
          >
            <Trophy className="h-3.5 w-3.5" />
            Jogar Campeonato Completo (1→{activeCatalog.stages.length})
          </button>
        </div>

        {/* Lista de Etapas do Campeonato Selecionado */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[340px] overflow-y-auto pr-1">
          {activeCatalog.stages.map((stage) => {
            const active = selectedStageId === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setSelectedStageId(stage.id)}
                className={`rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-red-500 bg-zinc-800/90 text-zinc-100'
                    : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs font-bold truncate">
                    E{stage.stageNumber}. {stage.name.split(': ')[1] ?? stage.name}
                  </p>
                  {stage.isTimeTrial && (
                    <span className="rounded bg-amber-500/20 px-1 text-[9px] font-bold text-amber-300">
                      ITT
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-zinc-400 mt-0.5 truncate">{stage.subtitle}</p>
                <div className="flex items-center justify-between gap-1 mt-1">
                  <p className="text-[9px] font-mono text-zinc-500 truncate">
                    {stage.setupTokens.join(' ')}
                  </p>
                  {stage.restDayAfter && (
                    <Coffee className="h-3 w-3 text-emerald-400 shrink-0" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => void handleStartPreset()}
          className="fr-font-display fr-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold uppercase tracking-wide transition"
        >
          <Play className="h-4 w-4" />
          Jogar Apenas Esta Etapa (Avulsa)
        </button>
        </div>
      </section>

      {/* 3. Construtor Rápido por String */}
      <section className="fr-panel rounded-2xl overflow-hidden">
        <div className="fr-ribbon px-4 py-2 flex items-center gap-2">
          <Wrench className="h-4 w-4 text-amber-300" />
          <h2 className="text-xs font-bold">
            3. Ou Cole Qualquer String de Pista dos PDFs (Stage Setup)
          </h2>
        </div>
        <div className="p-4 space-y-3">

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Nome da etapa (ex.: TdF 2026 Etapa 1)"
            className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-red-500"
          />
          <input
            type="text"
            value={customSetup}
            onChange={(e) => setCustomSetup(e.target.value)}
            placeholder="Ex.: 1 2 5b x e n 3 h o 8 9 p j 7b g I S 4 v"
            className="sm:col-span-2 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-sm text-zinc-100 outline-none focus:border-red-500"
          />
        </div>
        <p className="text-[11px] text-zinc-500">
          Dica: use letras minúsculas/maiúsculas (<code className="text-zinc-300">a–u / A–U</code>),
          tiles Peloton (<code className="text-zinc-300">1–9</code> e verso{' '}
          <code className="text-zinc-300">3b, 5b, 6b, 7b, 9b</code>) e Grand Tour (
          <code className="text-zinc-300">v/V, x/X, y/Y, z/Z</code>).
        </p>

        {errorMsg && (
          <p className="rounded-lg border border-red-700/70 bg-red-950/60 px-3 py-2 text-xs text-red-200">
            {errorMsg}
          </p>
        )}

        <button
          type="button"
          onClick={() => void handleStartCustom()}
          className="fr-font-display fr-btn-gold inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wide transition"
        >
          <Play className="h-3.5 w-3.5" />
          Compilar &amp; Iniciar Pista Customizada
        </button>
        </div>
      </section>
    </div>
  );
}
