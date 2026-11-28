import React from 'react';

/**
 * Telltale glyphs in the language of a real instrument cluster (ISO-style): one
 * 32-unit grid, one heavy stroke weight, solid where the real lamp is solid. They
 * take the current text colour, so a lamp's colour is just its CSS `color`.
 */
type IconProps = { className?: string };

const Glyph: React.FC<IconProps & { children: React.ReactNode }> = ({ className, children }) => (
  <svg viewBox="0 0 32 32" className={className} fill="currentColor" aria-hidden="true">
    {children}
  </svg>
);

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round' as const };
const DROP = 'M16 2c1.6 2.4 2.4 3.8 2.4 5a2.4 2.4 0 01-4.8 0c0-1.2.8-2.6 2.4-5z';
const ENGINE = 'M9 8h9v2.5h-3V12h5.5l2.5 3h2v-3h3v11h-3v-3h-2l-3.5 4H11l-3-3H6.5v3H3.5V13h3v3H8v-4h4v-1.5H9z';

const ChainLinks = () => (
  <>
    <g {...S}>
      <rect x="2.5" y="10" width="15" height="12" rx="6" />
      <rect x="14.5" y="10" width="15" height="12" rx="6" />
    </g>
    <circle cx="8.5" cy="16" r="2" />
    <circle cx="23.5" cy="16" r="2" />
  </>
);

const BrakeLamp = () => (
  <>
    <circle cx="16" cy="16" r="8.5" {...S} />
    <path {...S} d="M5 7.5a13 13 0 000 17M27 7.5a13 13 0 010 17" />
    <path {...S} strokeWidth={3} d="M16 11v6" />
    <circle cx="16" cy="20.6" r="1.7" />
  </>
);

const EngineOil: React.FC<IconProps> = ({ className }) => (
  <Glyph className={className}>
    <path d="M3 13h5l2.5-2.5h9.5L28 7l1.4 1.6-6.9 7.4v5.5H10.3L6.6 18H3z" />
    <path d="M29 19c1.3 2 2 3.2 2 4.2a2 2 0 01-4 0c0-1 .7-2.2 2-4.2z" />
    <rect x="12" y="7.5" width="5" height="3" rx="1" />
  </Glyph>
);

const TyrePressure: React.FC<IconProps> = ({ className }) => (
  <Glyph className={className}>
    <path {...S} d="M8.5 5.5C5 9 4 17 7.5 24.5h17C28 17 27 9 23.5 5.5" />
    <path {...S} d="M7 27.5l2-3M12 28l1-3.5M20 28l-1-3.5M25 27.5l-2-3" />
    <path {...S} strokeWidth={3} d="M16 9v8" />
    <circle cx="16" cy="21" r="1.8" />
  </Glyph>
);

const ChainLube: React.FC<IconProps> = ({ className }) => (
  <Glyph className={className}>
    <ChainLinks />
    <path d={DROP} />
  </Glyph>
);

const ChainSlack: React.FC<IconProps> = ({ className }) => (
  <Glyph className={className}>
    <ChainLinks />
    <path {...S} strokeWidth={2.4} d="M16 3v5M13.5 5.5L16 3l2.5 2.5M16 29v-5M13.5 26.5L16 29l2.5-2.5" />
  </Glyph>
);

const Battery: React.FC<IconProps> = ({ className }) => (
  <Glyph className={className}>
    <rect x="3" y="9" width="26" height="17" rx="2" {...S} />
    <rect x="7" y="5" width="5" height="4" />
    <rect x="20" y="5" width="5" height="4" />
    <path {...S} d="M7.5 17.5h5M20 17.5h5M22.5 15v5" />
  </Glyph>
);

const Brake: React.FC<IconProps> = ({ className }) => (
  <Glyph className={className}>
    <BrakeLamp />
  </Glyph>
);

const BrakeFluid: React.FC<IconProps> = ({ className }) => (
  <Glyph className={className}>
    <BrakeLamp />
    <path d={DROP} transform="translate(17.4 19.4) scale(.6)" />
  </Glyph>
);

