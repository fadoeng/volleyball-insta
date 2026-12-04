import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, continueRender, delayRender, Easing, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Figure, Look, Pose, TEAM } from './Figure';
import { TopBar } from '../Brand';
import { KineticWord } from '../Motion';
import { C, FONT_HEAD } from '../theme';

// "In dieser Stadt geht samstags jeder feiern … außer uns. Huss huss huss."
// 9:16, 30 fps. Die Zeiten in T sind Platzhalter, bis die Sprachaufnahme da ist: dann auf die Wörter legen.
export const T = {
  stadt: 0, // "In dieser Stadt geht samstags jeder feiern."
  hand: 48, // "Die Handballer."
  frisbee: 72, // "Die Frisbee-Spieler."
  turner: 98, // "Sogar die Turner."
  jeder: 126, // "Jeder …"
  ausser: 150, // "… außer uns."
  huss: [174, 186, 198], // "Huss huss huss!": drei schnelle Nahaufnahmen von Ivan
  halle: 212, // "Wir sind in der Halle."
  ende: 272, // "Samstag, vierzehn Uhr, Mühlentalschule."
  dauer: 360,
};
// Untertitel Wort für Wort wie im Original: jedes Segment wird gleichmäßig auf seine Wörter verteilt
const SAETZE: { from: number; to: number; text: string }[] = [
  { from: 2, to: T.hand, text: 'In dieser Stadt geht samstags jeder feiern.' },
  { from: T.hand, to: T.frisbee, text: 'Die Handballer.' },
  { from: T.frisbee, to: T.turner, text: 'Die Frisbee-Spieler.' },
  { from: T.turner, to: T.jeder, text: 'Sogar die Turner.' },
  { from: T.jeder, to: T.ausser, text: 'Jeder …' },
  { from: T.ausser + 4, to: T.huss[0], text: 'außer uns.' },
  { from: T.huss[0], to: T.halle, text: 'HUSS! HUSS! HUSS!' },
  { from: T.halle, to: T.ende, text: 'Wir sind in der Halle.' },
];
const BEAT = 18; // 100 BPM für das Tanzen im Club

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const W = 1080;
const H = 1920;

// Kamera pro Frame setzen
const Cam: React.FC<{ pos: [number, number, number]; look: [number, number, number]; fov?: number }> = ({ pos, look, fov = 40 }) => {
  const { camera } = useThree();
  camera.position.set(...pos);
  (camera as THREE.PerspectiveCamera).fov = fov;
  camera.lookAt(...look);
  camera.updateProjectionMatrix();
  return null;
};

const Stage: React.FC<{ bg: string; children: React.ReactNode; light?: string }> = ({ bg, children, light = '#ffffff' }) => (
  <ThreeCanvas width={W} height={H} style={{ background: bg }} camera={{ fov: 40, near: 0.1, far: 400 }}>
    <ambientLight intensity={1.6} />
    <directionalLight position={[6, 12, 10]} intensity={2.2} color={light} />
    {children}
  </ThreeCanvas>
);

const tex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

// ---------- Tanz- und Laufposen ----------
const dance = (f: number, phase = 0): Pose => {
  const b = ((f + phase) % BEAT) / BEAT;
  const hop = Math.sin(b * Math.PI);
  const odd = Math.floor((f + phase) / BEAT) % 2 === 0;
  return {
    y: hop * 0.6,
    armL: odd ? -2.6 - hop * 0.4 : -0.4,
    armR: odd ? -0.4 : -2.6 - hop * 0.4,
    armLz: 0.3,
    armRz: 0.3,
    beinL: hop * 0.3,
    beinR: -hop * 0.3,
    kopf: (odd ? 1 : -1) * 0.12 * hop,
  };
};
const walk = (f: number): Pose => {
  const s = Math.sin(f * 0.35);
  return { armL: s * 0.6, armR: -s * 0.6, beinL: -s * 0.6, beinR: s * 0.6, y: Math.abs(Math.cos(f * 0.35)) * 0.12 };
};

