import { RiderSilhouetteIcon, type RiderSilhouetteClass } from './CyclingIcons';

interface EnergyCardButtonProps {
  readonly value: number;
  readonly label?: string | undefined;
  readonly selected?: boolean | undefined;
  readonly isExhaustion?: boolean | undefined;
  readonly isRedAscent?: boolean | undefined;
  readonly isAttack?: boolean | undefined;
  readonly isMuscle?: boolean | undefined;
  readonly riderClass?: RiderSilhouetteClass | undefined;
  readonly accentColorHex?: string | undefined;
  readonly size?: 'sm' | 'md' | undefined;
  readonly disabled?: boolean | undefined;
  readonly onClick?: (() => void) | undefined;
}

/**
 * Carta física estilizada no padrão visual de Flamme Rouge:
 * - Moldura creme com faixa superior na cor da miniatura
 * - Números em fonte condensada Oswald nos cantos e no centro
 * - Marca d'água da silhueta da classe
 * - Variações canônicas: Exhaustion (2 vermelho escuro), Red Ascent (6▲), Attack! (2/9), Muscle (★)
 */
export function EnergyCardButton({
  value,
  label,
  selected = false,
  isExhaustion = false,
  isRedAscent = false,
  isAttack = false,
  isMuscle = false,
  riderClass = 'ROULEUR',
  accentColorHex = '#9b1b1b',
  size = 'md',
  disabled = false,
  onClick,
}: EnergyCardButtonProps) {
  const displayValue = label ?? (isRedAscent ? `${value}▲` : String(value));
  const dims = size === 'sm' ? 'w-11 h-14 px-1 py-0.5' : 'w-12 h-16 sm:w-14 sm:h-[74px] px-1.5 py-1';
  const mainTextSize = size === 'sm' ? 'text-lg' : 'text-xl sm:text-2xl';
  const cornerTextSize = size === 'sm' ? 'text-[9px]' : 'text-[10px]';

  const interactive = typeof onClick === 'function';
  const baseClass = [
    'fr-energy-card flex flex-col justify-between select-none overflow-hidden',
    dims,
    isExhaustion ? 'fr-exhaustion-card' : '',
    selected ? 'fr-energy-card-selected' : '',
    interactive && !disabled ? 'cursor-pointer' : '',
    disabled ? 'opacity-45 cursor-not-allowed' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {/* Faixa de cor da equipe no topo da carta */}
      <span
        style={{ backgroundColor: isExhaustion ? '#991b1b' : accentColorHex }}
        className="absolute inset-x-0 top-0 h-1.5"
      />

      {/* Marca d'água da silhueta da miniatura */}
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.11]">
        <RiderSilhouetteIcon riderClass={riderClass} className="w-10 h-8" />
      </span>

      {/* Canto superior esquerdo */}
      <div className="relative z-10 flex items-center justify-between leading-none pt-1">
        <span
          className={`fr-font-display font-bold ${cornerTextSize} ${
            isExhaustion
              ? 'text-red-200'
              : isRedAscent
                ? 'text-red-700'
                : 'text-[#2b211a]'
          }`}
        >
          {isAttack ? '2' : displayValue}
        </span>
        {isExhaustion && (
          <span className="text-[8px] font-black uppercase tracking-tighter text-red-300">
            EXH
          </span>
        )}
        {isMuscle && !isExhaustion && (
          <span className="text-[9px] font-black text-amber-600" title="Muscle Card">
            ★
          </span>
        )}
        {isAttack && (
          <span className="fr-font-display text-[9px] font-bold text-red-700">9</span>
        )}
      </div>

      {/* Valor central em destaque */}
      <div className="relative z-10 flex items-center justify-center leading-none">
        <span
          className={`fr-font-display font-bold ${mainTextSize} ${
            isExhaustion
              ? 'text-red-100'
              : isRedAscent
                ? 'text-red-700'
                : 'text-[#1e1712]'
          }`}
        >
          {isAttack ? '2/9' : displayValue}
        </span>
      </div>

      {/* Rodapé da carta */}
      <div className="relative z-10 flex items-center justify-between leading-none">
        <span className="text-[7px] uppercase font-bold tracking-wider opacity-65">
          {isExhaustion ? 'FADIGA' : isAttack ? 'ATK!' : riderClass.slice(0, 3)}
        </span>
        <span className={`fr-font-display font-bold ${cornerTextSize} opacity-75`}>
          {isAttack ? '9' : value}
        </span>
      </div>
    </>
  );

  if (interactive) {
    return (
      <button type="button" disabled={disabled} onClick={onClick} className={baseClass}>
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
}