const Engine: React.FC<IconProps> = ({ className }) => (
  <Glyph className={className}>
    <path d={ENGINE} />
  </Glyph>
);

const SparkPlug: React.FC<IconProps> = ({ className }) => (
  <Glyph className={className}>
    <path d="M13 2h6v4h-6zM11.5 7h9v4h-9zM12.5 12h7l-1 9h-5z" />
    <path {...S} strokeWidth={2.4} d="M16 21v5M12 29h6" />
    <path {...S} strokeWidth={2.4} d="M18 26v3" />
  </Glyph>
);

const Service: React.FC<IconProps> = ({ className }) => (
  <Glyph className={className}>
    <path d="M21.5 3a7 7 0 00-6.6 9.3L4.4 22.8a2.4 2.4 0 003.4 3.4L18.3 15.7A7 7 0 0028.6 9l-4 4-3.7-.9-.9-3.7 4-4A7 7 0 0021.5 3z" />
  </Glyph>
);

const AirFilter: React.FC<IconProps> = ({ className }) => (
  <Glyph className={className}>
    <rect x="4" y="6" width="24" height="20" rx="2.5" {...S} />
    <path {...S} strokeWidth={2.4} strokeLinejoin="round" d="M8 11l2.5 10 2.5-10 2.5 10 2.5-10 2.5 10 2.5-10" />
  </Glyph>
);

const Wash: React.FC<IconProps> = ({ className }) => (
  <Glyph className={className}>
    <path d="M10 3c3 4.4 4.5 7 4.5 9a4.5 4.5 0 01-9 0c0-2 1.5-4.6 4.5-9zM22 9c3 4.4 4.5 7 4.5 9a4.5 4.5 0 01-9 0c0-2 1.5-4.6 4.5-9z" />
    <path {...S} d="M4 27h24" />
  </Glyph>
);

const Fuel: React.FC<IconProps> = ({ className }) => (
  <Glyph className={className}>
    <path fillRule="evenodd" d="M5 4h13v24H5zM8 7v6h7V7z" />
    <path {...S} strokeWidth={2.4} strokeLinejoin="round" d="M18 14h3v9a2 2 0 004 0V11l-3-4" />
    <path {...S} d="M3 28h17" />
  </Glyph>
);

const ForkOil: React.FC<IconProps> = ({ className }) => (
  <Glyph className={className}>
    <path {...S} d="M11 3v16M21 3v16" />
    <rect x="8" y="17" width="6" height="11" rx="2" />
    <rect x="18" y="17" width="6" height="11" rx="2" />
    <path {...S} d="M8 8h16" />
  </Glyph>
);

const TyreBalance: React.FC<IconProps> = ({ className }) => (
  <Glyph className={className}>
    <circle cx="16" cy="16" r="11" {...S} />
    <circle cx="16" cy="16" r="3" />
    <rect x="23" y="7.5" width="3" height="5" rx="1" transform="rotate(45 24.5 10)" />
    <rect x="6" y="19.5" width="3" height="5" rx="1" transform="rotate(45 7.5 22)" />
  </Glyph>
);

const ClutchFreePlay: React.FC<IconProps> = ({ className }) => (
  <Glyph className={className}>
    <path {...S} strokeWidth={4} d="M8 10h18" />
    <circle cx="8" cy="10" r="3" />
    <path {...S} strokeWidth={2.4} strokeLinejoin="round" d="M12 22h12M15 19l-3 3 3 3M21 19l3 3-3 3" />
  </Glyph>
);

export const CareIcons: Record<string, React.FC<IconProps>> = {
  service: Service,
  'spark-plug': SparkPlug,
  'engine-oil': EngineOil,
  'brake-fluid': BrakeFluid,
  'throttle-body': Engine,
  'air-filter': AirFilter,
  battery: Battery,
  'brake-front': Brake,
  'brake-rear': Brake,
  'tyre-pressure': TyrePressure,
  'tyre-balance': TyreBalance,
  'chain-lube': ChainLube,
  'chain-slack': ChainSlack,
  'clutch-freeplay': ClutchFreePlay,
  'fork-oil': ForkOil,
  'routine-check': Engine,
  wash: Wash,
  fuel: Fuel,
};