const GAST: Look[] = [
  { haut: '#E9B892', shirt: '#7B5CD6', hose: '#2E2A3A', haar: { farbe: '#2A1B14', stil: 'kurz' } },
  { haut: '#8D5B3E', shirt: '#F2B134', hose: '#1E3A5F', haar: { farbe: '#140D0A', stil: 'zopf' }, lippen: true },
  { haut: '#F2C9A6', shirt: '#2BB3C0', hose: '#333', haar: { farbe: '#C9762E', stil: 'lang' }, lippen: true },
  { haut: '#C68B63', shirt: '#E9E2D6', hose: '#4A4A4A', haar: { farbe: '#1B1B1B', stil: 'kurz' } },
];
const HANDBALL: Look[] = [
  { haut: '#F2C9A6', shirt: '#2457C5', hose: '#F4F1EC', haar: { farbe: '#3B2417', stil: 'kurz' }, prop: 'handball' },
  { haut: '#C68B63', shirt: '#2457C5', hose: '#F4F1EC', haar: { farbe: '#140D0A', stil: 'kurz' } },
  { haut: '#F2C9A6', shirt: '#2457C5', hose: '#F4F1EC', haar: { farbe: '#E8C77A', stil: 'zopf' }, lippen: true, prop: 'handball' },
];
const FRISBEE: Look[] = [
  { haut: '#F2C9A6', shirt: '#2BA36B', hose: '#1E3A2B', haar: { farbe: '#C9762E', stil: 'lang' }, muetze: 'stirnband', prop: 'frisbee', lippen: true },
  { haut: '#8D5B3E', shirt: '#2BA36B', hose: '#1E3A2B', haar: { farbe: '#140D0A', stil: 'kurz' }, muetze: 'stirnband' },
  { haut: '#E9B892', shirt: '#2BA36B', hose: '#1E3A2B', haar: { farbe: '#5A3A22', stil: 'kurz' }, prop: 'frisbee' },
];
const TURNER: Look[] = [
  { haut: '#F2C9A6', shirt: '#D7263D', hose: '#D7263D', haar: { farbe: '#2A1B14', stil: 'dutt' }, lippen: true },
  { haut: '#E9B892', shirt: '#F4F1EC', hose: '#D7263D', haar: { farbe: '#5A3A22', stil: 'kurz' } },
  { haut: '#C68B63', shirt: '#D7263D', hose: '#D7263D', haar: { farbe: '#140D0A', stil: 'dutt' }, lippen: true },
];

// ---------- Szene 1: Stadt bei Nacht ----------
const House: React.FC<{ x: number; z: number; h: number; color: string; seed: number }> = ({ x, z, h, color, seed }) => {
  const windows = useMemo(
    () =>
      tex(128, 256, (ctx) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 128, 256);
        let r = seed;
        for (let yy = 16; yy < 240; yy += 36) {
          for (let xx = 14; xx < 120; xx += 38) {
            r = (r * 9301 + 49297) % 233280;
            const lit = r / 233280;
            ctx.fillStyle = lit > 0.55 ? '#FFD36B' : lit > 0.35 ? C.pinkHell : '#2A1420';
            ctx.fillRect(xx, yy, 24, 22);
          }
        }
      }),
    [color, seed],
  );
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: windows }), [windows]);
  return (
    <mesh position={[x, h / 2, z]} material={mat}>
      <boxGeometry args={[6, h, 6]} />
    </mesh>
  );
};

const ClubFront: React.FC<{ f: number }> = ({ f }) => {
  const sign = useMemo(
    () =>
      tex(512, 160, (ctx) => {
        ctx.fillStyle = C.tinte;
        ctx.fillRect(0, 0, 512, 160);
        ctx.fillStyle = C.pinkHell;
        ctx.font = "italic 900 120px 'Barlow Condensed'";
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('CLUB', 256, 86);
      }),
    [],
  );
  const flicker = f % 14 < 2 ? 0.5 : 1;
  return (
    <group position={[0, 0, -46]}>
      <mesh position={[0, 7, 0]} material={new THREE.MeshToonMaterial({ color: '#3A1028' })}>
        <boxGeometry args={[16, 14, 4]} />
      </mesh>
      <mesh position={[0, 3, 2.05]} material={new THREE.MeshBasicMaterial({ color: '#FFD36B' })}>
        <planeGeometry args={[4, 6]} />
      </mesh>
      <mesh position={[0, 10.5, 2.1]}>
        <planeGeometry args={[9, 2.8]} />
        <meshBasicMaterial map={sign} transparent opacity={flicker} />
      </mesh>
    </group>
  );
};

