// Devpost gallery images (1500x1000, 3:2): one per screen, each beside the Cypher that draws it.
// The query text is quoted from queries/*.cypher, only broken across lines to fit.
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, font, LINES, mono} from './theme';
import {PATHS, Phone} from './Thumb';
import {RelateFacts, Terminal} from './Demo';

type Shot = {src: string; h: number; x: number; y: number; rot?: number; z?: number};

const Slide: React.FC<{title: string; body: string; file: string; code: string; phones: Shot[]}> = ({title, body, file, code, phones}) => (
	<AbsoluteFill style={{background: C.ground, fontFamily: font, color: C.ink, overflow: 'hidden'}}>
		<svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
			{PATHS.map((d, i) => (
				<path key={i} d={d} fill="none" stroke={LINES[i]} strokeWidth={30} strokeLinecap="round" opacity={0.13} />
			))}
		</svg>
		{phones.map((p) => (
			<Phone key={p.src} src={p.src} h={p.h} x={p.x} y={p.y} rot={p.rot ?? 0} z={p.z ?? 1} />
		))}
		<div style={{position: 'absolute', left: 84, top: 84, width: 720}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 14}}>
				<Img src={staticFile('icon.png')} style={{width: 52, height: 52, borderRadius: 14}} />
				<div style={{fontSize: 34, fontWeight: 780, letterSpacing: -0.8}}>PillPath</div>
			</div>
			<div style={{marginTop: 46, fontSize: 70, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2.2, whiteSpace: 'pre-line'}}>{title}</div>
			<div style={{marginTop: 26, fontSize: 29, lineHeight: 1.38, color: C.soft, width: 650}}>{body}</div>
			<div style={{marginTop: 40, background: C.ink, borderRadius: 22, padding: '22px 26px 24px', width: 'fit-content', maxWidth: 720, boxShadow: '0 24px 50px -24px rgba(27,36,51,.6)'}}>
				<div style={{fontSize: 18, color: 'rgba(255,255,255,.55)', fontWeight: 600}}>The Relate query behind it, {file}</div>
				<pre style={{margin: '12px 0 0', fontFamily: mono, fontSize: 17.5, lineHeight: 1.55, color: '#E8EEF5', whiteSpace: 'pre'}}>{code}</pre>
			</div>
		</div>
	</AbsoluteFill>
);

const R = 980; // right-hand phone x
export const GalleryToday: React.FC = () => (
	<Slide
		title="Ten things to raise with his doctors"
		body="Ten medicines from four doctors and the store shelf. No one of them sees the whole list. PillPath does, and lists every risky combination."
		file="01-direct.cypher"
		code={`MATCH (pt:Patient {id: $patient})-[:TAKES]->(p1:Product)
  -[:CONTAINS]->(a:Ingredient)-[r:INTERACTS_WITH]-(b:Ingredient)
  <-[:CONTAINS]-(p2:Product)<-[:TAKES]-(pt)`}
		phones={[{src: 'today', h: 880, x: R, y: 60}]}
	/>
);

export const GalleryPath: React.FC = () => (
	<Slide
		title="Every warning is a path"
		body="Grapefruit juice slows CYP3A, the liver enzyme that clears five of his medicines. The screen draws the path Relate returned, from the store shelf to each doctor."
		file="02-enzyme.cypher"
		code={`MATCH path = (d1:Prescriber)
  -[:PRESCRIBED {for_patient: $patient}]->(p1)
  -[:CONTAINS]->(a)-[m]->(e)<-[s]-(b)<-[:CONTAINS]-(p2)
  <-[:PRESCRIBED {for_patient: $patient}]-(d2:Prescriber)`}
		phones={[{src: 'finding', h: 880, x: R, y: 60}]}
	/>
);

export const GalleryDoctors: React.FC = () => (
	<Slide
		title={"Which doctors\nneed to talk"}
		body="Each doctor gets a one-page visit sheet: his whole list, and only the problems that involve what they prescribed."
		file="talk-to-whom.cypher"
		code={`MATCH (d1:Prescriber)
  -[:PRESCRIBED {for_patient: $patient}]->(p1:Product)
  -[:CONTAINS]->(:Ingredient)-[r:INTERACTS_WITH]-(:Ingredient)
  <-[:CONTAINS]-(p2:Product)
  <-[:PRESCRIBED {for_patient: $patient}]-(d2:Prescriber)
WHERE d1.id < d2.id AND r.level IN ['Major', 'Moderate']`}
		phones={[
			{src: 'doctors', h: 800, x: 830, y: 130, rot: -6, z: 1},
			{src: 'visit', h: 860, x: 1040, y: 70, rot: 0, z: 2},
		]}
	/>
);

export const GalleryCanHe: React.FC = () => (
	<Slide
		title="Can he take this?"
		body="Check a medicine, food, drink or supplement against everything he takes, before he takes it. Answered on the phone, in airplane mode."
		file="can-have.cypher"
		code={`MATCH path = (x)-[r:INTERACTS_WITH]-(b:Ingredient)
  <-[:CONTAINS]-(p2:Product)
  <-[:PRESCRIBED {for_patient: $patient}]-(d:Prescriber)
WHERE (:Patient {id: $patient})-[:TAKES]->(p2)`}
		phones={[{src: 'canhave', h: 880, x: R, y: 60}]}
	/>
);

export const GalleryMap: React.FC = () => (
	<Slide
		title="His medicine map"
		body="Each doctor is a coloured line and the stops are the ingredients they prescribed. Every chord across the middle is a known interaction."
		file="explore-interactions.cypher"
		code={`MATCH (pt:Patient {id: $patient})-[:TAKES]->(:Product)
  -[:CONTAINS]->(a:Ingredient)-[r:INTERACTS_WITH]-(b:Ingredient)
  <-[:CONTAINS]-(:Product)<-[:TAKES]-(pt)
WHERE a.name < b.name
RETURN DISTINCT a.name AS a, b.name AS b, r.level AS level`}
		phones={[{src: 'map', h: 880, x: R, y: 60}]}
	/>
);

/** The video's Relate terminal scene (the real CLI output on data/pillpath.rl), laid out at 3:2. Render its last frame. */
export const GalleryRelate: React.FC = () => (
	<AbsoluteFill style={{background: C.ground, fontFamily: font, color: C.ink, overflow: 'hidden'}}>
		<svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
			{PATHS.map((d, i) => (
				<path key={i} d={d} fill="none" stroke={LINES[i]} strokeWidth={22} strokeLinecap="round" opacity={0.1} />
			))}
		</svg>
		<AbsoluteFill style={{transform: 'translateY(135px)'}}>
			<Terminal />
			<RelateFacts />
		</AbsoluteFill>
	</AbsoluteFill>
);
