import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, Audio, continueRender, staticFile, delayRender, Easing, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Figure, Look, Pose, TEAM } from './Figure';
import { TopBar } from '../Brand';
import { KineticWord } from '../Motion';
import { C, FONT_HEAD } from '../theme';
import { bei, frame, NACH_HUSS, SPRACHE_ENDE, WORTE } from './sprache';

// "In dieser Stadt geht samstags jeder feiern … außer uns. Huss huss huss."
// 9:16, 30 fps. Die Zeiten in T sind Platzhalter, bis die Sprachaufnahme da ist: dann auf die Wörter legen.
// Alle Zeiten kommen aus den Wort-Zeitstempeln der Sprachaufnahme (sprache.ts)
export const T = {
  stadt: 0, // "In dieser Stadt geht samstags jeder feiern."
  hand: bei('Die', 0), // "Die Handballer."
  frisbee: bei('Die', 1), // "Die Frisbee-Spieler."
  turner: bei('Sogar'), // "Sogar die Turner."
  jeder: bei('Jeder'), // "Jeder …"
  ausser: bei('…'), // "… außer uns."
  // dreimal "Huss huss huss!", jedes Mal eine andere Aktion in der Halle
  aufschlag: bei('HUSS!', 0),
  annahme: bei('HUSS!', 3),
  angriff: bei('HUSS!', 6),
  spieltag: Math.round(NACH_HUSS * 30), // "Wir haben nämlich Spieltag gegen Eppelheim und Reicholzheim."
  ende: bei('Samstag,'), // "Samstag, vierzehn Uhr, Mühlentalschule. Seid dabei!"
  dauer: frame(SPRACHE_ENDE) + 24,
};
// Die drei Huss eines Blocks, relativ zum Blockbeginn
const husse = (n: number): [number, number, number] => {
  const a = bei('HUSS!', n);
  return [0, bei('HUSS!', n + 1) - a, bei('HUSS!', n + 2) - a];
};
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

type Licht = 'nacht' | 'club' | 'halle';
const LICHT: Record<Licht, { himmel: string; boden: string; hemi: number; key: string; keyI: number; keyPos: [number, number, number]; fill: string; fillI: number }> = {
  // Mondlicht kühl von oben, warmes Licht aus Fenstern und Club von vorne
  nacht: { himmel: '#5B6FB8', boden: '#2A1420', hemi: 0.9, key: '#C9D4FF', keyI: 1.6, keyPos: [-10, 20, -10], fill: '#FFB86B', fillI: 1.4 },
  club: { himmel: '#FF5FA2', boden: '#3A0C26', hemi: 1.0, key: '#FFD1E6', keyI: 2.2, keyPos: [6, 16, 10], fill: '#7B5CFF', fillI: 1.6 },
  // Hallenlicht: hell von oben, leicht warm, weiche Schatten
  halle: { himmel: '#FFF8EE', boden: '#B98A5C', hemi: 1.1, key: '#FFFFFF', keyI: 2.4, keyPos: [6, 24, 12], fill: '#FFE9CC', fillI: 0.7 },
};
const Stage: React.FC<{ bg: string; children: React.ReactNode; preset?: Licht; light?: string }> = ({ bg, children, preset = 'halle' }) => {
  const l = LICHT[preset];
  return (
    <ThreeCanvas width={W} height={H} style={{ background: bg }} camera={{ fov: 40, near: 0.1, far: 400 }} shadows>
      <hemisphereLight args={[l.himmel, l.boden, l.hemi]} />
      <directionalLight
        position={l.keyPos}
        intensity={l.keyI}
        color={l.key}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-l.keyPos[0], 6, 14]} intensity={l.fillI} color={l.fill} />
      {children}
    </ThreeCanvas>
  );
};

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
  { haut: '#F2C9A6', shirt: '#1B2A55', hose: '#1B2A55', haar: { farbe: '#3B2417', stil: 'kurz' }, prop: 'handball' },
  { haut: '#C68B63', shirt: '#1B2A55', hose: '#1B2A55', haar: { farbe: '#140D0A', stil: 'kurz' } },
  { haut: '#F2C9A6', shirt: '#1B2A55', hose: '#1B2A55', haar: { farbe: '#E8C77A', stil: 'zopf' }, lippen: true, prop: 'handball' },
];
const FRISBEE: Look[] = [
  { haut: '#F2C9A6', shirt: '#F4F1EC', hose: '#2E3440', haar: { farbe: '#C9762E', stil: 'lang' }, muetze: 'stirnband', prop: 'frisbee', lippen: true },
  { haut: '#8D5B3E', shirt: '#F4F1EC', hose: '#2E3440', haar: { farbe: '#140D0A', stil: 'kurz' }, muetze: 'stirnband' },
  { haut: '#E9B892', shirt: '#F4F1EC', hose: '#2E3440', haar: { farbe: '#5A3A22', stil: 'kurz' }, prop: 'frisbee' },
];
const TURNER: Look[] = [
  { haut: '#F2C9A6', shirt: '#141014', hose: '#141014', haar: { farbe: '#2A1B14', stil: 'dutt' }, lippen: true },
  { haut: '#E9B892', shirt: '#141014', hose: '#141014', haar: { farbe: '#5A3A22', stil: 'kurz' } },
  { haut: '#C68B63', shirt: '#141014', hose: '#141014', haar: { farbe: '#140D0A', stil: 'dutt' }, lippen: true },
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
      <mesh position={[0, 7, 0]} material={new THREE.MeshStandardMaterial({ color: '#3A1028' })}>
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
    <Stage bg={C.tinte} preset="nacht">
      <Cam pos={[0, 5, z]} look={[0, 4, z - 20]} fov={55} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]} material={new THREE.MeshStandardMaterial({ color: '#2A1420' })}>
        <planeGeometry args={[60, 120]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -20]} material={new THREE.MeshStandardMaterial({ color: '#3D2232' })}>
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
    <Stage bg="#2A0C1E" preset="club">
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

