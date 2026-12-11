// Thumbnails: 3:2 for Devpost (1500x1000) and 16:9 for YouTube (1280x720). Three real app screens from the demo
// recordings, fanned beside the tagline, on the app's own background of doctors' lines.
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, font, LINES} from './theme';

export const PATHS = [
	'M-40 260 C 300 280, 520 520, 960 560 S 1500 840, 1980 900',
	'M-40 980 C 260 940, 520 700, 960 600 S 1500 300, 1980 260',
	'M240 -40 C 360 260, 720 420, 960 560 S 1300 900, 1380 1140',
	'M-40 600 C 300 610, 600 560, 960 570 S 1560 560, 1980 600',
	'M1700 -40 C 1500 220, 1180 380, 960 570 S 560 940, 420 1140',
];

export const Phone: React.FC<{src: string; h: number; x: number; y: number; rot: number; z: number}> = ({src, h, x, y, rot, z}) => {
	const w = Math.round((h * 1080) / 2400);
	const pad = Math.round(h * 0.016);
	return (
		<div style={{position: 'absolute', left: x, top: y, zIndex: z, transform: `rotate(${rot}deg)`, background: C.ink, padding: pad, borderRadius: h * 0.07, boxShadow: '0 40px 70px -24px rgba(27,36,51,.55)'}}>
			<Img src={staticFile(`thumb/${src}.png`)} style={{display: 'block', width: w, height: h, borderRadius: h * 0.055}} />
		</div>
	);
};

const Chip: React.FC<{color: string; children: React.ReactNode; size: number}> = ({color, children, size}) => (
	<div style={{display: 'inline-flex', alignItems: 'center', gap: size * 0.45, fontSize: size, fontWeight: 700, background: '#fff', borderRadius: size * 2, padding: `${size * 0.42}px ${size * 0.8}px`, boxShadow: '0 1px 2px rgba(27,36,51,.06), 0 10px 24px -14px rgba(27,36,51,.4)'}}>
		<span style={{width: size * 0.62, height: size * 0.62, borderRadius: size, border: `${size * 0.17}px solid ${color}`, boxSizing: 'border-box'}} />
		{children}
	</div>
);

type Layout = {
	k: number; // text scale
	text: {left: number; top: number; width: number};
	phones: {h: number; finding: [number, number]; map: [number, number]; canhave: [number, number]};
};

const Thumb: React.FC<{l: Layout}> = ({l}) => {
	const k = l.k;
	return (
		<AbsoluteFill style={{background: C.ground, fontFamily: font, color: C.ink, overflow: 'hidden'}}>
			<svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
				{PATHS.map((d, i) => (
					<path key={i} d={d} fill="none" stroke={LINES[i]} strokeWidth={30} strokeLinecap="round" opacity={0.16} />
				))}
			</svg>
			<Phone src="finding" h={l.phones.h} x={l.phones.finding[0]} y={l.phones.finding[1]} rot={-7} z={1} />
			<Phone src="canhave" h={l.phones.h} x={l.phones.canhave[0]} y={l.phones.canhave[1]} rot={7} z={1} />
			<Phone src="map" h={l.phones.h * 1.04} x={l.phones.map[0]} y={l.phones.map[1]} rot={0} z={2} />
			<div style={{position: 'absolute', ...l.text}}>
				<div style={{display: 'flex', alignItems: 'center', gap: 22 * k}}>
					<Img src={staticFile('icon.png')} style={{width: 96 * k, height: 96 * k, borderRadius: 26 * k}} />
					<div style={{fontSize: 64 * k, fontWeight: 780, letterSpacing: -1.5 * k}}>PillPath</div>
				</div>
				<div style={{marginTop: 40 * k, fontSize: 92 * k, fontWeight: 800, lineHeight: 1.0, letterSpacing: -3 * k}}>
					Every medicine,
					<br />
					every doctor,
					<br />
					one picture.
				</div>
				<div style={{marginTop: 30 * k, fontSize: 33 * k, lineHeight: 1.3, color: C.soft, whiteSpace: 'nowrap'}}>
					Risky combinations in a senior's medicines,
					<br />
					found as paths in a Relate graph.
				</div>
				<div style={{marginTop: 38 * k, display: 'flex', flexWrap: 'wrap', gap: 16 * k}}>
					<Chip color={C.self} size={28 * k}>Works in airplane mode</Chip>
					<Chip color={C.kim} size={28 * k}>Relate inside the app</Chip>
					<Chip color={C.rao} size={28 * k}>No AI, no server</Chip>
				</div>
			</div>
		</AbsoluteFill>
	);
};

export const ThumbDevpost: React.FC = () => (
	<Thumb l={{k: 1, text: {left: 84, top: 110, width: 680}, phones: {h: 730, finding: [830, 200], map: [1000, 140], canhave: [1170, 220]}}} />
);

export const ThumbYouTube: React.FC = () => (
	<Thumb l={{k: 0.74, text: {left: 60, top: 64, width: 560}, phones: {h: 560, finding: [690, 120], map: [830, 80], canhave: [965, 140]}}} />
);
