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
  ort: [{ text: 'Mühlentalschule' }, { text: 'Bad Rappenau' }] as { text: string; breite?: number }[],
  ortKurz: 'Mühlentalschule Bad Rappenau',
  // Freisteller in public/ (nicht im Repo). png: Pixelmaße, ball: Mitte und Radius im PNG,
  // hoehe/links: Größe und Lage im 1080×1350-Post, hoeheStory/linksStory in der Story (1080×1920), dreht: Ball dreht sich (Bildfolge aus scripts/ball-spin.py)
  foto: { src: 'fotos/spieler-3.png', png: [871, 1543], ball: { x: 237, y: 265, r: 236 }, hoehe: 1150, links: 490, hoeheStory: 1400, linksStory: 400, dreht: false },
  gegner: [
    { name: 'ASV Eppelheim', zeilen: [{ text: 'ASV' }, { text: 'Eppelheim' }] },
    { name: 'VfB Reicholzheim 2', zeilen: [{ text: 'VfB' }, { text: 'Reicholzheim 2' }] },
  ] as Gegner[],
};
