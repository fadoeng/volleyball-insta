import React, { useMemo } from 'react';
import * as THREE from 'three';
import type {} from '@react-three/fiber';
import { C } from '../theme';

// Klötzchen-Figur im Stil von Roblox: Kopf, Rumpf, zwei Arme, zwei Beine. Maße in Welteinheiten,
// Füße stehen auf y = 0, die Figur schaut in +z (zur Kamera).

export type Look = {
  haut: string;
  haar?: { farbe: string; stil: 'kurz' | 'lang' | 'zopf' | 'dutt' | 'glatze' | 'bob' };
  brille?: boolean;
  bart?: string; // Farbe des Kinnbarts
  // Oberteil: Trikot mit Nummer oder einfarbig
  trikot?: number;
  shirt?: string;
  hose?: string;
  muetze?: 'koch' | 'stirnband';
  // Gegenstand in der rechten Hand
  prop?: 'handball' | 'frisbee' | 'volleyball';
  lippen?: boolean;
  mimik?: 'laecheln' | 'grinsen' | 'zwinkern' | 'oh';
};

export type Pose = {
  armL?: number; // Drehung um die Schulter (x-Achse), 0 = hängt, -PI = nach oben
  armR?: number;
  armLz?: number; // seitlich abspreizen
  armRz?: number;
  beinL?: number;
  beinR?: number;
  y?: number; // Sprunghöhe
  dreh?: number; // Drehung um die Hochachse
  neig?: number; // Vorbeugen
  kopf?: number; // Kopf neigen (z)
};

const canvasTex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

// Glatter Kunststoff wie bei Roblox
const plastic = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0, ...o });
const flat = (color: string) => plastic({ color });

