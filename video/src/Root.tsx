import React from 'react';
import {Composition, continueRender, delayRender, Still} from 'remotion';
import {Demo, DEMO_FRAMES} from './Demo';
import {FPS, fontReady} from './theme';
import {GalleryCanHe, GalleryDoctors, GalleryMap, GalleryPath, GalleryRelate, GalleryToday} from './Gallery';
import {ThumbDevpost, ThumbYouTube} from './Thumb';

const wait = delayRender('font');
fontReady.then(() => continueRender(wait));

export const RemotionRoot: React.FC = () => (
	<>
		<Composition id="Demo" component={Demo} durationInFrames={DEMO_FRAMES} fps={FPS} width={1920} height={1080} />
		<Still id="GalleryToday" component={GalleryToday} width={1500} height={1000} />
		<Still id="GalleryPath" component={GalleryPath} width={1500} height={1000} />
		<Still id="GalleryDoctors" component={GalleryDoctors} width={1500} height={1000} />
		<Still id="GalleryCanHe" component={GalleryCanHe} width={1500} height={1000} />
		<Still id="GalleryMap" component={GalleryMap} width={1500} height={1000} />
		<Composition id="GalleryRelate" component={GalleryRelate} width={1920} height={1280} fps={30} durationInFrames={200} />
		<Still id="ThumbDevpost" component={ThumbDevpost} width={1500} height={1000} />
		<Still id="ThumbYouTube" component={ThumbYouTube} width={1280} height={720} />
	</>
);
