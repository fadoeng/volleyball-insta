import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Chip, TopBar } from './Brand';
import { KineticWord } from './Motion';
import { C, FONT_HEAD, FONT_TEXT } from './theme';
import { SPIELTAG } from './data';

// Spieltag-Post als Loop für den Feed (4:5). 20 Schläge bei 100 BPM, 1 Schlag = 18 Frames.
// Ablauf: Hero (Schriftwand SPIELTAG, Infoblock) -> Kreis-Wipe vom Ball: Datum -> Gegner -> Halle -> zurück zum Hero.
// In den Info-Szenen rückt die Person nach rechts, die Schriftwand wird ton in ton, und die Info steht groß und ruhig links.
// Kreis bleibt das einzige Deko-Element.

export const BEAT = 18;
export const LOOP_FRAMES = 20 * BEAT; // 360 Frames, 12 s

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Freigestelltes Foto aus data.ts: unten bündig, Höhe und linke Kante in px, Ball im PNG gemessen
const FOTO = SPIELTAG.foto;
// Geometrie je Format. Wird zu Beginn jedes Renders von SpieltagLoop gesetzt, alle Teile darunter lesen sie.
type Format = 'post' | 'story';
let H = 1350;
let SCALE = 1;
let PORTRAIT = { left: 0, top: 0 };
let BALL = { x: 0, y: 0, r: 0 };
let COL = { left: 72, width: 480, top: 300, bottom: 1278 };
let EDGE = { top: 40, bottom: 72 }; // Abstand von Kopfzeile und Infoblock zum Rand
let ROWS = 6;
const layout = (format: Format) => {
  const story = format === 'story';
  // Story: Instagram legt oben die Profilzeile und unten das Antwortfeld darüber
  H = story ? 1920 : 1350;
  const hoehe = story ? FOTO.hoeheStory : FOTO.hoehe;
  const links = story ? FOTO.linksStory : FOTO.links;
  SCALE = hoehe / FOTO.png[1];
  PORTRAIT = { left: links, top: H - hoehe };
  BALL = { x: PORTRAIT.left + FOTO.ball.x * SCALE, y: PORTRAIT.top + FOTO.ball.y * SCALE, r: FOTO.ball.r * SCALE };
  COL = story ? { left: 72, width: 420, top: 400, bottom: 1640 } : { left: 72, width: 480, top: 300, bottom: 1278 };
  EDGE = story ? { top: 180, bottom: 300 } : { top: 40, bottom: 72 };
  ROWS = story ? 9 : 6;
};
// Drehung des Balls um die Hochachse (nur wenn FOTO.dreht): Bildfolge aus scripts/ball-spin.py, eine Umdrehung = 15 Bilder
const SPIN_FRAMES = 15;
const SPIN_BOX = 280;
const MAX_R = 1700;

// Info-Spalte links, solange die Person nach rechts gerückt ist
const SHIFT = 140;

// width: eigene Höchstbreite, wenn die Zeile sonst hinter die Person läuft
type Line = { text: string; color: string; max: number; gapBefore?: number; width?: number };
type Scene = {
  at: number; bg: string; rows: string[]; rowColor: string; hero?: string;
  logo: [string, string]; ink: string; ring: string; lines?: Line[];
};
const WORD_SIZE = 236;
const S = SPIELTAG;
const kurzTag = S.wochentag.slice(0, 2).toUpperCase();
const SCENES: Scene[] = [
  { at: 0, bg: C.pink, rows: ['SPIELTAG'], rowColor: C.pinkHell, hero: C.papier, logo: [C.papier, C.pink], ink: C.tinte, ring: C.papier },
  {
    at: 4 * BEAT, bg: C.beere, rows: [`${kurzTag} ${S.datum}`, S.zeit.toUpperCase()], rowColor: '#6A1A40', logo: [C.papier, C.beere], ink: C.papier, ring: C.pink,
    lines: [
      { text: S.wochentag, color: C.pink, max: 150 },
      { text: S.datum, color: C.papier, max: 330 },
      { text: S.zeit, color: C.papier, max: 150, gapBefore: 10 },
    ],
  },
  {
    at: 8 * BEAT, bg: C.papier, rows: S.gegner.map((g) => g.name.toUpperCase()), rowColor: '#F6E6EC', logo: [C.pink, C.papier], ink: C.tinte, ring: C.pink,
    lines: S.gegner.flatMap((g, gi) => [
      { text: 'vs.', color: C.pink, max: 90, gapBefore: gi > 0 ? 34 : 0 },
      ...g.zeilen.map((z) => ({ text: z.text, color: C.beere, max: 200, width: z.breite })),
    ]),
  },
  {
    at: 12 * BEAT, bg: C.tinte, rows: [S.heim ? 'HEIMSPIEL' : 'AUSWÄRTS', ...S.ort.map((o) => o.text.toUpperCase())], rowColor: '#2E1420', logo: [C.papier, C.tinte], ink: C.papier, ring: C.pink,
    lines: [
      { text: S.heim ? 'Heimspiel' : 'Auswärts', color: C.pink, max: 200 },
      ...S.ort.map((o, i) => ({ text: o.text, color: C.papier, max: 200, gapBefore: i === 0 ? 20 : 0, width: o.breite })),
    ],
  },
  { at: 16 * BEAT, bg: C.pink, rows: ['SPIELTAG'], rowColor: C.pinkHell, hero: C.papier, logo: [C.papier, C.pink], ink: C.tinte, ring: C.papier },
];
const WIPE = 14; // Frames, bis der Kreis das Bild füllt

