import React from 'react';
import { Composition } from 'remotion';
import { LOOP_FRAMES, SpieltagLoop } from './Loop';

export const RemotionRoot: React.FC = () => (
  <>
    {/* Spieltag-Post als Loop für den Feed, 4:5 */}
    <Composition id="SpieltagLoop" component={SpieltagLoop} durationInFrames={LOOP_FRAMES} fps={30} width={1080} height={1350} />
    <Composition id="SpieltagLoopStehend" component={() => <SpieltagLoop stehend />} durationInFrames={LOOP_FRAMES} fps={30} width={1080} height={1350} />
    {/* dieselbe Szene als Story, 9:16 */}
    <Composition id="SpieltagStory" component={() => <SpieltagLoop stehend format="story" />} durationInFrames={LOOP_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
