// Inhalt des Spieltag-Loops. Für den nächsten Spieltag nur hier ändern.
// zeilen: wie der Gegnername im großen Text umbricht; breite: Höchstbreite einer Zeile in px,
// falls sie sonst hinter die Spielerin oder den Spieler läuft.
export type Gegner = { name: string; zeilen: { text: string; breite?: number }[] };

export const SPIELTAG = {
  nr: 2,
  wochentag: 'Samstag',
  datum: '05.12.',
  zeit: '14:00 Uhr',
  heim: true,
  // große Zeilen in der Hallen-Szene und kleine Zeile im Infoblock
  ort: [{ text: 'Bad Rappenau' }] as { text: string; breite?: number }[],
  ortKurz: 'Bad Rappenau',
  gegner: [
    { name: 'ASV Eppelheim', zeilen: [{ text: 'ASV' }, { text: 'Eppelheim' }] },
    { name: 'VfB Reicholzheim 2', zeilen: [{ text: 'VfB' }, { text: 'Reicholzheim 2' }] },
  ] as Gegner[],
};