// Schriftwand beginnt unter der Kopfzeile (Post 150, Story 290)
const rowTop = () => EDGE.top + 110;
const ROW_PITCH = 200;
const GAP = 70;

let measureCtx: CanvasRenderingContext2D | null = null;
const textWidth = (text: string, size: number) => {
  measureCtx = measureCtx ?? document.createElement('canvas').getContext('2d');
  measureCtx!.font = `italic 900 ${size}px 'Barlow Condensed'`;
  return measureCtx!.measureText(text.toUpperCase()).width;
};
// größte Schriftgröße bis max, bei der die Zeile in die Spalte passt
const fit = (text: string, max: number, width: number) => Math.min(max, Math.floor((width * 100) / textWidth(text, 100)));

// Laufgeschwindigkeit so, dass SPIELTAG im Hero nach dem Loop genau zwei Wortlängen weiter steht (nahtlos)
const speed = () => (2 * (textWidth('SPIELTAG', WORD_SIZE) + GAP)) / LOOP_FRAMES;

// Die Person rückt in den Info-Szenen nach rechts und kommt zum Hero zurück
const useShift = (f: number) => {
  const { fps } = useVideoConfig();
  const cfg = { damping: 15, stiffness: 120 };
  const out = spring({ frame: f - SCENES[1].at, fps, config: cfg });
  const back = spring({ frame: f - SCENES[4].at, fps, config: cfg });
  return SHIFT * (out - back);
};

const Row: React.FC<{ text: string; color: string; index: number; f: number; enter: number }> = ({ text, color, index, f, enter }) => {
  const { fps } = useVideoConfig();
  const period = textWidth(text, WORD_SIZE) + GAP;
  const dir = index % 2 === 0 ? -1 : 1;
  const travel = dir * speed() * f;
  // beim Aufgehen der Szene schießen die Zeilen versetzt herein und federn aus
  const s = enter > 0 ? spring({ frame: f - enter - index * 1.5, fps, config: { damping: 16, stiffness: 140 } }) : 1;
  const kick = (1 - s) * 700 * -dir;
  const offset = ((((travel + kick) % period) + period) % period) - period;
  const copies = Math.ceil(1080 / period) + 2;
  return (
    <div style={{ position: 'absolute', left: 0, top: rowTop() + index * ROW_PITCH, width: 1080, height: WORD_SIZE * 0.86 }}>
      {Array.from({ length: copies }, (_, k) => (
        <span
          key={k}
          style={{
            position: 'absolute', left: offset + k * period, top: 0, fontFamily: FONT_HEAD, fontWeight: 900, fontStyle: 'italic',
            fontSize: WORD_SIZE, lineHeight: 0.86, color, whiteSpace: 'pre', textTransform: 'uppercase',
          }}
        >
          {text}
        </span>
      ))}
    </div>
  );
};