// ---------- Szene 3: Halle, drei Aktionen auf "Huss huss huss" ----------
// Die Choreografie ist auf 36 Takt-Frames geschrieben (ein "Huss" alle 12). Hall rechnet die echten Frames
// darauf um, sodass jedes Huss genau auf sein Wort in der Aufnahme fällt.
type KF = [number, number][];
const kf = (f: number, keys: KF) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    const [t0, v0] = keys[i - 1];
    if (f <= t1) {
      const u = (f - t0) / (t1 - t0);
      return v0 + (v1 - v0) * (u * u * (3 - 2 * u));
    }
  }
  return keys[keys.length - 1][1];
};
// Ballflug als Parabel zwischen zwei Punkten
const arc = (f: number, t0: number, t1: number, a: [number, number, number], b: [number, number, number], hoch: number): [number, number, number] => {
  const u = Math.min(1, Math.max(0, (f - t0) / (t1 - t0)));
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + hoch * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u];
};

const READY: Pose = { y: -0.15, armL: -0.7, armR: -0.7, armLz: -0.25, armRz: -0.25, neig: 0.15, beinL: 0.2, beinR: 0.2 };
// Grundaufstellung auf unserer Seite (z > 0), alle schauen zum Netz (-z)
const AUF: Record<string, [number, number, number]> = {
  Luca: [0, 0, 2.6], Ivan: [-5.5, 0, 2.6], Berit: [5.5, 0, 2.6], Gabi: [3, 0, 3.4],
  Daniel: [-5, 0, 8], Michelle: [0, 0, 9], Maren: [5, 0, 8], Lina: [-8, 0, 12],
};

