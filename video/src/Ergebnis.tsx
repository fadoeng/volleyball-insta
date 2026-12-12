import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Chip, Logo } from './Brand';
import { ERGEBNIS } from './data';
import { C, FONT_HEAD } from './theme';

// Ergebnis-Post 4:5: pro Spiel Sieg/Niederlage, Gegner, Satz-Kacheln und Satzstand.
// Gewonnene Sätze pink gefüllt, verlorene nur als Umriss. Stand und Sieg werden aus den Sätzen berechnet.
const LINIE = '#6E1640';

const Satz: React.FC<{ x: string; i: number; breite: number }> = ({ x, i, breite }) => {
  const [wir, sie] = x.split(':').map((n) => parseInt(n, 10));
  const gewonnen = wir > sie;
  return (
    <div
      style={{
        width: breite, padding: '14px 0 16px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
        ...(gewonnen ? { background: C.pink } : { border: '3px solid rgba(249,215,227,.4)' }),
      }}
    >
      <div style={{ fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 20, letterSpacing: '.1em', lineHeight: 1, color: gewonnen ? C.tinte : C.rose }}>SATZ {i + 1}</div>
      <div style={{ fontFamily: FONT_HEAD, fontWeight: 900, fontStyle: 'italic', fontSize: 64, lineHeight: 0.9, color: gewonnen ? C.papier : C.rose }}>
        {wir}
        <span style={{ fontSize: 34, fontWeight: 800, color: gewonnen ? C.tinte : '#B98AA0' }}>:{sie}</span>
      </div>
    </div>
  );
};

export const Ergebnis: React.FC = () => (
  <AbsoluteFill style={{ background: C.beere, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', width: 1000, height: 1000, borderRadius: '50%', background: LINIE, left: -420, bottom: -460 }} />
    <div style={{ position: 'absolute', inset: 0, padding: 72, display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <Logo bg={C.tinte} ink={C.pink} size={96} id="ergebnis" />
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 34, lineHeight: 1, letterSpacing: '.04em', textTransform: 'uppercase', color: C.papier }}>
            TV Bad Rappenau<br />Volleyball
          </div>
        </div>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 30, letterSpacing: '.06em', border: `3px solid ${C.pink}`, color: C.rose, padding: '10px 22px' }}>MIXED</div>
      </div>
      <div style={{ marginTop: 96, fontFamily: FONT_HEAD, fontWeight: 900, fontStyle: 'italic', fontSize: 170, lineHeight: 0.85, textTransform: 'uppercase', color: C.pink }}>Ergebnisse</div>
      <div style={{ marginTop: 48, display: 'flex', flexDirection: 'column' }}>
        {ERGEBNIS.spiele.map((g) => {
          const gew = g.saetze.filter((x) => { const [a, b] = x.split(':').map(Number); return a > b; }).length;
          const verl = g.saetze.length - gew;
          const sieg = gew > verl;
          const breite = g.saetze.length > 4 ? 118 : 132;
          return (
            <div key={g.gegner} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 24, alignItems: 'center', padding: '36px 0', borderTop: `3px solid ${LINIE}` }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  {sieg ? (
                    <Chip size={28}>Sieg</Chip>
                  ) : (
                    <span style={{ fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 28, letterSpacing: '.08em', color: C.rose }}>NIEDERLAGE</span>
                  )}
                </div>
                <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 60, lineHeight: 1, textTransform: 'uppercase', color: C.papier }}>vs. {g.gegner}</div>
                <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                  {g.saetze.map((x, i) => <Satz key={i} x={x} i={i} breite={breite} />)}
                </div>
              </div>
              <div style={{ fontFamily: FONT_HEAD, fontWeight: 900, fontStyle: 'italic', fontSize: 190, lineHeight: 0.8, color: sieg ? C.papier : C.rose }}>
                {gew}:{verl}
              </div>
            </div>
          );
        })}
      </div>
      <div
        style={{
          marginTop: 'auto', borderTop: '2px solid rgba(251,246,247,.35)', paddingTop: 22, display: 'flex', justifyContent: 'space-between',
          fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 26, letterSpacing: '.06em', textTransform: 'uppercase', color: C.papier,
        }}
      >
        <span>@TVBRVOLLEYBALL</span>
        <span>{ERGEBNIS.datum}</span>
      </div>
    </div>
  </AbsoluteFill>
);
