import { Trophy } from 'lucide-react';
import { formatGcGap, formatStageDelta } from '../../../adapters/championship_adapter';
import { isLightRiderColor } from '../../../adapters/race_adapter';
import type { RiderProfile } from '../../../models/tour';
import { JerseyIcon, RiderSilhouetteIcon } from './CyclingIcons';

export interface PodiumEntry {
  readonly rank: 1 | 2 | 3;
  readonly name: string;
  readonly shortCode: string;
  readonly colorHex: string;
  readonly profile: RiderProfile;
  readonly timeSeconds: number;
  readonly isStageDelta?: boolean;
  readonly subtitle?: string;
}

interface PodiumBannerProps {
  readonly title: string;
  readonly subtitle: string;
  readonly jerseyVariant: 'YELLOW' | 'PINK' | 'RED' | 'GREEN';
  readonly entries: readonly PodiumEntry[];
}

export function PodiumBanner({ title, subtitle, jerseyVariant, entries }: PodiumBannerProps) {
  const first = entries.find((e) => e.rank === 1);
  const second = entries.find((e) => e.rank === 2);
  const third = entries.find((e) => e.rank === 3);

  if (!first) return null;

  const renderStep = (entry: PodiumEntry | undefined, place: 1 | 2 | 3) => {
    if (!entry) return <div className="flex-1" />;
    const lightText = !isLightRiderColor(entry.colorHex);
    const heightClass = place === 1 ? 'min-h-[118px]' : place === 2 ? 'min-h-[96px]' : 'min-h-[84px]';
    const stepBg =
      place === 1
        ? 'bg-gradient-to-b from-[#eab308] to-[#b45309] text-[#1e1712] border-[#713f12]'
        : place === 2
          ? 'bg-gradient-to-b from-[#d4d4d8] to-[#71717a] text-[#18181b] border-[#3f3f46]'
          : 'bg-gradient-to-b from-[#d97706] to-[#78350f] text-[#fffbeb] border-[#451a03]';

    return (
      <div className="flex-1 flex flex-col items-center justify-end gap-1.5 min-w-0">
        {/* Ciclista em cima do degrau */}
        <div className="flex flex-col items-center gap-0.5 text-center max-w-full px-1">
          <div className="flex items-center gap-1">
            {place === 1 && <JerseyIcon variant={jerseyVariant} className="h-6 w-6 shrink-0" />}
            <RiderSilhouetteIcon
              riderClass={entry.profile}
              accentHex={entry.colorHex}
              className={place === 1 ? 'h-8 w-10' : 'h-6 w-8'}
            />
          </div>
          <span
            style={{ backgroundColor: entry.colorHex }}
            className={`fr-font-display px-2 py-0.5 text-[10px] font-bold border border-black/45 ${
              entry.profile === 'SPRINTEUR' ? 'rounded-[3px]' : 'rounded-full'
            } ${lightText ? 'text-white' : 'text-zinc-950'}`}
          >
            {entry.shortCode}
          </span>
          <p className="text-xs font-extrabold fr-text-ink truncate max-w-full">{entry.name}</p>
          <p className="text-[10px] font-mono font-bold fr-text-muted">
            {entry.isStageDelta
              ? formatStageDelta(entry.timeSeconds)
              : formatGcGap(entry.timeSeconds)}
          </p>
        </div>

        {/* Degrau do Pódio */}
        <div
          className={`w-full rounded-t-xl border-2 border-b-0 flex flex-col items-center justify-center p-2 shadow-inner ${heightClass} ${stepBg}`}
        >
          <span className="fr-font-display text-2xl sm:text-3xl font-bold leading-none">
            {place}º
          </span>
          {entry.subtitle && (
            <span className="text-[10px] font-bold opacity-90 text-center leading-tight mt-0.5">
              {entry.subtitle}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <section className="fr-panel rounded-2xl overflow-hidden border-2 border-[#b47b09]">
      <div className="fr-ribbon px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-300" />
          <h3 className="text-sm font-bold">{title}</h3>
        </div>
        <span className="text-[11px] text-[#fde68a] normal-case tracking-normal font-sans">
          {subtitle}
        </span>
      </div>

      <div className="px-3 pt-4 pb-0 sm:px-6 flex items-end justify-center gap-2 sm:gap-4 max-w-2xl mx-auto">
        {renderStep(second, 2)}
        {renderStep(first, 1)}
        {renderStep(third, 3)}
      </div>
    </section>
  );
}
