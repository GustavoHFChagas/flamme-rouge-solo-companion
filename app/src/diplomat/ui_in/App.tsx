import { useEffect, useState } from 'react';
import { CloudSun, Flag, Shield, Trophy } from 'lucide-react';
import type { TourController } from '../../controllers/tour_controller';
import type { GameMode, TourCampaign } from '../../models/tour';

interface AppProps {
  readonly controller: TourController;
}

export function App({ controller }: AppProps) {
  const [campaign, setCampaign] = useState<TourCampaign | null>(null);

  useEffect(() => {
    void controller.loadOrCreateCampaign().then(setCampaign);
  }, [controller]);

  const handleModeChange = (mode: GameMode) => {
    void controller.switchMode(mode).then(setCampaign);
  };

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100 flex flex-col">
      <header className="border-b border-red-900/40 bg-zinc-900/85 backdrop-blur px-4 py-3">
        <div className="mx-auto max-w-4xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-700/20 border border-red-600/50 text-red-500">
              <Flag className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-red-400 font-semibold">
                Flamme Rouge
              </p>
              <h1 className="text-base font-bold text-zinc-100">
                Grand Tour &amp; OSK Solo Companion
              </h1>
            </div>
          </div>
          {campaign && (
            <span className="rounded-full border border-amber-500/40 bg-amber-950/50 px-3 py-1 text-xs font-semibold text-amber-300">
              Etapa {campaign.currentStageNumber} · {campaign.currentWeather}
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 p-4 space-y-4">
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 space-y-4">
          <div className="flex items-center gap-2 text-amber-400">
            <Trophy className="h-5 w-5" />
            <h2 className="text-base font-semibold">
              Fundação PWA + Arquitetura Diplomática pronta
            </h2>
          </div>
          <p className="text-sm text-zinc-300 leading-relaxed">
            Estrutura offline-first pronta para Chrome (Linux) e Android com suporte nativo aos dois
            modos de jogo (<strong>OSK Solo</strong> com times de 3 ciclistas + Gruppetto e{' '}
            <strong>Grand Tour Oficial Solo</strong> com times de 2 ciclistas + Peloton/Muscle Teams),
            usando suas cartas físicas na mesa.
          </p>

          {campaign && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleModeChange('OSK_SOLO')}
                className={`rounded-xl border p-3.5 text-left transition ${
                  campaign.config.mode === 'OSK_SOLO'
                    ? 'border-red-500 bg-red-950/40 text-zinc-100'
                    : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <Shield className="h-4 w-4 text-red-400" />
                  Modo OSK Solo (3 ciclistas)
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  Sprinteur + Grimpeur + Rouleur vs 2 Times Bot + Gruppetto · Météo 2d6 · Super
                  Combativo
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleModeChange('OFFICIAL_GRAND_TOUR')}
                className={`rounded-xl border p-3.5 text-left transition ${
                  campaign.config.mode === 'OFFICIAL_GRAND_TOUR'
                    ? 'border-amber-500 bg-amber-950/40 text-zinc-100'
                    : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <CloudSun className="h-4 w-4 text-amber-400" />
                  Grand Tour Oficial (2 ciclistas)
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  Rouleur + Sprinteur vs Peloton Team + Muscle Teams · Tour Points + GC/Sprint/KOM
                </p>
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
