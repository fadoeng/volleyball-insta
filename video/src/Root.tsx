import React from 'react';
import { Composition, Still } from 'remotion';
import { LOOP_FRAMES, SpieltagLoop } from './Loop';
import { Lineup } from './Lineup';
import { Ergebnis } from './Ergebnis';
import { LogoStill } from './LogoStill';
import { Meme, MEME_FRAMES } from './meme/Meme';

export const RemotionRoot: React.FC = () => (
  <>
    {/* Spieltag-Post als Loop für den Feed, 4:5 */}
    <Composition id="SpieltagLoop" component={SpieltagLoop} durationInFrames={LOOP_FRAMES} fps={30} width={1080} height={1350} />
    <Composition id="SpieltagLoopStehend" component={() => <SpieltagLoop stehend />} durationInFrames={LOOP_FRAMES} fps={30} width={1080} height={1350} />
    {/* dieselbe Szene als Story, 9:16 */}
    <Composition id="SpieltagStory" component={() => <SpieltagLoop stehend format="story" />} durationInFrames={LOOP_FRAMES} fps={30} width={1080} height={1920} />
    {/* "In dieser Stadt geht samstags jeder feiern … außer uns", Reel 9:16 */}
    <Composition id="Meme" component={Meme} durationInFrames={MEME_FRAMES} fps={30} width={1080} height={1920} />
    {/* mit Ton aus public/audio/meme.wav, gebaut von scripts/meme-audio.sh (nicht im Repo) */}
    <Composition id="MemeTon" component={() => <Meme ton />} durationInFrames={MEME_FRAMES} fps={30} width={1080} height={1920} />
    <Still id="Lineup" component={Lineup} width={1080} height={1350} />
    <Still id="Ergebnis" component={Ergebnis} width={1080} height={1350} />
    {/* Vereinslogo, transparent, 2048 px: hell, pink, dunkel */}
    {(['hell', 'pink', 'dunkel'] as const).map((v) => (
      <Still key={v} id={`Logo-${v}`} component={() => <LogoStill variante={v} />} width={2048} height={2048} />
    ))}
  </>
);
