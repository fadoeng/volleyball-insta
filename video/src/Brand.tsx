import React from 'react';
import { C, FONT_HEAD } from './theme';

// Ball aus dem Vereinslogo (brand/src/logo.js), hier als eigenständiger Ball.
const Seam: React.FC = () => (
  <>
    <path d="M0,0 C-3,-14 -6,-28 -13,-42" />
    <path d="M-6,-21 C8,-29 30,-24 44,-8" />
  </>
);

export const BallMark: React.FC<{ fill: string; seam: string; rotate?: number }> = ({ fill, seam, rotate = 0 }) => (
  <svg viewBox="-50 -50 100 100" style={{ width: '100%', height: '100%', display: 'block', overflow: 'visible' }}>
    <circle r="48" fill={fill} />
    <g transform={`rotate(${rotate})`} fill="none" stroke={seam} strokeWidth={6.5} strokeLinecap="round">
      <g><Seam /></g>
      <g transform="rotate(120)"><Seam /></g>
      <g transform="rotate(240)"><Seam /></g>
    </g>
  </svg>
);

export type Pt = { x: number; y: number };

// Ball an Position p (Mittelpunkt). Optional mit Bewegungsspur aus früheren Positionen.
export const Ball: React.FC<{
  at: (f: number) => Pt | null;
  frame: number;
  size: number;
  fill: string;
  seam: string;
  spin?: number;
  trail?: boolean;
}> = ({ at, frame, size, fill, seam, spin = 9, trail = true }) => {
  const steps = trail ? [6, 4, 2, 0] : [0];
  return (
    <>
      {steps.map((back) => {
        const p = at(frame - back);
        if (!p) return null;
        const ghost = back > 0;
        // Squash & Stretch: der Ball zieht sich in Flugrichtung lang, je schneller er ist
        const prev = at(frame - back - 1);
        const dx = prev ? p.x - prev.x : 0;
        const dy = prev ? p.y - prev.y : 0;
        const speed = Math.hypot(dx, dy);
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        const stretch = Math.min(1 + speed / 110, 1.5);
        return (
          <div
            key={back}
            style={{
              position: 'absolute',
              left: p.x - size / 2,
              top: p.y - size / 2,
              width: size,
              height: size,
              opacity: ghost ? 0.18 - back * 0.02 : 1,
              transform: `rotate(${angle}deg) scale(${stretch}, ${1 / stretch})`,
            }}
          >
            {ghost ? (
              <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: fill }} />
            ) : (
              <BallMark fill={fill} seam={seam} rotate={frame * spin} />
            )}
          </div>
        );
      })}
    </>
  );
};

// Vereinslogo, gleiche Geometrie wie brand/src/logo.js
export const Logo: React.FC<{ bg: string; ink: string; size: number; id: string }> = ({ bg, ink, size, id }) => (
  <svg viewBox="0 0 200 200" style={{ width: size, height: size, display: 'block', flex: 'none' }}>
    <defs>
      <path id={`${id}-top`} d="M32,100 A68,68 0 0 1 168,100" />
      <path id={`${id}-bot`} d="M13,100 A87,87 0 0 0 187,100" />
    </defs>
    <circle cx="100" cy="100" r="99" fill={bg} />
    <circle cx="100" cy="100" r="93" fill="none" stroke={ink} strokeWidth="4" />
    <circle cx="100" cy="100" r="61" fill="none" stroke={ink} strokeWidth="3" />
    <text fill={ink} fontFamily={FONT_HEAD} fontWeight="800" fontStyle="italic" fontSize="25" letterSpacing="1.5">
      <textPath href={`#${id}-top`} startOffset="50%" textAnchor="middle">TV BAD RAPPENAU</textPath>
    </text>
    <text fill={ink} fontFamily={FONT_HEAD} fontWeight="800" fontStyle="italic" fontSize="25" letterSpacing="2.5">
      <textPath href={`#${id}-bot`} startOffset="50%" textAnchor="middle">VOLLEYBALL</textPath>
    </text>
    <circle cx="23" cy="100" r="4" fill={ink} />
    <circle cx="177" cy="100" r="4" fill={ink} />
    <g transform="translate(100 102)">
      <circle r="47" fill="none" stroke={ink} strokeWidth="3" />
      <circle r="41" fill={ink} />
      <g fill="none" stroke={bg} strokeWidth="7" strokeLinecap="round">
        <g><Seam /></g>
        <g transform="rotate(120)"><Seam /></g>
        <g transform="rotate(240)"><Seam /></g>
      </g>
    </g>
  </svg>
);

export const TopBar: React.FC<{ logo: [string, string]; color: string; id: string; opacity?: number }> = ({ logo, color, id, opacity = 1 }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
      <Logo bg={logo[0]} ink={logo[1]} size={96} id={id} />
      <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 34, lineHeight: 1, letterSpacing: '.04em', textTransform: 'uppercase', color }}>
        TV Bad Rappenau<br />Volleyball
      </div>
    </div>
    <div style={{ fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 30, letterSpacing: '.06em', border: `3px solid ${color}`, color, padding: '10px 22px' }}>MIXED</div>
  </div>
);

export const Chip: React.FC<{ children: React.ReactNode; size: number; bg?: string; color?: string; style?: React.CSSProperties }> = ({
  children, size, bg = C.pink, color = C.tinte, style,
}) => (
  <span
    style={{
      display: 'inline-block', background: bg, color, fontFamily: FONT_HEAD, fontWeight: 800, fontSize: size,
      lineHeight: 1, letterSpacing: '.06em', textTransform: 'uppercase', padding: '.22em .45em .18em', ...style,
    }}
  >
    {children}
  </span>
);
