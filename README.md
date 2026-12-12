# TV Bad Rappenau Volleyball · Instagram

Motion-Posts für die Mixed-Mannschaft (Landesliga Mixed Nord 26/27), gebaut mit Remotion.

```sh
cd video
npm install
npm run studio   # Vorschau
npm run render   # schreibt out/spieltag-loop.mp4
```

- `video/src/data.ts`: Spieltag, Gegner, Halle. Für jeden Spieltag nur hier ändern.
- `video/src/Loop.tsx`: Spieltag-Loop, 20 Schläge bei 100 BPM (12 s). Kompositionen `SpieltagLoopStehend` (Post 4:5) und `SpieltagStory` (9:16).
- `video/scripts/ball-spin.py`: Bildfolge für den Ball, der sich auf dem Finger dreht.
- `video/src/Lineup.tsx`: Line-up 4:5 als Standbild (`npx remotion still src/index.ts Lineup out/lineup.png`), Kader und Fehlende in `data.ts`.
- `video/src/Ergebnis.tsx`: Ergebnis-Post 4:5 mit Satz-Kacheln (`npx remotion still src/index.ts Ergebnis out/ergebnis.png`), Sätze in `data.ts` unter `ERGEBNIS`.
- `video/src/LogoStill.tsx`: Vereinslogo als transparentes PNG, 2048 px (`npx remotion still src/index.ts Logo-hell out/logo.png --image-format=png`, Varianten hell, pink, dunkel).
- `video/src/meme/`: Reel „In dieser Stadt geht samstags jeder feiern … außer uns. Huss huss huss!“ (Komposition `MemeTon`, 9:16). Ton bauen mit `scripts/meme-audio.sh <elevenlabs.mp3>`, braucht `public/audio/huss.wav`. Render mit `--gl=swangle`.

Nicht im Repo (öffentlich): die lizenzierten Schriften Komikazoom und Nutty Noisses (`video/public/fonts/`)
und alle Spielerfotos (`video/public/fotos/`, `video/public/ring/`). Barlow liegt als SIL-OFL-Schrift im Repo.
