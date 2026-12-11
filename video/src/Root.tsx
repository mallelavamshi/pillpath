import React from 'react';
import {Composition, continueRender, delayRender, Still} from 'remotion';
import {Demo, DEMO_FRAMES} from './Demo';
import {FPS, fontReady} from './theme';
import {ThumbDevpost, ThumbYouTube} from './Thumb';

const wait = delayRender('font');
fontReady.then(() => continueRender(wait));

export const RemotionRoot: React.FC = () => (
	<>
		<Composition id="Demo" component={Demo} durationInFrames={DEMO_FRAMES} fps={FPS} width={1920} height={1080} />
		<Still id="ThumbDevpost" component={ThumbDevpost} width={1500} height={1000} />
		<Still id="ThumbYouTube" component={ThumbYouTube} width={1280} height={720} />
	</>
);
