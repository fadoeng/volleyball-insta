import { cancelRender, continueRender, delayRender, staticFile } from 'remotion';

// Schriften liegen lokal in public/fonts (Barlow, SIL Open Font License), damit der Render ohne Internet läuft.
const loadFont = (family: string, file: string, weight: string, style = 'normal', format = 'woff2') => {
  const handle = delayRender(`Schrift ${file}`);
  const font = new FontFace(family, `url(${staticFile(`fonts/${file}`)}) format('${format}')`, { weight, style });
  font.load().then(() => {
    (document.fonts as unknown as { add: (f: FontFace) => void }).add(font);
    continueRender(handle);
  }).catch((err) => cancelRender(err));
};

loadFont('Barlow Condensed', 'BarlowCondensed-700.woff2', '700');
loadFont('Barlow Condensed', 'BarlowCondensed-800.woff2', '800');
loadFont('Barlow Condensed', 'BarlowCondensed-800i.woff2', '800', 'italic');
loadFont('Barlow Condensed', 'BarlowCondensed-900i.woff2', '900', 'italic');
loadFont('Barlow', 'Barlow-500.woff2', '500');
// Slogan-Schrift (Nutty Noisses, Gassstype). Lizenzpflichtig, liegt nicht im Repo.
loadFont('Scribble', 'NuttyNoisses.otf', '400', 'normal', 'opentype');

// Farben aus dem Brand Kit (brand/src/tokens.css)
export const C = {
  pink: '#E8417F',
  pinkHell: '#F25C93',
  beere: '#5B0F33',
  rose: '#F9D7E3',
  papier: '#FBF6F7',
  tinte: '#1E0A14',
  linie: '#E6D3DA',
  grau: '#8A5A6E',
};

export const FONT_HEAD = "'Barlow Condensed', sans-serif";
export const FONT_TEXT = "'Barlow', sans-serif";
export const FONT_SCRIBBLE = "'Scribble', 'Barlow Condensed', sans-serif";

export const W = 1080;
export const H = 1920;
export const PAD = 72;
// Instagram legt oben Profilzeile und unten Antwortfeld über die Story.export const SAFE_TOP = 160;
export const SAFE_BOTTOM = 260;

// Trikotnummern (Komikazoom). Lizenzpflichtig, liegt nicht im Repo: public/fonts/KAMIKZOM.ttf
loadFont('Trikot', 'KAMIKZOM.ttf', '400', 'normal', 'truetype');
