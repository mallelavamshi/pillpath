// The PillPath demo: real recordings of the Android app on an emulator in airplane mode (video/capture/record.py),
// framed in a phone on the app's own background, with captions and music and no voiceover. Between the app scenes:
// the problem, Relate on the command line, why a graph, the web version, and the links.
import React from 'react';
import {AbsoluteFill, Audio, Img, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {C, font, FPS, LINES, mono} from './theme';

const s = (sec: number) => Math.round(sec * FPS);

// ---------- background: the five doctors' lines, as on the app's loading screen ----------
const PATHS = [
	'M-40 260 C 300 280, 520 520, 960 560 S 1500 840, 1980 900',
	'M-40 980 C 260 940, 520 700, 960 600 S 1500 300, 1980 260',
	'M240 -40 C 360 260, 720 420, 960 560 S 1300 900, 1380 1140',
	'M-40 600 C 300 610, 600 560, 960 570 S 1560 560, 1980 600',
	'M1700 -40 C 1500 220, 1180 380, 960 570 S 560 940, 420 1140',
];
const Lines: React.FC<{opacity?: number}> = ({opacity = 0.1}) => (
	<svg viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0}}>
		{PATHS.map((d, i) => (
			<path key={i} d={d} fill="none" stroke={LINES[i]} strokeWidth={22} strokeLinecap="round" opacity={opacity} />
		))}
	</svg>
);

const Ground: React.FC<{children: React.ReactNode}> = ({children}) => (
	<AbsoluteFill style={{background: C.ground, fontFamily: font, color: C.ink}}>
		<Lines />
		{children}
	</AbsoluteFill>
);

const useIn = (delay = 0) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: frame - delay, fps, config: {damping: 16, stiffness: 140}});
};

