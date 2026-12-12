import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Logo } from './Brand';
import { C } from './theme';

// Vereinslogo als Einzelbild mit transparentem Hintergrund, in den Farbvarianten des Brand Kits
export const LOGO_VARIANTEN = {
  hell: [C.papier, C.pink],
  pink: [C.pink, C.papier],
  dunkel: [C.tinte, C.pink],
} as const;

export const LogoStill: React.FC<{ variante: keyof typeof LOGO_VARIANTEN }> = ({ variante }) => {
  const [bg, ink] = LOGO_VARIANTEN[variante];
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Logo bg={bg} ink={ink} size={2048} id={`logo-${variante}`} />
    </AbsoluteFill>
  );
};