const Town: React.FC = () => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, 48], [26, 6], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const houses = [];
  for (let i = 0; i < 7; i++) {
    houses.push(<House key={`l${i}`} x={-9} z={-i * 7} h={10 + ((i * 7) % 5) * 2} color={i % 2 ? '#4A1A33' : '#2E1424'} seed={i * 13 + 1} />);
    houses.push(<House key={`r${i}`} x={9} z={-i * 7 - 3} h={9 + ((i * 5) % 6) * 2} color={i % 2 ? '#2E1424' : '#5B0F33'} seed={i * 29 + 7} />);
  }
  return (
    <Stage bg={C.tinte} light="#FFB8D4">
      <Cam pos={[0, 5, z]} look={[0, 4, z - 20]} fov={55} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]} material={new THREE.MeshToonMaterial({ color: '#2A1420' })}>
        <planeGeometry args={[60, 120]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -20]} material={new THREE.MeshToonMaterial({ color: '#3D2232' })}>
        <planeGeometry args={[8, 120]} />
      </mesh>
      {/* Mond: Kreis wie im Brand Kit */}
      <mesh position={[10, 26, -70]} material={new THREE.MeshBasicMaterial({ color: C.rose })}>
        <circleGeometry args={[4, 48]} />
      </mesh>
      {houses}
      <ClubFront f={f} />
      {/* Leute laufen zum Club */}
      {GAST.concat(HANDBALL.slice(1, 2), FRISBEE.slice(2)).map((l, i) => (
        <Figure key={i} look={l} pose={{ ...walk(f + i * 5), dreh: Math.PI }} position={[(i % 2 ? 1.6 : -1.6) + (i % 3) * 0.4, 0, -8 - i * 4 - f * 0.12]} scale={0.9} />
      ))}
    </Stage>
  );
};

// ---------- Szene 2: Club ----------
const Club: React.FC<{ shot: 'hand' | 'frisbee' | 'turner' | 'weit'; freezeAt?: number }> = ({ shot, freezeAt }) => {
  const real = useCurrentFrame();
  const f = freezeAt != null ? Math.min(real, freezeAt) : real;
  const g = f + 1000; // globale Tanzphase, damit Schnitte nicht im Takt springen
  const beat = Math.floor(g / BEAT);
  const tiles = [];
  for (let i = -5; i <= 5; i++) {
    for (let j = -6; j <= 3; j++) {
      const k = (i + j + beat + 30) % 3;
      tiles.push(
        <mesh key={`${i}_${j}`} rotation={[-Math.PI / 2, 0, 0]} position={[i * 2.2, 0.01, j * 2.2]}>
          <planeGeometry args={[2.1, 2.1]} />
          <meshBasicMaterial color={k === 0 ? C.pink : k === 1 ? C.beere : '#3A1028'} />
        </mesh>,
      );
    }
  }
  const groups: { looks: Look[]; x: number; z: number }[] = [
    { looks: HANDBALL, x: -6, z: -2 },
    { looks: FRISBEE, x: 0.5, z: -5 },
    { looks: TURNER, x: 6.5, z: -1 },
    { looks: GAST, x: 0, z: -11 },
  ];
  const target = shot === 'hand' ? groups[0] : shot === 'frisbee' ? groups[1] : shot === 'turner' ? groups[2] : null;
  const push = interpolate(real, [0, 30], [0, 1.5], clamp);
  const cam: [number, number, number] = target ? [target.x + 1.2, 5.5, target.z + 17 - push] : [0, 10, 22 - push];
  const look: [number, number, number] = target ? [target.x, 3.2, target.z] : [0, 3, -4];
  return (
    <Stage bg="#2A0C1E" light="#FF9CC5">
      <Cam pos={cam} look={look} fov={target ? 38 : 50} />
      {tiles}
      <mesh position={[0, 12, -4]} rotation={[0, g * 0.05, 0]}>
        <icosahedronGeometry args={[1.4, 1]} />
        <meshLambertMaterial color="#D9D4DE" flatShading />
      </mesh>
      <mesh position={[0, 15, -4]}>
        <boxGeometry args={[0.08, 4, 0.08]} />
        <meshBasicMaterial color="#888" />
      </mesh>
      {groups.map((gr, gi) =>
        gr.looks.map((l, i) => (
          <Figure key={`${gi}_${i}`} look={l} pose={dance(g, gi * 5 + i * 3)} position={[gr.x + (i - 1) * 2.4, 0, gr.z + (i % 2) * 1.2]} />
        )),
      )}
    </Stage>
  );
};