const wipeRadius = (f: number, at: number) =>
  at === 0 ? MAX_R : interpolate(f, [at, at + WIPE], [0, MAX_R], { ...clamp, easing: Easing.in(Easing.cubic) });

// Bildfläche minus Kreis, damit Vordergrund einer Szene unter dem nächsten Wipe verschwindet
const minusCircle = (cx: number, cy: number, r: number) =>
  `path(evenodd, 'M0 0 H1080 V${H} H0 Z M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z')`;

// Hintere Ebene einer Szene: Fläche, Schriftwand, Kopfzeile
const SceneBack: React.FC<{ sc: Scene; f: number; cx: number }> = ({ sc, f, cx }) => {
  const r = wipeRadius(f, sc.at);
  if (r <= 0) return null;
  return (
    <AbsoluteFill style={{ background: sc.bg, clipPath: `circle(${r}px at ${cx}px ${BALL.y}px)` }}>
      {Array.from({ length: ROWS }, (_, i) => (
        <Row key={i} text={sc.rows[i % sc.rows.length]} color={i === 0 && sc.hero ? sc.hero : sc.rowColor} index={i} f={f} enter={sc.at} />
      ))}
      <div style={{ position: 'absolute', left: 72, right: 72, top: EDGE.top }}>
        <TopBar logo={sc.logo} color={sc.ink} id={`loop-${sc.at}`} />
      </div>
    </AbsoluteFill>
  );
};