const Rise: React.FC<{delay?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({delay = 0, children, style}) => {
	const p = useIn(delay);
	return <div style={{opacity: p, transform: `translateY(${(1 - p) * 26}px)`, ...style}}>{children}</div>;
};

// ---------- the phone ----------
type Clip = {src: string; from: number; to: number; rate?: number};
const PHONE_H = 940;
const PHONE_W = Math.round((PHONE_H * 1080) / 2400);
const Phone: React.FC<{clips: Clip[]; x?: number}> = ({clips, x = 330}) => {
	let at = 0;
	return (
		<div style={{position: 'absolute', left: x, top: (1080 - PHONE_H) / 2 - 14, width: PHONE_W + 28, height: PHONE_H + 28, borderRadius: 64, background: C.ink, padding: 14, boxShadow: '0 40px 80px -30px rgba(27,36,51,.55)'}}>
			<div style={{position: 'relative', width: PHONE_W, height: PHONE_H, borderRadius: 50, overflow: 'hidden', background: C.ground}}>
				{clips.map((c, i) => {
					const rate = c.rate ?? 1;
					const len = Math.round(((c.to - c.from) * FPS) / rate);
					const seq = (
						<Sequence key={i} from={at} durationInFrames={len} layout="none">
							<OffthreadVideo src={staticFile(`clips/${c.src}.webm`)} startFrom={s(c.from)} endAt={s(c.to)} playbackRate={rate} muted style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />
						</Sequence>
					);
					at += len;
					return seq;
				})}
			</div>
		</div>
	);
};
export const clipFrames = (clips: Clip[]) => clips.reduce((n, c) => n + Math.round(((c.to - c.from) * FPS) / (c.rate ?? 1)), 0);

// A caption beside the phone, marked like a stop on one doctor's line.
const Caption: React.FC<{title: string; sub: string; color: string; note?: string}> = ({title, sub, color, note}) => {
	const p = useIn(4);
	return (
		<div style={{position: 'absolute', left: 900, right: 140, top: 300, display: 'flex', gap: 40}}>
			<div style={{position: 'relative', width: 14, flex: 'none'}}>
				<div style={{position: 'absolute', left: 0, top: 12, width: 14, height: 420 * p, borderRadius: 7, background: color}} />
				<div style={{position: 'absolute', left: -11, top: 0, width: 36, height: 36, borderRadius: 18, background: '#fff', border: `9px solid ${color}`, boxSizing: 'border-box', transform: `scale(${p})`}} />
			</div>
			<div>
				<Rise delay={6}>
					<div style={{fontSize: 76, fontWeight: 760, lineHeight: 1.04, letterSpacing: -1.5}}>{title}</div>
				</Rise>
				<Rise delay={14}>
					<div style={{marginTop: 28, fontSize: 40, lineHeight: 1.32, color: C.soft, maxWidth: 820}}>{sub}</div>
				</Rise>
				{note && (
					<Rise delay={30}>
						<div style={{marginTop: 34, display: 'inline-flex', alignItems: 'center', gap: 14, fontSize: 30, fontWeight: 600, color: C.ink, background: '#fff', borderRadius: 40, padding: '14px 26px', boxShadow: '0 1px 2px rgba(27,36,51,.06), 0 12px 30px -18px rgba(27,36,51,.4)'}}>
							<Plane /> {note}
						</div>
					</Rise>
				)}
			</div>
		</div>
	);
};

const Plane: React.FC = () => (
	<svg width="30" height="30" viewBox="0 0 24 24" fill={C.ink}>
		<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />
	</svg>
);

const AppScene: React.FC<{clips: Clip[]; title: string; sub: string; color: string; note?: string}> = (p) => (
	<Ground>
		<Phone clips={p.clips} />
		<Caption title={p.title} sub={p.sub} color={p.color} note={p.note} />
	</Ground>
);

// ---------- title and problem ----------
const Title: React.FC = () => {
	const p = useIn(0);
	return (
		<Ground>
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>
				<Img src={staticFile('icon.png')} style={{width: 190, height: 190, borderRadius: 48, transform: `scale(${0.6 + 0.4 * p})`, opacity: p, boxShadow: '0 30px 60px -24px rgba(27,36,51,.5)'}} />
				<Rise delay={8}>
					<div style={{marginTop: 44, fontSize: 132, fontWeight: 780, letterSpacing: -4, lineHeight: 1}}>PillPath</div>
				</Rise>
				<Rise delay={18}>
					<div style={{marginTop: 22, fontSize: 48, color: C.soft}}>Every medicine, every doctor, one picture.</div>
				</Rise>
				<Rise delay={40}>
					<div style={{marginTop: 54, fontSize: 32, color: C.soft}}>An offline Android app for caregivers, built on Relate</div>
				</Rise>
			</AbsoluteFill>
		</Ground>
	);
};

const DOCTORS = [
	{name: 'Dr. Asha Rao', what: 'Cardiology', color: C.rao},
	{name: 'Dr. Maria Lopez', what: 'Primary care', color: C.lopez},
	{name: 'Dr. Daniel Kim', what: 'Urology', color: C.kim},
	{name: 'Dr. Ken Patel', what: 'Orthopedics', color: C.patel},
	{name: 'The store shelf', what: 'Sleep aids, cold medicine', color: C.self},
];
const Problem: React.FC = () => (
	<Ground>
		<div style={{position: 'absolute', left: 170, top: 280, width: 900}}>
			<Rise>
				<div style={{fontSize: 92, fontWeight: 780, letterSpacing: -2.5, lineHeight: 1.02}}>Walter is 78.</div>
			</Rise>
			<Rise delay={14}>
				<div style={{marginTop: 30, fontSize: 46, lineHeight: 1.3, color: C.soft}}>He takes ten medicines from four doctors and the store shelf.</div>
			</Rise>
			<Rise delay={60}>
				<div style={{marginTop: 46, fontSize: 50, fontWeight: 700, lineHeight: 1.2, whiteSpace: 'nowrap'}}>None of them sees the whole list.</div>
			</Rise>
		</div>
		<div style={{position: 'absolute', left: 1130, top: 230}}>
			{DOCTORS.map((d, i) => (
				<Rise key={d.name} delay={20 + i * 7}>
					<div style={{display: 'flex', alignItems: 'center', gap: 26, height: 124}}>
						<div style={{width: 18, height: 96, borderRadius: 9, background: d.color}} />
						<div>
							<div style={{fontSize: 44, fontWeight: 700}}>{d.name}</div>
							<div style={{fontSize: 30, color: C.soft}}>{d.what}</div>
						</div>
					</div>
				</Rise>
			))}
		</div>
	</Ground>
);

// ---------- Relate on the command line (real output of queries/talk-to-whom.cypher on data/pillpath.rl) ----------
const CMD = 'relate query -d data/pillpath.rl --read-only --param patient=walter < queries/talk-to-whom.cypher';
const OUT = [
	'rows[7]{a_id,doctor_a,specialty_a,b_id,doctor_b,specialty_b,issues}:',
	'  rao,Dr. Asha Rao,Cardiology,self,Store-bought,Self,["Norvasc + Advil PM","Eliquis + Advil PM",…]',
	'  lopez,Dr. Maria Lopez,Primary care,self,Store-bought,Self,["Zoloft + NyQuil Cold & Flu",…]',
	'  kim,Dr. Daniel Kim,Urology,self,Store-bought,Self,["Ditropan XL + NyQuil Cold & Flu",…]',
	'  patel,Dr. Ken Patel,Orthopedics,self,Store-bought,Self,["Ultram + NyQuil Cold & Flu",…]',
	'  lopez,Dr. Maria Lopez,Primary care,rao,Dr. Asha Rao,Cardiology,["Zoloft + Eliquis","Zocor + Norvasc"]',
	'  lopez,Dr. Maria Lopez,Primary care,patel,Dr. Ken Patel,Orthopedics,["Zoloft + Ultram"]',
	'  kim,Dr. Daniel Kim,Urology,patel,Dr. Ken Patel,Orthopedics,["Ditropan XL + Ultram"]',
];
export const Terminal: React.FC = () => {
	const frame = useCurrentFrame();
	const typed = Math.floor(interpolate(frame, [10, 60], [0, CMD.length], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
	return (
		<div style={{position: 'absolute', left: 110, top: 120, width: 1700, borderRadius: 26, background: C.ink, boxShadow: '0 40px 80px -30px rgba(27,36,51,.6)', overflow: 'hidden'}}>
			<div style={{display: 'flex', gap: 12, padding: '22px 28px'}}>
				{[C.rao, C.patel, C.kim].map((c) => (
					<div key={c} style={{width: 16, height: 16, borderRadius: 8, background: c}} />
				))}
			</div>
			<div style={{padding: '4px 40px 36px', fontFamily: mono, fontSize: 23, lineHeight: 1.62, color: '#DCE3EC', whiteSpace: 'pre'}}>
				<div>
					<span style={{color: C.kim}}>$ </span>
					{CMD.slice(0, typed)}
				</div>
				{OUT.map((l, i) => (
					<div key={i} style={{opacity: interpolate(frame, [70 + i * 5, 76 + i * 5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}), color: i === 0 ? C.faint : '#DCE3EC'}}>
						{l}
					</div>
				))}
			</div>
		</div>
	);
};
export const RelateFacts: React.FC = () => (
		<div style={{position: 'absolute', left: 110, top: 690, width: 1700, display: 'flex', gap: 80}}>
			<Rise delay={90} style={{flex: 1.25}}>
				<div style={{fontSize: 58, fontWeight: 760, letterSpacing: -1.2, lineHeight: 1.08}}>Relate, Neo4j's embedded graph database, runs inside the app.</div>
				<div style={{marginTop: 20, fontSize: 34, lineHeight: 1.35, color: C.soft}}>The same Cypher runs on the store committed to the repo: data/pillpath.rl.</div>
			</Rise>
			<Rise delay={130} style={{flex: 1}}>
				{['1,975 ingredients and 234,996 interactions', 'No server, no AI model, no API keys', 'Nothing about Walter leaves the phone'].map((t, i) => (
					<div key={t} style={{display: 'flex', alignItems: 'center', gap: 20, fontSize: 34, fontWeight: 600, height: 64}}>
						<div style={{width: 22, height: 22, borderRadius: 11, border: `6px solid ${LINES[i]}`, boxSizing: 'border-box'}} />
						{t}
					</div>
				))}
			</Rise>
		</div>
);
const Relate: React.FC = () => (
	<Ground>
		<Terminal />
		<RelateFacts />
	</Ground>
);

// ---------- why a graph (bench/sqlite_vs_relate.py, docs/why-a-graph.md) ----------
const Stat: React.FC<{big: string; small: string; color: string; delay: number}> = ({big, small, color, delay}) => (
	<Rise delay={delay} style={{flex: 1, background: '#fff', borderRadius: 32, padding: '52px 56px', boxShadow: '0 1px 2px rgba(27,36,51,.05), 0 24px 50px -30px rgba(27,36,51,.45)', borderTop: `14px solid ${color}`}}>
		<div style={{fontSize: 120, fontWeight: 780, letterSpacing: -4, lineHeight: 1}}>{big}</div>
		<div style={{marginTop: 18, fontSize: 38, color: C.soft, lineHeight: 1.3}}>{small}</div>
	</Rise>
);
const WhyGraph: React.FC = () => (
	<Ground>
		<div style={{position: 'absolute', left: 170, right: 170, top: 150}}>
			<Rise>
				<div style={{fontSize: 80, fontWeight: 780, letterSpacing: -2}}>Why a graph and not SQLite?</div>
			</Rise>
			<Rise delay={10}>
				<div style={{marginTop: 18, fontSize: 40, color: C.soft}}>Same question, "which doctors need to talk", asked of the same data.</div>
			</Rise>
			<div style={{display: 'flex', gap: 60, marginTop: 70}}>
				<Stat big="12 lines" small="of Cypher on Relate" color={C.kim} delay={24} />
				<Stat big="44 lines" small="of SQL on SQLite, with 19 joins" color={C.rao} delay={34} />
			</div>
			<Rise delay={60}>
				<div style={{marginTop: 64, fontSize: 40, lineHeight: 1.35}}>Both return the same 7 doctor pairs. Only Relate hands back each risk as a path the app can draw.</div>
			</Rise>
		</div>
	</Ground>
);

// ---------- the web version (stills of the live site) ----------
const Web: React.FC<{len: number}> = ({len}) => {
	const frame = useCurrentFrame();
	const z = interpolate(frame, [0, len], [1.0, 1.09], {easing: Easing.inOut(Easing.quad)});
	const a = interpolate(frame, [0, 10, len * 0.45, len * 0.55], [0, 1, 1, 0], {extrapolateRight: 'clamp'});
	return (
		<AbsoluteFill style={{background: C.ground, fontFamily: font}}>
			<AbsoluteFill style={{transform: `scale(${z})`, transformOrigin: '60% 55%'}}>
				<Img src={staticFile('stills/web-relate.png')} style={{width: 1920, height: 1080}} />
				<Img src={staticFile('stills/web-home.png')} style={{position: 'absolute', inset: 0, width: 1920, height: 1080, opacity: a}} />
			</AbsoluteFill>
			<div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 210, background: 'linear-gradient(transparent, rgba(241,244,247,.96) 40%)'}} />
			<Rise delay={8} style={{position: 'absolute', left: 120, right: 120, bottom: 54, textAlign: 'center'}}>
				<div style={{fontSize: 50, fontWeight: 760, letterSpacing: -1, color: C.ink}}>Also on the web: the same app, with Relate running in the browser tab</div>
				<div style={{marginTop: 10, fontSize: 32, color: C.soft}}>The Cypher behind each screen is beside the phone. Works offline after one visit.</div>
			</Rise>
		</AbsoluteFill>
	);
};

// ---------- end card ----------
const End: React.FC = () => (
	<Ground>
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>
			<Rise>
				<Img src={staticFile('icon.png')} style={{width: 130, height: 130, borderRadius: 34}} />
			</Rise>
			<Rise delay={6}>
				<div style={{marginTop: 26, fontSize: 96, fontWeight: 780, letterSpacing: -3}}>PillPath</div>
			</Rise>
			<Rise delay={16}>
				<div style={{marginTop: 34, fontSize: 40, lineHeight: 1.55}}>
					<div>github.com/mallelavamshi/pillpath</div>
					<div style={{color: C.soft}}>Android APK in Releases. Web app: pillpath.m-vamshikrishna22.workers.dev</div>
				</div>
			</Rise>
			<Rise delay={30}>
				<div style={{marginTop: 60, fontSize: 26, color: C.faint, lineHeight: 1.5}}>
					<div>Built on Relate by Neo4j. Not medical advice.</div>
					<div>Data: DDInter 2.0 (CC BY-NC-SA 4.0), U.S. FDA, RxNorm. Music: "Discover", Mixkit.</div>
				</div>
			</Rise>
		</AbsoluteFill>
	</Ground>
);

// ---------- the cut ----------
type Scene = {len: number; el: React.ReactNode};
const app = (clips: Clip[], title: string, sub: string, color: string, note?: string): Scene => ({
	len: clipFrames(clips),
	el: <AppScene clips={clips} title={title} sub={sub} color={color} note={note} />,
});

const SCENES: Scene[] = [
	{len: s(5), el: <Title />},
	{len: s(6.5), el: <Problem />},
	app([{src: 'boot', from: 5.0, to: 6.4}, {src: 'boot', from: 24.2, to: 28.4}], 'Airplane mode on', 'The medicine library is inside the app. It opens with no network at all.', C.self, 'Offline the whole time'),
	app([{src: 'today', from: 5.0, to: 17.5}], 'What to raise with his doctors', 'Ten things found across four doctors and the store shelf, and which doctors need to talk.', C.rao),
	app([{src: 'finding', from: 6.6, to: 20.6}], 'Every warning is a path', 'Grapefruit juice slows CYP3A, the liver enzyme that clears five of his prescriptions, from four doctors.', C.patel),
	app([{src: 'doctors', from: 6.0, to: 22.0, rate: 1.3}], 'A visit sheet for each doctor', 'His whole list, and only the questions that involve that doctor.', C.lopez),
	app([{src: 'canhave', from: 7.0, to: 21.5}], 'Can he have this?', "St. John's wort: five serious problems with what he already takes.", C.kim, 'Answered on the phone, in airplane mode'),
	app([{src: 'map', from: 6.5, to: 16.5}], 'His medicine map', 'Each doctor is a coloured line. Every chord across the middle is a known interaction.', C.rao),
	{len: s(13), el: <Relate />},
	{len: s(8), el: <WhyGraph />},
	{len: s(9), el: <Web len={s(9)} />},
	{len: s(7), el: <End />},
];

const FADE = 8;
export const DEMO_FRAMES = SCENES.reduce((n, sc) => n + sc.len, 0);

const Fade: React.FC<{len: number; children: React.ReactNode}> = ({len, children}) => {
	const frame = useCurrentFrame();
	const o = interpolate(frame, [0, FADE, len - FADE, len], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};

export const Demo: React.FC = () => {
	const frame = useCurrentFrame();
	const vol = interpolate(frame, [0, 15, DEMO_FRAMES - 60, DEMO_FRAMES - 2], [0, 0.8, 0.8, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	let at = 0;
	return (
		<AbsoluteFill style={{background: C.ground}}>
			<Audio src={staticFile('music/discover.mp3')} volume={vol} />
			{SCENES.map((sc, i) => {
				const from = at;
				at += sc.len;
				return (
					<Sequence key={i} from={from} durationInFrames={sc.len}>
						<Fade len={sc.len}>{sc.el}</Fade>
					</Sequence>
				);
			})}
		</AbsoluteFill>
	);
};
