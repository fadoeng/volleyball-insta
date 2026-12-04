// Zeitstempel der Sprachaufnahme aus ElevenLabs (Stimme "Andy - High Pitch", eleven_v4), in Sekunden der Rohaufnahme.
// Die Aufnahme wird um den Faktor TEMPO schneller und höher abgespielt (ffmpeg asetrate), alle Zeiten skalieren mit.
export const TEMPO = 1.18;
export const FPS = 30;
export const frame = (sek: number) => Math.round((sek / TEMPO) * FPS);

export const WORTE: { text: string; t: number }[] = [
  { text: 'In', t: 0.149 }, { text: 'dieser', t: 0.24 }, { text: 'Stadt', t: 0.56 }, { text: 'geht', t: 0.8 },
  { text: 'samstags', t: 0.96 }, { text: 'jeder', t: 1.52 }, { text: 'feiern.', t: 1.92 },
  { text: 'Die', t: 2.48 }, { text: 'Handballer.', t: 2.64 },
  { text: 'Die', t: 3.28 }, { text: 'Frisbee-Spieler.', t: 3.44 },
  { text: 'Sogar', t: 4.4 }, { text: 'die', t: 4.72 }, { text: 'Turner.', t: 4.96 },
  { text: 'Jeder', t: 5.52 }, { text: '…', t: 6.24 }, { text: 'außer', t: 6.347 }, { text: 'uns.', t: 6.64 },
  { text: 'HUSS!', t: 7.193 }, { text: 'HUSS!', t: 7.36 }, { text: 'HUSS!', t: 7.52 },
  { text: 'HUSS!', t: 7.84 }, { text: 'HUSS!', t: 8.053 }, { text: 'HUSS!', t: 8.2 },
  { text: 'HUSS!', t: 8.533 }, { text: 'HUSS!', t: 8.72 }, { text: 'HUSS!', t: 8.88 },
  { text: 'Wir', t: 9.52 }, { text: 'haben', t: 9.64 }, { text: 'nämlich', t: 9.813 }, { text: 'Spieltag', t: 10.08 },
  { text: 'gegen', t: 10.44 }, { text: 'Eppelheim', t: 10.68 }, { text: 'und', t: 11.12 }, { text: 'Reicholzheim.', t: 11.24 },
  { text: 'Samstag,', t: 11.92 }, { text: 'vierzehn', t: 12.4 }, { text: 'Uhr,', t: 12.8 }, { text: 'Mühlentalschule.', t: 13.013 },
  { text: 'Seid', t: 13.99 }, { text: 'dabei!', t: 14.16 },
];
export const SPRACHE_ENDE = 14.72;

// Startframe des n-ten Vorkommens eines Wortes
export const bei = (text: string, n = 0) => frame(WORTE.filter((w) => w.text === text)[n].t);