// ---------- Szene 3: Halle ----------
const Gym: React.FC = () => {
  const f = useCurrentFrame() + T.halle; // global, damit die Huss-Zeiten passen
  const floor = useMemo(
    () =>
      tex(512, 512, (ctx) => {
        ctx.fillStyle = '#D9A066';
        ctx.fillRect(0, 0, 512, 512);
        ctx.strokeStyle = 'rgba(120,70,30,.25)';
        ctx.lineWidth = 2;
        for (let x = 0; x < 512; x += 24) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 512);
          ctx.stroke();
        }
        ctx.strokeStyle = C.papier;
        ctx.lineWidth = 6;
        ctx.strokeRect(40, 40, 432, 432);
        ctx.beginPath();
        ctx.moveTo(40, 256);
        ctx.lineTo(472, 256);
        ctx.stroke();
      }),
    [],
  );
  const net = useMemo(
    () =>
      tex(256, 64, (ctx) => {
        ctx.clearRect(0, 0, 256, 64);
        ctx.strokeStyle = C.tinte;
        ctx.lineWidth = 2;
        for (let x = 0; x <= 256; x += 8) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 64);
          ctx.stroke();
        }
        for (let y = 0; y <= 64; y += 8) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(256, y);
          ctx.stroke();
        }
        ctx.fillStyle = C.papier;
        ctx.fillRect(0, 0, 256, 6);
      }),
    [],
  );
  const banner = useMemo(
    () =>
      tex(1024, 170, (ctx) => {
        ctx.fillStyle = C.pink;
        ctx.fillRect(0, 0, 1024, 170);
        ctx.fillStyle = C.papier;
        ctx.font = "italic 900 120px 'Barlow Condensed'";
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('TVBR VOLLEYBALL', 512, 92);
      }),
    [],
  );
  // Sprung auf jedes "Huss"
  const jump = (frame: number) => {
    let best = 0;
    for (let h = T.halle + 12; h < T.ende; h += BEAT * 2) {
      const age = frame - h + 3;
      if (age >= 0 && age < 16) best = Math.max(best, Math.sin((age / 16) * Math.PI));
    }
    return best;
  };
  const j = jump(f);
  const punch = 0;
  const intro = interpolate(f, [T.halle, T.ende], [30, 23], { ...clamp, easing: Easing.out(Easing.cubic) });
  const pose = (i: number): Pose =>
    j > 0.01
      ? { y: j * 2.2, armL: -Math.PI + 0.15, armR: -Math.PI + 0.15, beinL: -0.2 * j, beinR: -0.2 * j }
      : // Annahme-Stellung: leicht in den Knien, Arme zum Bagger vorne
        { y: -0.15 + Math.sin((f + i * 4) * 0.25) * 0.05, armL: -0.7, armR: -0.7, armLz: -0.25, armRz: -0.25, neig: 0.15, beinL: 0.2, beinR: 0.2 };
  // drei Reihen (3, 3, 2), damit das Team das Hochformat füllt
  const rows = [TEAM.slice(0, 3), TEAM.slice(3, 6), TEAM.slice(6)];
  return (
    <Stage bg="#EDE3D6">
      <Cam pos={[0, 12, intro - punch * 1.5]} look={[0, 3.2, -1]} fov={50} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -8]}>
        <planeGeometry args={[40, 40]} />
        <meshToonMaterial map={floor} />
      </mesh>
      {/* Rückwand mit TVBR-Banner */}
      <mesh position={[0, 10, -22]}>
        <planeGeometry args={[60, 24]} />
        <meshToonMaterial color="#E4D8C8" />
      </mesh>
      <mesh position={[0, 13, -21.9]}>
        <planeGeometry args={[18, 3]} />
        <meshBasicMaterial map={banner} />
      </mesh>
      {/* Netz hinter dem Team */}
      <mesh position={[0, 6.2, -12]}>
        <planeGeometry args={[22, 3]} />
        <meshBasicMaterial map={net} transparent />
      </mesh>
      {[-11, 11].map((x) => (
        <mesh key={x} position={[x, 4, -12]}>
          <boxGeometry args={[0.3, 8, 0.3]} />
          <meshToonMaterial color={C.tinte} />
        </mesh>
      ))}
      {rows.map((row, r) =>
        row.map((m, i) => (
          <Figure key={m.name} look={m.look} pose={pose(r * 3 + i)} position={[(i - (row.length - 1) / 2) * 3.6 + (r === 1 ? 0.9 : 0), 0, 4 - r * 5]} />
        )),
      )}
    </Stage>
  );
};