// Info der Szene groß in der linken Spalte, vor allem anderen
const SceneText: React.FC<{ sc: Scene; f: number; cx: number; width: number }> = ({ sc, f, cx, width }) => {
  if (!sc.lines) return null;
  const r = wipeRadius(f, sc.at);
  if (r <= 0) return null;
  const next = SCENES[SCENES.indexOf(sc) + 1];
  const rn = next ? wipeRadius(f, next.at) : 0;
  return (
    <AbsoluteFill style={{ clipPath: `circle(${r}px at ${cx}px ${BALL.y}px)` }}>
      <AbsoluteFill style={{ clipPath: rn > 0 ? minusCircle(cx, BALL.y, rn) : undefined }}>
        <div
          style={{
            position: 'absolute', left: COL.left, top: COL.top, width, height: COL.bottom - COL.top,
            display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'flex-start',
          }}
        >
          {sc.lines.map((l, i) => (
            <div key={i} style={{ marginTop: (l.gapBefore ?? 0) + 6 }}>
              <KineticWord text={l.text} size={fit(l.text, l.max, Math.min(width, l.width ?? width))} color={l.color} start={sc.at + 6 + i * 3} stagger={1.2} from="bottom" />
            </div>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Ringwellen vom Ball auf jedem Schlag, an Wipes kräftiger
const Pulses: React.FC<{ f: number; cx: number }> = ({ f, cx }) => {
  const out: React.ReactNode[] = [];
  for (let b = -1; b <= LOOP_FRAMES / BEAT; b++) {
    const start = b * BEAT;
    const age = f - start;
    const strong = SCENES.some((s) => s.at === start && s.at > 0);
    const dur = strong ? 26 : 20;
    if (age < 0 || age > dur) continue;
    const t = interpolate(age, [0, dur], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    const r = BALL.r + 10 + (strong ? 520 : 150) * t;
    const sc = [...SCENES].reverse().find((s) => s.at <= f) ?? SCENES[0];
    const w = (strong ? 22 : 8) * (1 - t) + 2;
    out.push(
      <div
        key={b}
        style={{
          position: 'absolute', left: cx - r, top: BALL.y - r, width: 2 * r, height: 2 * r, borderRadius: '50%',
          border: `${w}px solid ${sc.ring}`, opacity: 1 - t,
        }}
      />,
    );
  }
  return <>{out}</>;
};

const Person: React.FC<{ f: number; shift: number }> = ({ f, shift }) => {
  const { fps } = useVideoConfig();
  // kleiner Punch bei jedem Szenenwechsel, Fußpunkt bleibt unten
  let punch = 0;
  for (const s of SCENES) {
    if (s.at === 0) continue;
    const age = f - s.at;
    if (age >= 0 && age < 40) punch += Math.sin(Math.PI * Math.min(1, age / 10)) * (1 - spring({ frame: age, fps, config: { damping: 12 } })) * 0.05;
  }
  return (
    <AbsoluteFill style={{ transform: `translateX(${shift}px) scale(${1 + punch})`, transformOrigin: `${BALL.x}px ${H}px` }}>
      <Img src={staticFile(FOTO.src)} style={{ position: 'absolute', left: PORTRAIT.left, top: PORTRAIT.top, height: FOTO.png[1] * SCALE }} />
      {FOTO.dreht && <Img
        src={staticFile(`ring/ball/${String(f % SPIN_FRAMES).padStart(2, '0')}.png`)}
        style={{ position: 'absolute', left: PORTRAIT.left, top: PORTRAIT.top, width: SPIN_BOX * SCALE }}
      />}
    </AbsoluteFill>
  );
};

// Infoblock unten links wie im statischen Post. Geht vor dem ersten Wipe raus und kommt im Hero zurück.
const Info: React.FC<{ f: number }> = ({ f }) => {
  const { fps } = useVideoConfig();
  const lines: { el: React.ReactNode; gap: number }[] = [
    { el: <Chip size={30} bg={C.tinte} color={C.papier}>{S.heim ? 'Heimspiel' : 'Auswärts'}</Chip>, gap: 18 },
    ...S.gegner.map(({ name: g }) => ({
      el: (
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 52, lineHeight: 1, textTransform: 'uppercase', color: C.papier }}>
          <span style={{ color: C.beere }}>vs.</span> {g}
        </div>
      ),
      gap: 8,
    })),
    { el: <div style={{ fontFamily: FONT_TEXT, fontWeight: 500, fontSize: 34, lineHeight: 1.3, color: C.tinte, marginTop: 10 }}>{`${S.wochentag.slice(0, 2)}, ${S.datum}, ${S.zeit}`}<br />{S.ortKurz}</div>, gap: 0 },
  ];
  const exitAt = SCENES[1].at - 10;
  const enterAt = SCENES[4].at + 10;
  return (
    <div style={{ position: 'absolute', left: 72, bottom: EDGE.bottom, display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
      {lines.map((l, i) => {
        const out = interpolate(f, [exitAt + i * 2, exitAt + i * 2 + 8], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
        const back = spring({ frame: f - enterAt - i * 3, fps, config: { damping: 18, stiffness: 160 } });
        const hidden = f < enterAt ? out : 1 - back;
        return (
          <div key={i} style={{ marginBottom: l.gap, overflow: 'hidden' }}>
            <div style={{ transform: `translateY(${hidden * 110}%)` }}>{l.el}</div>
          </div>
        );
      })}
      <div
        style={{
          marginTop: 40, width: 400, borderTop: `2px solid rgba(251,246,247,.5)`, paddingTop: 22, fontFamily: FONT_HEAD,
          fontWeight: 700, fontSize: 26, letterSpacing: '.06em', color: C.tinte,
          transformOrigin: 'left', transform: `scaleX(${f < enterAt ? 1 - interpolate(f, [exitAt, exitAt + 12], [0, 1], clamp) : spring({ frame: f - enterAt - 10, fps, config: { damping: 20 } })})`,
        }}
      >
        @TVBRVOLLEYBALL
      </div>
    </div>
  );
};

// stehend: die Person bleibt in den Info-Szenen stehen, die große Info liegt dann hinter ihr
export const SpieltagLoop: React.FC<{ stehend?: boolean; format?: Format }> = ({ stehend = false, format = 'post' }) => {
  layout(format);
  const f = useCurrentFrame();
  const moved = useShift(f);
  const shift = stehend ? 0 : moved;
  const cx = BALL.x + shift;
  const texts = SCENES.map((sc) => <SceneText key={sc.at} sc={sc} f={f} cx={cx} width={COL.width} />);
  return (
    <AbsoluteFill style={{ background: C.pink, overflow: 'hidden' }}>
      {SCENES.map((sc) => <SceneBack key={sc.at} sc={sc} f={f} cx={cx} />)}
      <Pulses f={f} cx={cx} />
      {/* stehend: Info liegt hinter der Person, der Arm darf etwas verdecken */}
      {stehend && texts}
      <Person f={f} shift={shift} />
      {!stehend && texts}
      <Info f={f} />
    </AbsoluteFill>
  );
};
