import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Logo } from './Brand';
import { FEHLT, KADER, SPIELTAG } from './data';
import { C, FONT_HEAD } from './theme';

// Line-up 4:5 im Stil des Brand Kits: Beere, Kreis oben rechts, Nummern in der Trikotschrift.
const LINIE = '#6E1640';

export const Lineup: React.FC = () => {
  const kader = KADER.filter((p) => !FEHLT.includes(p.nr));
  const half = Math.ceil(kader.length / 2);
  const spalte = (liste: typeof kader) =>
    liste.map((p) => (
      <div key={p.nr} style={{ display: 'grid', gridTemplateColumns: '130px 1fr', alignItems: 'center', columnGap: 16, height: 156, borderTop: `2px solid ${LINIE}` }}>
        <div style={{ fontFamily: "Trikot, 'Barlow Condensed'", fontSize: 110, lineHeight: 1, color: C.pink }}>{p.nr}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 56, lineHeight: 1, textTransform: 'uppercase', color: C.papier }}>{p.name}</div>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 28, letterSpacing: '.06em', lineHeight: 1, textTransform: 'uppercase', color: C.rose }}>{p.pos}</div>
        </div>
      </div>
    ));
  const S = SPIELTAG;
  return (
    <AbsoluteFill style={{ background: C.beere, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', width: 900, height: 900, borderRadius: '50%', background: LINIE, right: -380, top: -340 }} />
      <div style={{ position: 'absolute', inset: 0, padding: 72, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <Logo bg={C.tinte} ink={C.pink} size={96} id="lineup" />
            <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 34, lineHeight: 1, letterSpacing: '.04em', textTransform: 'uppercase', color: C.papier }}>
              TV Bad Rappenau<br />Volleyball
            </div>
          </div>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 30, letterSpacing: '.06em', border: `3px solid ${C.pink}`, color: C.rose, padding: '10px 22px' }}>MIXED</div>
        </div>
        <div style={{ marginTop: 72, fontFamily: FONT_HEAD, fontWeight: 900, fontStyle: 'italic', fontSize: 190, lineHeight: 0.85, textTransform: 'uppercase', color: C.pink }}>Line-up</div>
        <div style={{ marginTop: 22, fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 44, letterSpacing: '.04em', textTransform: 'uppercase', color: C.rose }}>
          Spieltag {S.nr}, {S.wochentag.slice(0, 2)} {S.datum}
        </div>
        <div style={{ marginTop: 44, display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 40 }}>
          <div>{spalte(kader.slice(0, half))}</div>
          <div>{spalte(kader.slice(half))}</div>
        </div>
        <div
          style={{
            marginTop: 'auto', borderTop: '2px solid rgba(251,246,247,.35)', paddingTop: 22, display: 'flex', justifyContent: 'space-between',
            fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 26, letterSpacing: '.06em', textTransform: 'uppercase', color: C.papier,
          }}
        >
          <span>@TVBRVOLLEYBALL</span>
          <span>{S.heim ? 'Heimspiel' : 'Auswärts'}, {S.ort[0].text}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