// ---------- Nahaufnahme Ivan: "Huss huss huss!" ----------
const IVAN = TEAM.find((m) => m.name === 'Ivan')!.look;
const Close: React.FC<{ mimik: 'grinsen' | 'zwinkern' | 'oh'; seite: number }> = ({ mimik, seite }) => {
  const f = useCurrentFrame();
  const look = useMemo(() => ({ ...IVAN, mimik }), [mimik]);
  // Dribbeln: Ball zwischen rechter Hand und Boden, ein Aufprall pro "Huss"
  const t = (f % 12) / 12;
  const ballY = 0.75 + Math.abs(Math.cos(t * Math.PI)) * 1.6;
  const hand = -0.35 - Math.abs(Math.cos(t * Math.PI)) * 0.5;
  return (
    <Stage bg="#14101E" light="#C9D4FF">
      <Cam pos={[seite * 2, 4.2, 12.5 - f * 0.08]} look={[0, 3.4, 0]} fov={42} />
      <mesh position={[-5, 10, -30]}>
        <circleGeometry args={[2.2, 48]} />
        <meshBasicMaterial color={C.rose} />
      </mesh>
      {[-14, -6, 6, 14].map((x, i) => (
        <mesh key={x} position={[x, 4, -24 - i * 2]}>
          <boxGeometry args={[6, 8 + i * 2, 4]} />
          <meshToonMaterial color={i % 2 ? '#2E1424' : '#24324F'} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -10]}>
        <planeGeometry args={[60, 60]} />
        <meshToonMaterial color="#2A2633" />
      </mesh>
      <Figure look={look} pose={{ armR: hand, armL: -0.15, kopf: seite * 0.1 }} />
      <mesh position={[1.5, ballY, 0.9]} rotation={[f * 0.4, 0, 0]}>
        <sphereGeometry args={[0.7, 32, 16]} />
        <meshToonMaterial color="#F2C230" />
      </mesh>
    </Stage>
  );
};

// ---------- Untertitel: ein Wort nach dem anderen ----------
const Words: React.FC = () => {
  const f = useCurrentFrame();
  for (const s of SAETZE) {
    if (f < s.from || f >= s.to) continue;
    const words = s.text.split(' ');
    const step = (s.to - s.from) / words.length;
    const i = Math.min(words.length - 1, Math.floor((f - s.from) / step));
    const age = f - (s.from + i * step);
    const pop = 1 + 0.18 * Math.max(0, 1 - age / 4);
    const huss = words[i].startsWith('HUSS');
    return (
      <div style={{ position: 'absolute', left: 0, right: 0, top: huss ? 1180 : 1040, display: 'flex', justifyContent: 'center' }}>
        <div
          style={{
            fontFamily: FONT_HEAD, fontWeight: 900, fontStyle: 'italic', fontSize: huss ? 210 : 120, lineHeight: 1,
            color: huss ? C.pink : C.papier, WebkitTextStroke: `${huss ? 14 : 10}px ${C.tinte}`, paintOrder: 'stroke fill',
            textTransform: 'uppercase', transform: `scale(${pop})`,
          }}
        >
          {words[i]}
        </div>
      </div>
    );
  }
  return null;
};

// ---------- Abschlusskarte ----------
const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const r = interpolate(f, [0, 12], [0, 2300], { ...clamp, easing: Easing.in(Easing.cubic) });
  return (
    <AbsoluteFill style={{ clipPath: `circle(${r}px at 540px 960px)`, background: C.pink }}>
      <div style={{ position: 'absolute', left: 72, right: 72, top: 180 }}>
        <TopBar logo={[C.papier, C.pink]} color={C.tinte} id="meme-end" />
      </div>
      <div style={{ position: 'absolute', left: 72, top: 520, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <KineticWord text="Samstag" size={150} color={C.beere} start={6} />
        <KineticWord text="14:00 Uhr" size={210} color={C.papier} start={10} />
        <KineticWord text="Mühlentalschule" size={128} color={C.papier} start={16} />
        <KineticWord text="Bad Rappenau" size={96} color={C.tinte} start={22} />
        <div style={{ height: 40 }} />
        <KineticWord text="Kommt vorbei!" size={140} color={C.tinte} start={34} />
      </div>
    </AbsoluteFill>
  );
};

export const MEME_FRAMES = T.dauer;

// Texturen werden auf Canvas gezeichnet: erst rendern, wenn Barlow und die Trikotschrift geladen sind
const useFontsReady = () => {
  const [handle] = useState(() => delayRender('Schriften für Texturen'));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    Promise.all([document.fonts.load("italic 900 40px 'Barlow Condensed'"), document.fonts.load('40px Trikot')]).then(() => {
      setReady(true);
      continueRender(handle);
    });
  }, [handle]);
  return ready;
};

