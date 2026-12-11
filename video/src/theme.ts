// Colours and type from the PillPath app (app/tailwind.config.ts), so the video looks like the app.
import {staticFile} from 'remotion';

export const FPS = 30;

export const C = {
	ink: '#1B2433',
	soft: '#4A5568',
	faint: '#8A94A6',
	ground: '#F1F4F7',
	rule: '#D5DCE3',
	red: '#D7262E',
	rao: '#E0457B',
	lopez: '#2F7BD8',
	kim: '#1FA37A',
	patel: '#F2A900',
	self: '#6B5BD2',
};

export const LINES = [C.rao, C.lopez, C.kim, C.patel, C.self];

export const font = '"Atkinson Hyperlegible Next", system-ui, sans-serif';
export const mono = '"Cascadia Mono", Consolas, monospace';

const face = new FontFace('Atkinson Hyperlegible Next', `url(${staticFile('fonts/atkinson.woff2')}) format('woff2')`, {weight: '200 800'});
export const fontReady = face.load().then((f) => (document.fonts as unknown as {add: (x: FontFace) => void}).add(f));
