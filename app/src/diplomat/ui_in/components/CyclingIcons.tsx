import type { SVGProps } from 'react';
import type { WeatherCondition } from '../../../models/tour';

type IconProps = SVGProps<SVGSVGElement>;

export function JerseyIcon({
  variant,
  ...props
}: IconProps & { readonly variant: 'YELLOW' | 'GREEN' | 'KOM' | 'COMBATIVE' }) {
  const fill =
    variant === 'YELLOW'
      ? '#facc15'
      : variant === 'GREEN'
        ? '#22c55e'
        : variant === 'KOM'
          ? '#f8fafc'
          : '#ef4444';
  const stroke = variant === 'KOM' ? '#dc2626' : '#18181b';

  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M8 3 L10.5 5.5 Q12 6.5 13.5 5.5 L16 3 L20.5 6.5 L18.5 11 L16.5 9.8 L16.5 20.5 L7.5 20.5 L7.5 9.8 L5.5 11 L3.5 6.5 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {variant === 'KOM' && (
        <>
          <circle cx="10.2" cy="10.5" r="1.3" fill="#dc2626" />
          <circle cx="14.2" cy="11.5" r="1.3" fill="#dc2626" />
          <circle cx="11.8" cy="15.5" r="1.3" fill="#dc2626" />
          <circle cx="14.6" cy="17.5" r="1.1" fill="#dc2626" />
        </>
      )}
      {variant === 'COMBATIVE' && (
        <path
          d="M12 9 L13.2 12 L16.2 12.2 L13.8 14.1 L14.6 17 L12 15.3 L9.4 17 L10.2 14.1 L7.8 12.2 L10.8 12 Z"
          fill="#fef08a"
        />
      )}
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
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
          <path d="M6 15h11a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7 6.5 3.5 3.5 0 0 0 6 15Z" />
          <path d="M13 15l-2 4h3l-2 3" stroke="#facc15" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'WIND':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
          <path d="M3 8h11a2.5 2.5 0 1 0-2.5-2.5" strokeLinecap="round" />
          <path d="M3 13h15a2.5 2.5 0 1 1-2.5 2.5" strokeLinecap="round" />
          <path d="M3 18h8" strokeLinecap="round" />
        </svg>
      );
    case 'CLOUD':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
          <path d="M6.5 17h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7 8.5 3.5 3.5 0 0 0 6.5 17Z" />
        </svg>
      );
    case 'SUN':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
          <circle cx="12" cy="12" r="4" fill="currentColor" fillOpacity="0.25" />
          <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1" strokeLinecap="round" />
        </svg>
      );
    case 'HEATWAVE':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
          <circle cx="12" cy="10" r="4" fill="#f97316" fillOpacity="0.4" stroke="#fb923c" />
          <path d="M4 18q2-2 4 0t4 0 4 0 4 0" stroke="#ef4444" strokeLinecap="round" />
          <path d="M4 21q2-2 4 0t4 0 4 0 4 0" stroke="#f97316" strokeLinecap="round" />
        </svg>
      );
  }
}

export function FlammeRougePennant(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M5 3v18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M6 4.5 L20 9.5 L6 14.5 Z" fill="#dc2626" />
      <circle cx="10.5" cy="9.5" r="1.8" fill="#facc15" />
    </svg>
  );
}