export const Meme: React.FC = () => {
  const f = useCurrentFrame();
  const ready = useFontsReady();
  if (!ready) return null;
  // "Außer uns": Club friert ein und wird grau
  const grey = f >= T.ausser ? 1 : 0;
  return (
    <AbsoluteFill style={{ background: C.tinte }}>
      <Sequence from={T.stadt} durationInFrames={T.hand - T.stadt}><Town /></Sequence>
      <Sequence from={T.hand} durationInFrames={T.frisbee - T.hand}><Club shot="hand" /></Sequence>
      <Sequence from={T.frisbee} durationInFrames={T.turner - T.frisbee}><Club shot="frisbee" /></Sequence>
      <Sequence from={T.turner} durationInFrames={T.jeder - T.turner}><Club shot="turner" /></Sequence>
      <Sequence from={T.jeder} durationInFrames={T.huss[0] - T.jeder}>
        <AbsoluteFill style={{ filter: grey ? 'grayscale(1) brightness(.7)' : undefined }}>
          <Club shot="weit" freezeAt={T.ausser - T.jeder} />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={T.huss[0]} durationInFrames={T.huss[1] - T.huss[0]}><Close mimik="grinsen" seite={-1} /></Sequence>
      <Sequence from={T.huss[1]} durationInFrames={T.huss[2] - T.huss[1]}><Close mimik="zwinkern" seite={1} /></Sequence>
      <Sequence from={T.huss[2]} durationInFrames={T.halle - T.huss[2]}><Close mimik="oh" seite={0} /></Sequence>
      <Sequence from={T.halle} durationInFrames={T.ende - T.halle}><Gym /></Sequence>
      <Sequence from={T.ende}><EndCard /></Sequence>

      {f < T.ende && <Words />}
    </AbsoluteFill>
  );
};
