import React from 'react';
import {Composition, continueRender, delayRender} from 'remotion';
import {Demo, DEMO_FRAMES} from './Demo';
import {FPS, fontReady} from './theme';

const wait = delayRender('font');
fontReady.then(() => continueRender(wait));

export const RemotionRoot: React.FC = () => (
	<Composition id="Demo" component={Demo} durationInFrames={DEMO_FRAMES} fps={FPS} width={1920} height={1080} />
);
