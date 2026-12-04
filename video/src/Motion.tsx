import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Pt } from './Brand';
import { FONT_HEAD } from './theme';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Ringwelle an einem Ballkontakt. Kreis bleibt das einzige Deko-Element.
export const Ripple: React.FC<{ at: Pt; start: number; color: string; from?: number; to: number; dur?: number; width?: number }> = ({
  at, start, color, from = 40, to, dur = 18, width = 10,
}) => {
  const f = useCurrentFrame();
  const age = f - start;
  if (age < 0 || age > dur) return null;
  const t = interpolate(age, [0, dur], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const r = from + (to - from) * t;
  return (
    <div
      style={{
        position: 'absolute', left: at.x - r, top: at.y - r, width: r * 2, height: r * 2, borderRadius: '50%',
        border: `${width * (1 - t) + 1}px solid ${color}`, opacity: 1 - t,
      }}
    />
  );
};

// Buchstabenpositionen mit Kerning aus dem ganzen Wort, damit beim Landen nichts mehr springt
let measureCtx: CanvasRenderingContext2D | null = null;
const letterOffsets = (text: string, size: number): { xs: number[]; width: number } => {
  measureCtx = measureCtx ?? document.createElement('canvas').getContext('2d');
  const ctx = measureCtx!;
  ctx.font = `italic 900 ${size}px 'Barlow Condensed'`;
  ctx.fontKerning = 'normal';
  const up = text.toUpperCase();
  // Präfix inklusive Buchstabe minus dessen eigene Breite: so zählt das Kerning-Paar zum Vorgänger mit
  const xs = [...up].map((ch, i) => ctx.measureText(up.slice(0, i + 1)).width - ctx.measureText(ch).width);
  return { xs, width: ctx.measureText(up).width };
};

// Headline, deren Buchstaben einzeln einschlagen (Kursiv-Schräge löst sich beim Landen auf).
export const KineticWord: React.FC<{
  text: string; size: number; color: string; start: number; stagger?: number; from?: 'top' | 'bottom' | 'left'; style?: React.CSSProperties;
}> = ({ text, size, color, start, stagger = 1.5, from = 'top', style }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { xs, width } = letterOffsets(text, size);
  const height = size * 0.85;
  return (
    <div
      style={{
        position: 'relative', width, height, fontFamily: FONT_HEAD, fontWeight: 900, fontStyle: 'italic', fontSize: size,
        lineHeight: 0.85, textTransform: 'uppercase', color, whiteSpace: 'pre', ...style,
      }}
    >
      {[...text].map((ch, i) => {
        // kritisch gedämpft genug, dass die Buchstaben einmal leicht nachfedern und dann stehen
        const s = spring({ frame: f - start - i * stagger, fps, config: { damping: 18, stiffness: 210 } });
        const off = (1 - s) * size * 0.9;
        const tx = from === 'left' ? -off : 0;
        const ty = from === 'top' ? -off : from === 'bottom' ? off : 0;
        return (
          <span
            key={i}
            style={{
              position: 'absolute', left: xs[i], top: 0, opacity: Math.min(1, s * 1.6),
              transform: `translate(${tx}px, ${ty}px) skewX(${(1 - s) * -24}deg) scaleY(${1 + (1 - s) * 0.25})`,
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
};

// Ring, der vor einem Kreis-Wipe herläuft
export const WipeRing: React.FC<{ center: Pt; radius: number; color: string; max: number }> = ({ center, radius, color, max }) => {
  if (radius <= 0 || radius >= max) return null;
  const w = 70 * (1 - radius / max) + 6;
  return (
    <div
      style={{
        position: 'absolute', left: center.x - radius - w / 2, top: center.y - radius - w / 2,
        width: (radius + w / 2) * 2, height: (radius + w / 2) * 2, borderRadius: '50%', border: `${w}px solid ${color}`,
        pointerEvents: 'none',
      }}
    />
  );
};