const faceTex = (l: Look) =>
  canvasTex(256, 256, (ctx) => {
    ctx.fillStyle = l.haut;
    ctx.fillRect(0, 0, 256, 256);
    const m = l.mimik ?? 'laecheln';
    // Augen (beim Zwinkern rechts nur ein Strich)
    ctx.fillStyle = C.tinte;
    ctx.strokeStyle = C.tinte;
    ctx.lineCap = 'round';
    for (const x of [86, 170]) {
      if (m === 'zwinkern' && x === 170) {
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(x - 16, 116);
        ctx.lineTo(x + 16, 108);
        ctx.stroke();
        continue;
      }
      const big = m === 'oh' ? 1.4 : 1;
      ctx.beginPath();
      ctx.ellipse(x, 112, 12 * big, 18 * big, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 10;
    if (m === 'oh') {
      // erschrockenes O
      ctx.beginPath();
      ctx.ellipse(128, 176, 20, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (m === 'grinsen' || m === 'zwinkern') {
      // offenes D-Grinsen
      ctx.beginPath();
      ctx.moveTo(78, 150);
      ctx.lineTo(178, 150);
      ctx.arc(128, 150, 50, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#E35B7C';
      ctx.beginPath();
      ctx.ellipse(128, 186, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(128, 150, 44, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }
    if (l.lippen && m === 'laecheln') {
      ctx.strokeStyle = '#B23A5E';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(128, 150, 44, 0.28 * Math.PI, 0.72 * Math.PI);
      ctx.stroke();
    }
    if (l.bart) {
      ctx.fillStyle = l.bart;
      ctx.fillRect(112, 206, 32, 34);
      ctx.fillRect(100, 140, 56, 8);
    }
    if (l.brille) {
      ctx.strokeStyle = C.tinte;
      ctx.lineWidth = 9;
      ctx.strokeRect(56, 84, 60, 54);
      ctx.strokeRect(140, 84, 60, 54);
      ctx.beginPath();
      ctx.moveTo(116, 104);
      ctx.lineTo(140, 104);
      ctx.stroke();
    }
  });

// Trikot nach den Fotos: Magenta, schwarze Bahn auf der linken Bildseite, schwarzes Dreieck unten rechts,
// schwarzer V-Ausschnitt, Nummer oben rechts, BAUER und FEEL THE HEAT in Weiß.
export const MAGENTA = '#C8166A';
const jerseyTex = (nr: number, back: boolean) =>
  canvasTex(512, 512, (ctx) => {
    ctx.fillStyle = MAGENTA;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#141014';
    if (!back) {
      ctx.fillRect(70, 0, 96, 512); // Bahn links
      ctx.beginPath(); // Dreieck unten rechts
      ctx.moveTo(512, 300);
      ctx.lineTo(512, 512);
      ctx.lineTo(300, 512);
      ctx.fill();
      ctx.beginPath(); // V-Ausschnitt
      ctx.moveTo(176, 0);
      ctx.lineTo(256, 92);
      ctx.lineTo(336, 0);
      ctx.fill();
      ctx.fillStyle = MAGENTA;
      ctx.beginPath();
      ctx.moveTo(204, 0);
      ctx.lineTo(256, 62);
      ctx.lineTo(308, 0);
      ctx.fill();
      ctx.fillStyle = '#F7F2F4';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${nr > 9 ? 110 : 130}px Trikot, 'Barlow Condensed'`;
      ctx.fillText(String(nr), 400, 150);
      ctx.font = "900 112px 'Barlow Condensed'";
      ctx.fillText('BAUER', 300, 300);
      ctx.font = "800 54px 'Barlow Condensed'";
      ctx.fillText('FEEL THE HEAT', 300, 376);
    } else {
      ctx.fillRect(346, 0, 96, 512);
      ctx.fillStyle = '#F7F2F4';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${nr > 9 ? 230 : 270}px Trikot, 'Barlow Condensed'`;
      ctx.fillText(String(nr), 230, 270);
    }
  });

const vballTex = () =>
  canvasTex(256, 128, (ctx) => {
    ctx.fillStyle = '#F2C230';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#2B3AA8';
    for (const y of [30, 86]) {
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 8) ctx.lineTo(x, y + Math.sin(x / 20) * 10);
      for (let x = 256; x >= 0; x -= 8) ctx.lineTo(x, y + 14 + Math.sin(x / 20) * 10);
      ctx.fill();
    }
  });

// Roblox-Kopf: Zylinder mit gerundeten Kanten (Lathe-Profil). Das Gesicht liegt vorne auf der Rundung,
// dafür wird die Gesichtstextur schmal in die Mitte einer umlaufenden Hauttextur gesetzt.
const HEAD_R = 0.66;
const headGeo = (() => {
  const pts: THREE.Vector2[] = [];
  const h = 0.62; // halbe Höhe
  const rc = 0.24; // Kantenradius
  pts.push(new THREE.Vector2(0, -h));
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2);
    pts.push(new THREE.Vector2(HEAD_R - rc + Math.cos(a) * rc, -h + rc + Math.sin(a) * rc));
  }
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    pts.push(new THREE.Vector2(HEAD_R - rc + Math.cos(a) * rc, h - rc + Math.sin(a) * rc));
  }
  pts.push(new THREE.Vector2(0, h));
  // phiStart = PI legt die Texturmitte (u = 0.5) nach vorne (+z)
  const g = new THREE.LatheGeometry(pts, 48, Math.PI, Math.PI * 2);
  // v nur aus der Höhe, sonst streckt sich das Gesicht über die gerundeten Kanten
  const pos = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setY(i, (pos.getY(i) + h) / (2 * h));
  uv.needsUpdate = true;
  return g;
})();
const headTex = (l: Look) => {
  const face = faceTex(l).image as HTMLCanvasElement;
  return canvasTex(820, 256, (ctx) => {
    ctx.fillStyle = l.haut;
    ctx.fillRect(0, 0, 820, 256);
    ctx.drawImage(face, 410 - 128, 0, 256, 256);
  });
};

const Box: React.FC<{ size: [number, number, number]; pos: [number, number, number]; mat: THREE.Material | THREE.Material[] }> = ({ size, pos, mat }) => (
  <mesh position={pos} material={mat} castShadow receiveShadow>
    <boxGeometry args={size} />
  </mesh>
);

export const Figure: React.FC<{ look: Look; pose?: Pose; position?: [number, number, number]; scale?: number }> = ({
  look, pose = {}, position = [0, 0, 0], scale = 1,
}) => {
  const mats = useMemo(() => {
    const skin = flat(look.haut);
    const shirtColor = look.trikot != null ? MAGENTA : look.shirt ?? '#888';
    const shirt = flat(shirtColor);
    const torso = look.trikot != null
      ? [shirt, shirt, shirt, shirt, new THREE.MeshStandardMaterial({ roughness: 0.55, map: jerseyTex(look.trikot, false) }), new THREE.MeshStandardMaterial({ roughness: 0.55, map: jerseyTex(look.trikot, true) })]
      : shirt;
    const hose = flat(look.hose ?? C.tinte);
    const hair = flat(look.haar?.farbe ?? '#000');
    // Kopf: Gesicht nur vorne
    const head = new THREE.MeshStandardMaterial({ roughness: 0.55, map: headTex(look) });
    return { skin, shirt, torso, hose, hair, head, black: flat(C.tinte), white: flat('#F4F1EC'), ball: plastic({ color: '#E8A21E', flatShading: true }), disc: flat('#F26B1D'), vball: new THREE.MeshStandardMaterial({ roughness: 0.55, map: vballTex() }) };
  }, [look]);

  const p = { armL: 0, armR: 0, armLz: 0, armRz: 0, beinL: 0, beinR: 0, y: 0, dreh: 0, neig: 0, kopf: 0, ...pose };
  const h = look.haar;
  return (
    <group position={position} scale={scale} rotation={[0, p.dreh, 0]}>
      <group position={[0, p.y, 0]}>
        {/* Beine, Drehpunkt an der Hüfte */}
        <group position={[-0.5, 2, 0]} rotation={[p.beinL, 0, 0]}>
          <Box size={[0.95, 2, 0.95]} pos={[0, -1, 0]} mat={mats.hose} />
        </group>
        <group position={[0.5, 2, 0]} rotation={[p.beinR, 0, 0]}>
          <Box size={[0.95, 2, 0.95]} pos={[0, -1, 0]} mat={mats.hose} />
        </group>
        {/* Oberkörper kippt an der Hüfte */}
        <group position={[0, 2, 0]} rotation={[p.neig, 0, 0]}>
          <Box size={[2, 2, 1]} pos={[0, 1, 0]} mat={mats.torso} />
          {/* Arme: Ärmel in Shirtfarbe, Hände in Hautfarbe */}
          <group position={[-1.5, 1.9, 0]} rotation={[p.armL, 0, -p.armLz]}>
            <Box size={[0.95, 0.9, 0.95]} pos={[0, -0.45, 0]} mat={look.trikot != null ? mats.black : mats.shirt} />
            {look.trikot != null && <Box size={[0.97, 0.14, 0.97]} pos={[0, -0.86, 0]} mat={mats.shirt} />}
            <Box size={[0.94, 1.1, 0.94]} pos={[0, -1.45, 0]} mat={mats.skin} />
          </group>
          <group position={[1.5, 1.9, 0]} rotation={[p.armR, 0, p.armRz]}>
            <Box size={[0.95, 0.9, 0.95]} pos={[0, -0.45, 0]} mat={mats.shirt} />
            <Box size={[0.94, 1.1, 0.94]} pos={[0, -1.45, 0]} mat={mats.skin} />
            {look.prop === 'handball' && (
              <mesh position={[0, -2.35, 0.1]} material={mats.ball}><icosahedronGeometry args={[0.55, 1]} /></mesh>
            )}
            {look.prop === 'volleyball' && (
              <mesh position={[0, -2.5, 0.3]} material={mats.vball}><sphereGeometry args={[0.75, 32, 16]} /></mesh>
            )}
            {look.prop === 'frisbee' && (
              <mesh position={[0, -2.1, 0.5]} rotation={[0.3, 0, 0]} material={mats.disc}><cylinderGeometry args={[0.9, 0.9, 0.12, 24]} /></mesh>
            )}
          </group>
          {/* Kopf */}
          <group position={[0, 2.65, 0]} rotation={[0, 0, p.kopf]}>
            <mesh geometry={headGeo} material={mats.head} castShadow />
            {h && h.stil !== 'glatze' && <Box size={[1.37, 0.35, 1.37]} pos={[0, 0.66, -0.02]} mat={mats.hair} />}
            {h && h.stil !== 'glatze' && <Box size={[1.37, 0.9, 0.3]} pos={[0, 0.2, -0.6]} mat={mats.hair} />}
            {h?.stil === 'kurz' && <Box size={[1.37, 0.25, 0.2]} pos={[0, 0.48, 0.6]} mat={mats.hair} />}
            {h?.stil === 'bob' && <>
              <Box size={[0.2, 1.05, 1.3]} pos={[-0.66, 0.05, -0.02]} mat={mats.hair} />
              <Box size={[0.2, 1.05, 1.3]} pos={[0.66, 0.05, -0.02]} mat={mats.hair} />
            </>}
            {h?.stil === 'lang' && <>
              <Box size={[1.45, 2.4, 0.35]} pos={[0, -0.6, -0.62]} mat={mats.hair} />
              <Box size={[0.2, 1.6, 1.0]} pos={[-0.68, -0.2, -0.15]} mat={mats.hair} />
              <Box size={[0.2, 1.6, 1.0]} pos={[0.68, -0.2, -0.15]} mat={mats.hair} />
            </>}
            {h?.stil === 'zopf' && <Box size={[0.4, 1.2, 0.4]} pos={[0, 0.1, -0.85]} mat={mats.hair} />}
            {h?.stil === 'dutt' && <Box size={[0.6, 0.45, 0.6]} pos={[0, 1.0, -0.15]} mat={mats.hair} />}
            {look.muetze === 'stirnband' && <Box size={[1.33, 0.22, 1.33]} pos={[0, 0.35, 0]} mat={mats.white} />}
            {look.muetze === 'koch' && <>
              <Box size={[1.3, 0.3, 1.3]} pos={[0, 0.78, 0]} mat={mats.white} />
              <Box size={[1.1, 0.9, 1.1]} pos={[0, 1.35, 0]} mat={mats.white} />
            </>}
          </group>
        </group>
      </group>
    </group>
  );
};

// Kader mit Merkmalen. Hauttöne und Haarfarben grob nach Beschreibung.
const HELL = '#F2C9A6';
export const TEAM: { name: string; look: Look }[] = [
  { name: 'Luca', look: { haut: HELL, trikot: 1, haar: { farbe: '#2A1B14', stil: 'kurz' } } },
  { name: 'Ivan', look: { haut: HELL, trikot: 3, haar: { farbe: '#3B2417', stil: 'kurz' }, bart: '#3B2417' } },
  { name: 'Berit', look: { haut: HELL, trikot: 4, haar: { farbe: '#E8C77A', stil: 'bob' }, brille: true, lippen: true } },
  { name: 'Gabi', look: { haut: HELL, trikot: 8, haar: { farbe: '#B9AFA6', stil: 'bob' }, lippen: true } },
  { name: 'Daniel', look: { haut: HELL, trikot: 9, haar: { farbe: '#5A3A22', stil: 'kurz' } } },
  { name: 'Michelle', look: { haut: HELL, trikot: 15, haar: { farbe: '#D9B070', stil: 'zopf' }, lippen: true } },
  { name: 'Maren', look: { haut: HELL, trikot: 17, haar: { farbe: '#5A3A22', stil: 'lang' }, lippen: true } },
  { name: 'Lina', look: { haut: HELL, trikot: 22, haar: { farbe: '#E8C77A', stil: 'lang' }, brille: true, lippen: true } },
];