const HallSet: React.FC = () => {
  const floor = useMemo(
    () =>
      tex(1024, 1024, (ctx) => {
        ctx.fillStyle = '#D9A066';
        ctx.fillRect(0, 0, 1024, 1024);
        for (let x = 0; x < 1024; x += 32) {
          ctx.fillStyle = x % 64 ? 'rgba(150,90,40,.10)' : 'rgba(255,230,190,.10)';
          ctx.fillRect(x, 0, 32, 1024);
        }
        // Spielfeld 18 × 9 m auf 1024 px = 40 Einheiten
        ctx.strokeStyle = C.papier;
        ctx.lineWidth = 6;
        const u = 1024 / 40;
        ctx.strokeRect(512 - 9 * u, 512 - 18 * u, 18 * u, 36 * u);
        ctx.beginPath();
        ctx.moveTo(512 - 9 * u, 512);
        ctx.lineTo(512 + 9 * u, 512);
        ctx.moveTo(512 - 9 * u, 512 - 6 * u);
        ctx.lineTo(512 + 9 * u, 512 - 6 * u);
        ctx.moveTo(512 - 9 * u, 512 + 6 * u);
        ctx.lineTo(512 + 9 * u, 512 + 6 * u);
        ctx.stroke();
      }),
    [],
  );
  const net = useMemo(
    () =>
      tex(512, 64, (ctx) => {
        ctx.clearRect(0, 0, 512, 64);
        ctx.strokeStyle = '#1A1418';
        ctx.lineWidth = 2;
        for (let x = 0; x <= 512; x += 8) {
          ctx.beginPath();
          ctx.moveTo(x, 6);
          ctx.lineTo(x, 64);
          ctx.stroke();
        }
        for (let y = 6; y <= 64; y += 8) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(512, y);
          ctx.stroke();
        }
        ctx.fillStyle = C.papier;
        ctx.fillRect(0, 0, 512, 7);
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
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial map={floor} roughness={0.6} />
      </mesh>
      {/* Wände */}
      <mesh position={[0, 12, -20]} receiveShadow>
        <planeGeometry args={[40, 24]} />
        <meshStandardMaterial color="#E6DCCD" roughness={0.9} />
      </mesh>
      <mesh position={[-20, 12, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[40, 24]} />
        <meshStandardMaterial color="#DDD2C2" roughness={0.9} />
      </mesh>
      <mesh position={[20, 12, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[40, 24]} />
        <meshStandardMaterial color="#DDD2C2" roughness={0.9} />
      </mesh>
      <mesh position={[0, 15, -19.9]}>
        <planeGeometry args={[18, 3]} />
        <meshBasicMaterial map={banner} />
      </mesh>
      {/* Netz in der Mitte, Oberkante 6,2 */}
      <mesh position={[0, 5.4, 0]}>
        <planeGeometry args={[19, 1.6]} />
        <meshBasicMaterial map={net} transparent side={THREE.DoubleSide} />
      </mesh>
      {[-9.6, 9.6].map((x) => (
        <mesh key={x} position={[x, 3.3, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.15, 6.6, 12]} />
          <meshStandardMaterial color="#2A2A30" roughness={0.4} metalness={0.3} />
        </mesh>
      ))}
    </>
  );
};

const Ball3: React.FC<{ p: [number, number, number]; spin: number }> = ({ p, spin }) => (
  <mesh position={p} rotation={[spin, spin * 0.6, 0]} castShadow>
    <sphereGeometry args={[0.6, 32, 16]} />
    <meshStandardMaterial color="#FFD43B" emissive="#5A4300" roughness={0.45} />
  </mesh>
);

// Aufprall-Ring auf dem Boden (Kreis wie im Brand Kit)
const Impact: React.FC<{ f: number; at: number; p: [number, number] }> = ({ f, at, p }) => {
  const age = f - at;
  if (age < 0 || age > 12) return null;
  const r = 0.6 + age * 0.45;
  return (
    <mesh position={[p[0], 0.03, p[1]]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[r, r + 0.35 * (1 - age / 12) + 0.05, 48]} />
      <meshBasicMaterial color={C.pink} transparent opacity={1 - age / 12} />
    </mesh>
  );
};

// Gegner auf der anderen Netzseite (z < 0), schauen zu uns (+z). Trikotfarben sind Platzhalter.
const GEGNER_LOOK: Look[] = [
  { haut: '#F2C9A6', shirt: '#F4F1EC', hose: '#1F4E9A', haar: { farbe: '#2A1B14', stil: 'kurz' } },
  { haut: '#E9B892', shirt: '#F4F1EC', hose: '#1F4E9A', haar: { farbe: '#D9B070', stil: 'zopf' }, lippen: true },
  { haut: '#C68B63', shirt: '#F4F1EC', hose: '#1F4E9A', haar: { farbe: '#140D0A', stil: 'kurz' } },
  { haut: '#F2C9A6', shirt: '#F4F1EC', hose: '#1F4E9A', haar: { farbe: '#5A3A22', stil: 'lang' }, lippen: true },
  { haut: '#F2C9A6', shirt: '#F4F1EC', hose: '#1F4E9A', haar: { farbe: '#3B2417', stil: 'kurz' } },
  { haut: '#8D5B3E', shirt: '#F4F1EC', hose: '#1F4E9A', haar: { farbe: '#140D0A', stil: 'dutt' }, lippen: true },
];
const GEGNER_POS: [number, number, number][] = [[-5, 0, -2.8], [0.2, 0, -2.4], [5, 0, -2.8], [-5.5, 0, -9], [0, 0, -10], [5.5, 0, -9]];

type Aktion = 'aufschlag' | 'annahme' | 'angriff';
// Wer pro Aktion im Bild steht: die Beteiligten und ein paar Mitspieler, die die Sicht nicht verdecken
const ZEIGEN: Record<Aktion, string[]> = {
  aufschlag: ['Ivan', 'Luca', 'Berit', 'Gabi', 'Daniel'],
  annahme: ['Michelle', 'Gabi', 'Daniel', 'Maren', 'Lina'],
  angriff: ['Daniel', 'Gabi', 'Maren', 'Lina'],
};
const Hall: React.FC<{ aktion: Aktion; huss: [number, number, number] }> = ({ aktion, huss }) => {
  // echte Frames auf Takt-Frames abbilden: Huss k liegt bei 12 k, nach dem dritten Huss läuft die Aktion
  // bis zum Ende der Szene auf Takt-Frame 40 aus
  const real = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const f =
    real < huss[1]
      ? (12 * real) / huss[1]
      : real < huss[2]
        ? 12 + (12 * (real - huss[1])) / (huss[2] - huss[1])
        : 24 + (16 * (real - huss[2])) / Math.max(1, durationInFrames - 1 - huss[2]);
  const poses: Record<string, { pos: [number, number, number]; pose: Pose }> = {};
  for (const m of TEAM) poses[m.name] = { pos: AUF[m.name], pose: { ...READY, y: READY.y! + Math.sin((f + m.name.length * 3) * 0.3) * 0.04 } };
  let ball: [number, number, number] = [0, -5, 0];
  let cam: { pos: [number, number, number]; look: [number, number, number]; fov: number };
  let impact: React.ReactNode = null;

  if (aktion === 'aufschlag') {
    // Ivan schlägt von hinten auf: Huss 1 Anwurf, Huss 2 Sprung, Huss 3 Schlag
    const z = 15;
    poses.Ivan = {
      pos: [1.5, 0, z],
      pose: {
        armL: kf(f, [[0, -0.3], [4, -2.9], [12, -2.9], [16, -0.4]]),
        armR: kf(f, [[0, -0.3], [12, -0.6], [18, -3.7], [24, -1.0], [30, -0.4]]),
        y: kf(f, [[0, 0], [12, 0], [18, 2.2], [24, 1.6], [30, 0]]),
        neig: kf(f, [[0, 0], [18, -0.15], [24, 0.25], [30, 0]]),
        beinL: kf(f, [[12, 0], [16, 0.5], [24, -0.3], [30, 0]]),
        beinR: kf(f, [[12, 0], [16, 0.5], [24, -0.3], [30, 0]]),
      },
    };
    ball = f < 22 ? arc(f, 2, 18, [2.2, 3.4, z + 0.6], [2.2, 9.6, z + 0.4], 4) : arc(f, 22, 36, [2.2, 9.4, z - 0.4], [-1, 1.2, -12], 3);
    // Huss 1 von vorne auf den Anwurf, Huss 2 seitlich beim Sprung, Huss 3 von hinten über das Netz
    cam = [
      { pos: [4.5, 3.2, z - 8 + f * 0.05], look: [1.5, 5.5, z], fov: 48 },
      { pos: [16, 5.5, z], look: [0, 6.5, z - 1], fov: 54 },
      { pos: [2.5, 8.5, z + 8 - (f - 24) * 0.1], look: [0, 4, -2], fov: 50 },
    ][Math.min(2, Math.floor(f / 12))] as typeof cam;
  } else if (aktion === 'annahme') {
    // Michelle nimmt an (Bagger), Gabi spielt zu (Pritschen)
    poses.Michelle = {
      pos: [-1.5, 0, 9],
      pose: {
        armL: kf(f, [[0, -0.6], [8, -1.15], [14, -1.25], [20, -0.8]]),
        armR: kf(f, [[0, -0.6], [8, -1.15], [14, -1.25], [20, -0.8]]),
        armLz: -0.35, armRz: -0.35,
        neig: kf(f, [[0, 0.2], [10, 0.45], [16, 0.2]]),
        y: kf(f, [[0, -0.1], [10, -0.4], [16, -0.1]]),
        beinL: 0.4, beinR: 0.4,
      },
    };
    poses.Gabi = {
      pos: [4.5, 0, 2.6],
      pose: {
        armL: kf(f, [[0, -0.7], [16, -2.7], [24, -2.9], [30, -2.4]]),
        armR: kf(f, [[0, -0.7], [16, -2.7], [24, -2.9], [30, -2.4]]),
        y: kf(f, [[0, 0], [22, 0], [26, 0.5], [32, 0]]),
      },
    };
    ball = f < 12 ? arc(f, -2, 12, [-4, 8, -12], [-1.5, 2.4, 9.8], 4) : f < 24 ? arc(f, 12, 24, [-1.5, 2.4, 9.8], [4.5, 7.6, 3.0], 5) : arc(f, 24, 40, [4.5, 7.6, 3.0], [-3, 9, 1.8], 3);
    // Huss 1 von hinten auf den anfliegenden Ball, Huss 2 seitlich auf den Bagger, Huss 3 seitlich auf Gabis Zuspiel
    cam = [
      { pos: [-1.5, 8, 21 - f * 0.08], look: [-1.5, 4, 0], fov: 50 },
      { pos: [-14, 4, 9.5], look: [-1.5, 3, 9], fov: 44 },
      { pos: [13, 4, 4.5], look: [4.5, 6.2, 2.6], fov: 46 },
    ][Math.min(2, Math.floor(f / 12))] as typeof cam;
  } else {
    // Daniel greift an: Anlauf, Absprung, Schmetterball ins gegnerische Feld
    poses.Daniel = {
      pos: [-1.5, 0, kf(f, [[0, 7.5], [12, 2.4]])],
      pose: {
        armL: kf(f, [[0, 0.6], [10, 1.0], [16, -3.0], [22, -2.0], [30, -0.4]]),
        armR: kf(f, [[0, 0.6], [10, 1.0], [16, -3.5], [20, -3.7], [23, -0.8], [30, -0.4]]),
        y: kf(f, [[0, 0], [12, -0.3], [19, 3.0], [24, 2.2], [32, 0]]),
        neig: kf(f, [[0, 0.3], [14, 0], [19, -0.25], [23, 0.35], [30, 0]]),
        beinL: kf(f, [[0, -0.5], [5, 0.5], [10, -0.5], [14, 0.4], [30, 0]]),
        beinR: kf(f, [[0, 0.5], [5, -0.5], [10, 0.5], [14, 0.4], [30, 0]]),
      },
    };
    poses.Gabi = { pos: [2.5, 0, 2.6], pose: { armL: -2.6, armR: -2.6 } };
    ball = f < 21 ? arc(f, 0, 21, [2.5, 7.8, 2.6], [-0.9, 9.9, 2.0], 2.5) : arc(f, 21, 26, [-0.9, 9.9, 2.0], [0.5, 0.6, -7], 0);
    if (f > 26) ball = [0.5 + (f - 26) * 0.1, 0.6 + Math.max(0, Math.sin((f - 26) * 0.35)) * 2, -7 - (f - 26) * 0.4];
    impact = <Impact f={f} at={26} p={[0.5, -7]} />;
    // Huss 1 hinter Daniel beim Anlauf, Huss 2 seitlich auf Sprung und Block, Huss 3 flach auf den Einschlag
    cam = [
      { pos: [-1.5, 3, 15 - f * 0.1], look: [-1.5, 5, 2], fov: 50 },
      { pos: [14, 6, 5], look: [-1, 6.8, 0.5], fov: 48 },
      { pos: [-12, 2.2, -5], look: [0.5, 1.2, -7], fov: 50 },
    ][Math.min(2, Math.floor(f / 12))] as typeof cam;
  }
  return (
    <Stage bg="#E6DCCD" preset="halle">
      <Cam pos={cam.pos} look={cam.look} fov={cam.fov} />
      <HallSet />
      {TEAM.filter((m) => ZEIGEN[aktion].includes(m.name)).map((m) => (
        <Figure key={m.name} look={m.look} pose={{ ...poses[m.name].pose, dreh: Math.PI }} position={poses[m.name].pos} />
      ))}
      {GEGNER_LOOK.map((l, i) => {
        // beim Angriff springen die beiden mittleren Netzspieler zum Block, aber zu spät
        const block = aktion === 'angriff' && (i === 0 || i === 1);
        const pos: [number, number, number] = block ? [i === 0 ? -2.6 : -0.4, 0, -1.3] : GEGNER_POS[i];
        const pose: Pose = block
          ? { y: kf(f, [[0, 0], [18, 0], [24, 2.6], [32, 0]]), armL: kf(f, [[0, -0.7], [18, -2.9]]), armR: kf(f, [[0, -0.7], [18, -2.9]]) }
          : { ...READY, y: READY.y! + Math.sin((f + i * 5) * 0.3) * 0.04 };
        return <Figure key={`g${i}`} look={l} position={pos} pose={pose} />;
      })}
      <Ball3 p={ball} spin={f * 0.35} />
      {impact}
    </Stage>
  );
};

// ---------- "Wir haben nämlich Spieltag …": alle acht in einer Reihe, jubeln im Takt ----------
const Lineup: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Stage bg="#E6DCCD" preset="halle">
      <Cam pos={[0, 5.5, 24 - f * 0.08]} look={[0, 4.2, 4]} fov={44} />
      <HallSet />
      {TEAM.map((m, i) => {
        const b = ((f + i * 2) % BEAT) / BEAT;
        const hop = Math.sin(b * Math.PI);
        return (
          <Figure
            key={m.name}
            look={m.look}
            position={[(i - 3.5) * 2.5, 0, 4 + (i % 2) * 1.2]}
            pose={{ y: hop * 0.8, armL: -2.8 - hop * 0.3, armR: -2.8 - hop * 0.3, armLz: 0.25, armRz: 0.25, beinL: hop * 0.2, beinR: -hop * 0.2 }}
          />
        );
      })}
    </Stage>
  );
};

// ---------- Untertitel: ein Wort nach dem anderen ----------
const Words: React.FC = () => {
  const f = useCurrentFrame();
  let i = -1;
  for (let k = 0; k < WORTE.length; k++) if (frame(WORTE[k].t) <= f) i = k;
  if (i < 0) return null;
  const words = WORTE.map((w) => w.text);
  const age = f - frame(WORTE[i].t);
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
        <KineticWord text="Samstag" size={150} color={C.beere} start={0} />
        <KineticWord text="14:00 Uhr" size={210} color={C.papier} start={bei('vierzehn') - T.ende} />
        <KineticWord text="Mühlentalschule" size={128} color={C.papier} start={bei('Mühlentalschule.') - T.ende} />
        <KineticWord text="Bad Rappenau" size={96} color={C.tinte} start={bei('Mühlentalschule.') - T.ende + 6} />
        <div style={{ height: 40 }} />
        <KineticWord text="Seid dabei!" size={160} color={C.tinte} start={bei('Seid') - T.ende} />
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

const TON = 'audio/meme.wav';
// ton: fertiger Ton aus public/audio/meme.wav (bereits schneller und höher, siehe sprache.ts)
export const Meme: React.FC<{ ton?: boolean }> = ({ ton = false }) => {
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
      <Sequence from={T.jeder} durationInFrames={T.aufschlag - T.jeder}>
        <AbsoluteFill style={{ filter: grey ? 'grayscale(1) brightness(.7)' : undefined }}>
          <Club shot="weit" freezeAt={T.ausser - T.jeder} />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={T.aufschlag} durationInFrames={T.annahme - T.aufschlag}><Hall aktion="aufschlag" huss={husse(0)} /></Sequence>
      <Sequence from={T.annahme} durationInFrames={T.angriff - T.annahme}><Hall aktion="annahme" huss={husse(3)} /></Sequence>
      <Sequence from={T.angriff} durationInFrames={T.spieltag - T.angriff}><Hall aktion="angriff" huss={husse(6)} /></Sequence>
      <Sequence from={T.spieltag} durationInFrames={T.ende - T.spieltag}><Lineup /></Sequence>
      <Sequence from={T.ende}><EndCard /></Sequence>

      {f < T.ende && <Words />}
      {ton && <Audio src={staticFile(TON)} />}
    </AbsoluteFill>
  );
};
