import type { SVGProps } from 'react';
import type { RiderProfile, WeatherCondition } from '../../../models/tour';
import type { MeteoTokenType } from '../../../models/track';

type IconProps = SVGProps<SVGSVGElement>;
export type RiderSilhouetteClass = RiderProfile | 'GRUPPETTO';

/**
 * Silhueta autêntica das miniaturas de Flamme Rouge diferenciando postura por classe:
 * - Sprinteur: em pé nos pedais (ataque explosivo fora do selim)
 * - Rouleur: agachado no guidão (postura aerodinâmica de rodador)
 * - Grimpeur: inclinado em rampa de subida
 * - Baroudeur / Puncheur: ataque solo com linhas de velocidade
 * - Peloton / Gruppetto: dupla/grupo compacto em formação
 */
export function RiderSilhouetteIcon({
  riderClass,
  accentHex = 'currentColor',
  ...props
}: IconProps & {
  readonly riderClass: RiderSilhouetteClass;
  readonly accentHex?: string;
}) {
  if (riderClass === 'SPRINTEUR') {
    return (
      <svg viewBox="0 0 36 28" fill="none" {...props}>
        {/* Rodas */}
        <circle cx="8.5" cy="20.5" r="5.2" stroke="currentColor" strokeWidth="2" />
        <circle cx="27" cy="20.5" r="5.2" stroke="currentColor" strokeWidth="2" />
        {/* Quadro */}
        <path
          d="M8.5 20.5 L17 20.5 L22.5 12.5 L27 20.5 M17 20.5 L14.5 13 L22.5 12.5 M22.5 12.5 L25 9.8 L28.5 10.2"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Ciclista EM PÉ fora do selim (Sprinteur) */}
        <circle cx="23.5" cy="5.2" r="2.3" fill={accentHex} stroke="currentColor" strokeWidth="1" />
        <path
          d="M15.5 11.2 L20.5 7.4 L25.5 10.2 M18.5 9.2 L16.2 15.2 L19.2 19.2 M16.2 15.2 L13.8 18.8"
          stroke={accentHex}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (riderClass === 'GRIMPEUR') {
    return (
      <svg viewBox="0 0 36 28" fill="none" {...props}>
        {/* Rampa inclinada */}
        <path d="M2 26 L34 15" stroke="#b91c1c" strokeWidth="1.4" strokeDasharray="2.5 2" />
        <g transform="rotate(-14 18 16)">
          <circle cx="9" cy="20" r="4.8" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="26.5" cy="20" r="4.8" stroke="currentColor" strokeWidth="1.9" />
          <path
            d="M9 20 L17 20 L22 13 L26.5 20 M17 20 L14.5 13.5 L22 13 M22 13 L24.5 10.5 L27.5 11"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="22.8" cy="6.2" r="2.2" fill={accentHex} stroke="currentColor" strokeWidth="1" />
          <path
            d="M14.5 12 L20 8.5 L24.8 10.8 M17.5 10.5 L15.5 16 L18 19.5"
            stroke={accentHex}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    );
  }

  if (riderClass === 'PELOTON' || riderClass === 'GRUPPETTO') {
    return (
      <svg viewBox="0 0 36 28" fill="none" {...props}>
        {/* Ciclista de trás */}
        <g opacity="0.5" transform="translate(-4 -1)">
          <circle cx="11" cy="20.5" r="4.5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="23.5" cy="20.5" r="4.5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="20.5" cy="8.5" r="2" fill="currentColor" />
          <path d="M13 13.5 L18.5 10.5 L22.5 12.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </g>
        {/* Ciclista da frente */}
        <g transform="translate(3 0)">
          <circle cx="10.5" cy="20.5" r="4.8" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="25.5" cy="20.5" r="4.8" stroke="currentColor" strokeWidth="1.9" />
          <path
            d="M10.5 20.5 L17.5 20.5 L22 13.5 L25.5 20.5 M17.5 20.5 L15 14 L22 13.5"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="22" cy="8.2" r="2.2" fill={accentHex} stroke="currentColor" strokeWidth="1" />
          <path
            d="M14 13 L19.5 10 L24 12.5 M16.5 11.8 L15.5 16.8 L18.5 19.8"
            stroke={accentHex}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    );
  }

  // ROULEUR, BAROUDEUR, PUNCHEUR — postura aerodinâmica agachada no guidão
  const hasSpeedLines = riderClass === 'BAROUDEUR' || riderClass === 'PUNCHEUR';
  return (
    <svg viewBox="0 0 36 28" fill="none" {...props}>
      {hasSpeedLines && (
        <path
          d="M1.5 9.5 H6.5 M0.5 13.5 H5"
          stroke={accentHex}
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.75"
        />
      )}
      <circle cx="9" cy="20.5" r="5.2" stroke="currentColor" strokeWidth="2" />
      <circle cx="27" cy="20.5" r="5.2" stroke="currentColor" strokeWidth="2" />
      <path
        d="M9 20.5 L17 20.5 L22.5 13 L27 20.5 M17 20.5 L14 13.5 L22.5 13 M22.5 13 L25.5 10.5 L28.5 12"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Ciclista AGACHADO (Rouleur aero) */}
      <circle cx="24.5" cy="8.3" r="2.2" fill={accentHex} stroke="currentColor" strokeWidth="1" />
      <path
        d="M13 12.8 L20.5 9.8 L26 11.8 M16.5 12 L15 16.8 L18.5 19.8"
        stroke={accentHex}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Ícones oficiais canônicos da expansão Flamme Rouge: Météo:
 * - TAILWIND: carta azul com "+1"
 * - HEADWIND: carta vermelha com "-1"
 * - CROSSWIND: círculo de proibição vermelho sobre linhas de vácuo
 * - WET: círculo branco com borda vermelha e gota preta
 */
export function MeteoTokenIcon({
  token,
  ...props
}: IconProps & { readonly token: MeteoTokenType | 'FOG' | 'FAIR' }) {
  switch (token) {
    case 'TAILWIND':
      return (
        <svg viewBox="0 0 28 28" fill="none" {...props}>
          <rect
            x="4"
            y="3"
            width="16"
            height="21"
            rx="3"
            transform="rotate(-8 12 13)"
            fill="#93c5fd"
            stroke="#1e3a8a"
            strokeWidth="1.6"
          />
          <rect
            x="8"
            y="4"
            width="16"
            height="21"
            rx="3"
            transform="rotate(5 16 14)"
            fill="#dbeafe"
            stroke="#1e3a8a"
            strokeWidth="1.7"
          />
          <text
            x="16"
            y="18.5"
            textAnchor="middle"
            fontSize="11"
            fontWeight="900"
            fontFamily="Oswald, sans-serif"
            fill="#1e3a8a"
          >
            +1
          </text>
        </svg>
      );
    case 'HEADWIND':
      return (
        <svg viewBox="0 0 28 28" fill="none" {...props}>
          <rect
            x="4"
            y="3"
            width="16"
            height="21"
            rx="3"
            transform="rotate(-8 12 13)"
            fill="#fca5a5"
            stroke="#7f1d1d"
            strokeWidth="1.6"
          />
          <rect
            x="8"
            y="4"
            width="16"
            height="21"
            rx="3"
            transform="rotate(5 16 14)"
            fill="#991b1b"
            stroke="#450a0a"
            strokeWidth="1.7"
          />
          <text
            x="16"
            y="18.5"
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="900"
            fontFamily="Oswald, sans-serif"
            fill="#fef2f2"
          >
            -1
          </text>
        </svg>
      );
    case 'CROSSWIND':
      return (
        <svg viewBox="0 0 28 28" fill="none" {...props}>
          <circle cx="14" cy="14" r="11" fill="#fffaf0" stroke="#b91c1c" strokeWidth="2.6" />
          <path
            d="M7.5 11.5 H19 M9 14.5 H20.5 M8 17.5 H16.5"
            stroke="#1e293b"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path d="M6.8 6.8 L21.2 21.2" stroke="#b91c1c" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'WET':
      return (
        <svg viewBox="0 0 28 28" fill="none" {...props}>
          <circle cx="14" cy="14" r="11" fill="#fffaf0" stroke="#b91c1c" strokeWidth="2.6" />
          <path
            d="M14 6.5 C14 6.5 9.2 12.6 9.2 16.2 A4.8 4.8 0 0 0 18.8 16.2 C18.8 12.6 14 6.5 14 6.5 Z"
            fill="#18181b"
          />
          <path
            d="M12.2 15.8 A2 2 0 0 0 14 17.8"
            stroke="#fffaf0"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'FOG':
      return (
        <svg viewBox="0 0 28 28" fill="none" {...props}>
          <circle cx="14" cy="14" r="11" fill="#f3e8ff" stroke="#7e22ce" strokeWidth="2.2" />
          <path
            d="M7 11.5 H21 M6 15 H19 M8 18.5 H21"
            stroke="#6b21a8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 28 28" fill="none" {...props}>
          <circle cx="14" cy="14" r="10.5" fill="#fef9c3" stroke="#ca8a04" strokeWidth="2" />
          <circle cx="14" cy="14" r="4.5" fill="#eab308" />
        </svg>
      );
  }
}

/**
 * Badges oficiais de Terreno do manual Flamme Rouge:
 * - ASCENT: círculo vermelho (5) máx.
 * - DESCENT: quadrado azul [5] mín.
 * - SUPPLY: quadrado azul-claro [4] mín.
 * - COBBLESTONES: paralelepípedos marrons + aviso sem vácuo
 * - ROUNDABOUT: sinalização de rotatória
 */
export function TerrainBadgeIcon({
  terrain,
  ...props
}: IconProps & {
  readonly terrain: 'ASCENT' | 'DESCENT' | 'SUPPLY' | 'COBBLESTONES' | 'ROUNDABOUT' | 'FLAT';
}) {
  switch (terrain) {
    case 'ASCENT':
      return (
        <svg viewBox="0 0 26 26" fill="none" {...props}>
          <circle cx="13" cy="13" r="10.5" fill="#b91c1c" stroke="#450a0a" strokeWidth="1.8" />
          <text
            x="13"
            y="17.2"
            textAnchor="middle"
            fontSize="13"
            fontWeight="900"
            fontFamily="Oswald, sans-serif"
            fill="#fffaf0"
          >
            5
          </text>
        </svg>
      );
    case 'DESCENT':
      return (
        <svg viewBox="0 0 26 26" fill="none" {...props}>
          <rect x="3" y="3" width="20" height="20" rx="3" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="1.8" />
          <text
            x="13"
            y="17.5"
            textAnchor="middle"
            fontSize="13"
            fontWeight="900"
            fontFamily="Oswald, sans-serif"
            fill="#eff6ff"
          >
            5
          </text>
        </svg>
      );
    case 'SUPPLY':
      return (
        <svg viewBox="0 0 26 26" fill="none" {...props}>
          <rect x="3" y="3" width="20" height="20" rx="3" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.8" />
          <text
            x="13"
            y="17.5"
            textAnchor="middle"
            fontSize="13"
            fontWeight="900"
            fontFamily="Oswald, sans-serif"
            fill="#082f49"
          >
            4
          </text>
        </svg>
      );
    case 'COBBLESTONES':
      return (
        <svg viewBox="0 0 26 26" fill="none" {...props}>
          <rect x="2.5" y="4" width="21" height="18" rx="3" fill="#7c5332" stroke="#3b2413" strokeWidth="1.6" />
          <rect x="5" y="6.5" width="7" height="4.5" rx="1" fill="#a97b50" />
          <rect x="14" y="6.5" width="7" height="4.5" rx="1" fill="#9a6c43" />
          <rect x="7" y="13.5" width="8" height="4.5" rx="1" fill="#b4865a" />
          <rect x="17" y="13.5" width="4" height="4.5" rx="1" fill="#8f623b" />
        </svg>
      );
    case 'ROUNDABOUT':
      return (
        <svg viewBox="0 0 26 26" fill="none" {...props}>
          <circle cx="13" cy="13" r="10.5" fill="#1e40af" stroke="#172554" strokeWidth="1.6" />
          <circle cx="13" cy="13" r="5" stroke="#ffffff" strokeWidth="2.2" strokeDasharray="7 3" />
          <path d="M16.5 8 L18.5 11.5 L14.5 11 Z" fill="#ffffff" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 26 26" fill="none" {...props}>
          <rect x="2.5" y="6" width="21" height="14" rx="2.5" fill="#6b7280" stroke="#27272a" strokeWidth="1.6" />
          <path d="M5 13 H21" stroke="#e5e7eb" strokeWidth="1.6" strokeDasharray="3 2.5" />
        </svg>
      );
  }
}

export function JerseyIcon({
  variant,
  ...props
}: IconProps & {
  readonly variant: 'YELLOW' | 'GREEN' | 'KOM' | 'COMBATIVE' | 'PINK' | 'RED';
}) {
  const fill =
    variant === 'YELLOW'
      ? '#facc15'
      : variant === 'GREEN'
        ? '#16a34a'
        : variant === 'KOM'
          ? '#fffdf7'
          : variant === 'PINK'
            ? '#f472b6'
            : variant === 'RED'
              ? '#dc2626'
              : '#b91c1c';
  const stroke = variant === 'KOM' ? '#b91c1c' : '#261812';

  return (
    <svg viewBox="0 0 28 28" fill="none" {...props}>
      <path
        d="M9 3.5 L12 6.2 Q14 7.4 16 6.2 L19 3.5 L24.5 7.5 L22 12.8 L19.5 11.4 L19.5 24 L8.5 24 L8.5 11.4 L6 12.8 L3.5 7.5 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Zíper clássico vintage */}
      <path d="M14 7 V11.5" stroke={stroke} strokeWidth="1.2" opacity="0.55" />
      {variant === 'KOM' && (
        <>
          <circle cx="11.2" cy="12" r="1.6" fill="#dc2626" />
          <circle cx="16.8" cy="13" r="1.6" fill="#dc2626" />
          <circle cx="13.5" cy="17.5" r="1.6" fill="#dc2626" />
          <circle cx="17" cy="20.5" r="1.4" fill="#dc2626" />
          <circle cx="10.8" cy="20.5" r="1.3" fill="#dc2626" />
        </>
      )}
      {variant === 'COMBATIVE' && (
        <>
          <rect x="9.8" y="12.5" width="8.4" height="6.2" rx="1" fill="#fffaf0" stroke="#261812" strokeWidth="0.9" />
          <text
            x="14"
            y="17.3"
            textAnchor="middle"
            fontSize="5.2"
            fontWeight="900"
            fontFamily="Oswald, sans-serif"
            fill="#b91c1c"
          >
            123
          </text>
        </>
      )}
    </svg>
  );
}

/**
 * Lanterne Rouge — ícone clássico da lanterna vermelha (último colocado da GC)
 */
export function LanterneRougeIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M9 4.5 H15 M12 2.5 V4.5" stroke="#991b1b" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="7" y="6.5" width="10" height="12" rx="2.5" fill="#dc2626" stroke="#450a0a" strokeWidth="1.6" />
      <rect x="9.5" y="9" width="5" height="7" rx="1" fill="#fef08a" />
      <path d="M8 20.5 H16" stroke="#450a0a" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function SlipstreamIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 26 26" fill="none" {...props}>
      <path
        d="M3 8.5 H14 M5 13 H19 M3 17.5 H13"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M16 9.5 L21.5 13 L16 16.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ExhaustionIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="4" y="2.5" width="16" height="19" rx="2.5" fill="#7f1d1d" stroke="#fecaca" strokeWidth="1.5" />
      <text
        x="12"
        y="16"
        textAnchor="middle"
        fontSize="12"
        fontWeight="900"
        fontFamily="Oswald, sans-serif"
        fill="#fef2f2"
      >
        2
      </text>
    </svg>
  );
}

export function WeatherBadgeIcon({
  weather,
  ...props
}: IconProps & { readonly weather: WeatherCondition }) {
  switch (weather) {
    case 'STORM':
      return (
        <svg viewBox="0 0 24 24" fill="none" {...props}>
          <circle cx="12" cy="12" r="10.5" fill="#1e293b" stroke="#64748b" strokeWidth="1.4" />
          <path d="M6.5 13.5h10a3.2 3.2 0 0 0 .6-6.3A4.6 4.6 0 0 0 7.5 6.8 2.9 2.9 0 0 0 6.5 13.5Z" fill="#cbd5e1" />
          <path d="M13 13.5l-2 3.8h2.5l-1.8 3.2" stroke="#facc15" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'WIND':
      return (
        <svg viewBox="0 0 24 24" fill="none" {...props}>
          <circle cx="12" cy="12" r="10.5" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.4" />
          <path d="M5 9.5h9a2 2 0 1 0-2-2" stroke="#0369a1" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M5 13.5h12.5a2 2 0 1 1-2 2" stroke="#0284c7" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M5 17h6.5" stroke="#0369a1" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'CLOUD':
      return (
        <svg viewBox="0 0 24 24" fill="none" {...props}>
          <circle cx="12" cy="12" r="10.5" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.4" />
          <path d="M6.8 15.8h10a3.3 3.3 0 0 0 .6-6.5A4.6 4.6 0 0 0 8 8.8 3 3 0 0 0 6.8 15.8Z" fill="#ffffff" stroke="#475569" strokeWidth="1.4" />
        </svg>
      );
    case 'SUN':
      return (
        <svg viewBox="0 0 24 24" fill="none" {...props}>
          <circle cx="12" cy="12" r="10.5" fill="#fef3c7" stroke="#d97706" strokeWidth="1.4" />
          <circle cx="12" cy="12" r="4.2" fill="#f59e0b" />
          <path d="M12 4.2v2M12 17.8v2M4.2 12h2M17.8 12h2M6.5 6.5l1.4 1.4M16.1 16.1l1.4 1.4M6.5 17.5l1.4-1.4M16.1 7.9l1.4-1.4" stroke="#b45309" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'HEATWAVE':
      return (
        <svg viewBox="0 0 24 24" fill="none" {...props}>
          <circle cx="12" cy="12" r="10.5" fill="#fee2e2" stroke="#b91c1c" strokeWidth="1.4" />
          <circle cx="12" cy="9.5" r="3.8" fill="#ea580c" />
          <path d="M5.5 16q2-1.8 4 0t4 0 4 0" stroke="#dc2626" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M6.5 19q2-1.6 3.5 0t3.5 0 3.5 0" stroke="#ea580c" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
  }
}

export function FlammeRougePennant(props: IconProps) {
  return (
    <svg viewBox="0 0 26 26" fill="none" {...props}>
      <path d="M4.5 3.5 V22.5" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
      <path
        d="M5.5 4.8 L22 10.2 L5.5 15.6 Z"
        fill="#b91c1c"
        stroke="#261812"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle cx="10.8" cy="10.2" r="2.2" fill="#facc15" />
    </svg>
  );
}
