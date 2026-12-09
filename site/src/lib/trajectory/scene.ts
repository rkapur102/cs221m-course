/**
 * The 3D scene behind every trajectory plot: camera, cloud, sizes of lines, dots and labels, and the
 * floor grid. The plots draw with these, and layouts measure with them (turnExtent), so what a page
 * plans for is exactly what gets drawn.
 */
import { cloud, getStory, type Vec3 } from './data';
import { simplifyPath } from './simplify';
import { homeStoryIds } from '../course';

/** Base view, matching the demo camera at (1.45, 1.45, 1.05). */
export const BASE_YAW = -0.75 * Math.PI;
export const PITCH = Math.atan2(1.05, Math.hypot(1.45, 1.45));
export const PERSP = 0.12;
export const MAX_PITCH_OFFSET = 0.6;

/** Labels drawn on the plots ("Start", "End", markers) use the site's body font. */
/** Plot labels: interface text (Geologica at 370, app.css --ui-weight). */
export const labelFont = (px: number) => `370 ${px}px Geologica, system-ui, sans-serif`;

// Stretch each axis to the cloud's full range, like Plotly's default cube aspect.
const axisScale = [0, 1, 2].map((k) => 1 / Math.max(1e-6, ...cloud.points.map((p) => Math.abs(p[k])))) as Vec3;
export const stretch = (p: Vec3): Vec3 => [p[0] * axisScale[0], p[1] * axisScale[1], p[2] * axisScale[2]];
export const cloudPoints = cloud.points.map(stretch);
export const cloudRadius = Math.max(...cloudPoints.map((p) => Math.hypot(p[0], p[1], p[2])));
export const floorZ = Math.min(...cloudPoints.map((p) => p[2]));

/** A story's path in scene space (optionally thinned to every Nth point, keeping Start and End). */
export const storyPoints = (id: string, simplify = 0): Vec3[] =>
	simplifyPath(getStory(id).points, simplify).map(stretch);

/** Center and radius of what is drawn, so the view stays framed while it turns. */
export function frameFor(showCloud: boolean, stories: Vec3[][]): { center: Vec3; radius: number } {
	if (showCloud) return { center: [0, 0, 0], radius: cloudRadius };
	const pts = stories.flat();
	const lo = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k])));
	const hi = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])));
	const center = [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2) as Vec3;
	const radius = Math.max(1e-3, ...pts.map((p) => Math.hypot(p[0] - center[0], p[1] - center[1], p[2] - center[2])));
	return { center, radius };
}

/** Projection scale for a zoom (1 leaves a margin for rotation). */
export const scaleFor = (showCloud: boolean, zoom: number, radius: number) => ((showCloud ? 0.86 : 0.9) * zoom) / radius;

/** Path line width for a canvas whose shorter side is m. */
export const lineWidth = (m: number, lineScale = 1) => Math.min(3.4, Math.max(1.3, m * 0.0085)) * lineScale;
/** Radius of the Start and End dots. */
export const endRadius = (line: number) => Math.max(2.5, line * 1.35);
/** Radius of the week markers on a week page's path (the current week's, Start's, and each stop's). */
export const markerRadius = (line: number) => Math.max(3.5, line * 1.5);
/** How far a marker's soft halo reaches, in marker radii: 3 at rest, 4.4 at the top of the stops' breath. */
export const HALO_REST = 3;
export const HALO_BREATH = 1.4;
/** Size of every label on a plot (Start, End, and the week marker): one fixed size on every plot. */
export const LABEL_PX = 13;
export const labelSize = (_m: number) => LABEL_PX;

/**
 * The floor grid: short pieces whose alpha (0.1 x fall) falls off with distance from the center, so it
 * fades out and its corners never read as a hard box.
 */
export const gridPieces: { fall: number; ends: [Vec3, Vec3][] }[] = (() => {
	const pieces: { fall: number; ends: [Vec3, Vec3][] }[] = [];
	const N = 16;
	for (let k = -1; k <= 1.0001; k += 0.4) {
		for (let i = 0; i < N; i++) {
			const u0 = -1 + (2 * i) / N;
			const u1 = -1 + (2 * (i + 1)) / N;
			const um = (u0 + u1) / 2;
			const fall = Math.max(0, 1 - (k * k + um * um) / 1.6);
			if (fall <= 0) continue;
			pieces.push({
				fall,
				ends: [
					[
						[k, u0, floorZ],
						[k, u1, floorZ]
					],
					[
						[u0, k, floorZ],
						[u1, k, floorZ]
					]
				]
			});
		}
	}
	return pieces;
})();

/**
 * Grid pieces at least this strong count as visible. A line of alpha 0.1 x fall shows on white from
 * about alpha 0.025, and the lines double up at every crossing, so crossings stay visible down to half.
 */
const VISIBLE_FALL = 0.125;

/** Angles around a circle, from the side toward the near side (sin < 0), for sideways reach. */
const CIRCLE = Array.from({ length: 25 }, (_, i) => {
	const a = (-Math.PI / 2) * (i / 24);
	return [Math.cos(a), Math.sin(a)] as const;
});

/** A visible extent in canvas CSS px. */
export interface Extent {
	top: number;
	bottom: number;
	left: number;
	right: number;
}

/**
 * How far the Start/End label glyphs reach from their dot at a given size: measured once at 100px in the
 * label font (once it is loaded) and scaled, since text metrics scale with the size.
 */
let glyphsAt100: { up: number; run: number } | null = null;
function labelGlyphs(font: number): { up: number; run: number } {
	let g = glyphsAt100;
	if (!g) {
		const ctx = document.createElement('canvas').getContext('2d')!;
		ctx.font = labelFont(100);
		ctx.textBaseline = 'middle';
		let up = 0;
		let run = 0;
		for (const text of ['Start', 'End']) {
			const t = ctx.measureText(text);
			up = Math.max(up, t.actualBoundingBoxAscent, t.actualBoundingBoxDescent);
			run = Math.max(run, t.actualBoundingBoxRight);
		}
		g = { up, run };
		// Keep it only once the real font is in (before that it is a stand-in's measurement).
		if (document.fonts?.check(labelFont(12))) glyphsAt100 = g;
	}
	return { up: (g.up * font) / 100, run: (g.run * font) / 100 };
}

/**
 * Where a point can reach on screen over a whole turn, in units that scale with zoom and canvas size:
 * screen y = h/2 - up x unit, screen x = w/2 +- side x unit, with unit = (shorter side / 2) x scale.
 * Turning about the vertical axis moves a point around a circle of radius r (its distance from the
 * axis) at a fixed height. On screen it is highest on the far side and lowest on the near side (screen
 * height rises steadily with depth for these small scenes); sideways its widest reach comes a little
 * toward the near side, where perspective enlarges it (sampled around the circle). None of this depends
 * on the zoom or the canvas, so it is worked out once per point.
 */
interface Reach {
	upFar: number;
	depthFar: number;
	upNear: number;
	depthNear: number;
	side: number;
	depthSide: number;
}
function reachOf(p: Vec3, center: Vec3, pitch = PITCH): Reach {
	const x = p[0] - center[0];
	const y = p[1] - center[1];
	const z = p[2] - center[2];
	const r = Math.hypot(x, y);
	const cos = Math.cos(pitch);
	const sin = Math.sin(pitch);
	const persp = (depth: number) => 1 / Math.max(0.2, 1 - PERSP * depth);
	// project() puts the camera on the -y side: depth = z sin - y cos, up = y sin + z cos.
	const depthFar = z * sin - r * cos;
	const depthNear = z * sin + r * cos;
	let side = 0;
	let depthSide = 0;
	for (const [c, sn] of CIRCLE) {
		const depth = z * sin - r * sn * cos;
		const sx = r * c * persp(depth);
		if (sx > side) {
			side = sx;
			depthSide = depth;
		}
	}
	return {
		upFar: (r * sin + z * cos) * persp(depthFar),
		depthFar,
		upNear: (-r * sin + z * cos) * persp(depthNear),
		depthNear,
		side,
		depthSide
	};
}

/**
 * The cloud and visible grid ends at a tilt (the cloud is always framed on its own center). Worked out
 * once per tilt: the resting tilt is kept for good, and the few most recent others (a plot being dragged
 * to a new tilt) are kept too.
 */
const reachCache = new Map<number, { grid: Reach[]; cloud: Reach[] }>();
function sceneReachAt(pitch: number) {
	const key = Math.round(pitch * 1000) / 1000;
	let hit = reachCache.get(key);
	if (!hit) {
		const center: Vec3 = [0, 0, 0];
		const grid: Reach[] = [];
		for (const piece of gridPieces)
			if (piece.fall >= VISIBLE_FALL) for (const [a, b] of piece.ends) grid.push(reachOf(a, center, key), reachOf(b, center, key));
		hit = { grid, cloud: cloudPoints.map((p) => reachOf(p, center, key)) };
		reachCache.set(key, hit);
		const rest = Math.round(PITCH * 1000) / 1000;
		for (const k of reachCache.keys()) if (reachCache.size > 9 && k !== rest && k !== key) reachCache.delete(k);
	}
	return hit;
}

/**
 * What a plot visibly covers over a whole turn (every yaw), at the base tilt and fully drawn, in canvas
 * CSS px for a canvas of the given size, before any vertical shift: grid pieces strong enough to see,
 * cloud dots, the colored paths, and the Start/End dots and label glyphs. White halos and label
 * outlines are left out: on the white page they take up no visible space.
 */
export function turnExtent(opts: {
	stories: Vec3[][];
	size: { w: number; h: number };
	zoom: number;
	showCloud?: boolean;
	showLabels?: boolean;
	lineScale?: number;
	/** The tilt (the resting tilt unless a plot has been dragged to another). */
	pitch?: number;
	/** The path carries week markers (week pages): any point of it may hold one, with its halo. */
	markerHalo?: boolean;
}): Extent {
	const { stories, size, zoom, showCloud = true, showLabels = true, lineScale = 1, pitch = PITCH, markerHalo = false } = opts;
	const sceneReach = sceneReachAt(pitch);
	const { w, h } = size;
	const { center, radius } = frameFor(showCloud, stories);
	const m = Math.min(w, h);
	const unit = (m / 2) * scaleFor(showCloud, zoom, radius);
	const line = lineWidth(m, lineScale);
	const pathPad = line / 2;
	const endR = endRadius(line);
	const labels = m >= 60 && showLabels;
	const glyphs = labels ? labelGlyphs(labelSize(m)) : { up: 0, run: 0 };
	const endPad = m < 60 ? 0 : Math.max(endR, glyphs.up);
	const labelRun = labels ? endR + 4 + glyphs.run : endR;
	let top = Infinity;
	let bottom = -Infinity;
	let left = Infinity;
	let right = -Infinity;
	const add = (q: Reach, pad: (depth: number) => number, run = 0) => {
		const yFar = h / 2 - q.upFar * unit;
		const yNear = h / 2 - q.upNear * unit;
		const pf = pad(q.depthFar);
		const pn = pad(q.depthNear);
		top = Math.min(top, yFar - pf, yNear - pn);
		bottom = Math.max(bottom, yFar + pf, yNear + pn);
		const sx = q.side * unit;
		const ps = pad(q.depthSide);
		left = Math.min(left, w / 2 - sx - ps);
		right = Math.max(right, w / 2 + sx + Math.max(ps, run));
	};
	const dot = (depth: number) => 1.7 * (1 + 0.12 * depth);
	if (showCloud) {
		for (const q of sceneReach.grid) add(q, () => 0.5);
		for (const q of sceneReach.cloud) add(q, dot);
	}
	for (const pts of stories) {
		pts.forEach((p, j) => {
			const end = j === 0 || j === pts.length - 1;
			const halo = markerHalo ? markerRadius(line) * (HALO_REST + HALO_BREATH) : 0;
			const pad = Math.max(end ? Math.max(pathPad, endPad) : pathPad, halo);
			add(reachOf(p, center, pitch), () => pad, end ? labelRun : 0);
		});
	}
	return { top, bottom, left, right };
}

/**
 * For a canvas of a given size, each element's edge moves in a straight line with the zoom, but which
 * element sets an edge changes with it (at small zooms the fixed-size Start label can be the highest
 * thing; at larger ones the cloud), so the plot's edges bend. Each is solved exactly: from a guess, the
 * real extent is measured, the line through it followed to the target, and repeated (a few steps, since
 * the edges are straight between bends).
 */
export function edgesIn(size: { w: number; h: number }, stories: Vec3[][], pitch = PITCH, markerHalo = false) {
	const cache = new Map<number, Extent>();
	const ext = (z: number) => {
		let e = cache.get(z);
		if (!e) {
			e = turnExtent({ stories, size, zoom: z, pitch, markerHalo });
			cache.set(z, e);
		}
		return e;
	};
	const solve = (f: (e: Extent) => number, target: number) => {
		let z = 1;
		for (let i = 0; i < 12; i++) {
			const a = f(ext(z));
			if (Math.abs(a - target) < 0.01) break;
			const b = f(ext(z * 1.01));
			const slope = (b - a) / (z * 0.01);
			if (!slope) break;
			z = Math.max(1e-3, z + (target - a) / slope);
		}
		return z;
	};
	const at = (k: keyof Extent) => (z: number) => ext(z)[k];
	/** The zoom at which edge k reaches `value`. */
	const when = (k: keyof Extent, value: number) => solve((e) => e[k], value);
	/** The zoom at which the height reaches `value`. */
	const tallAt = (value: number) => solve((e) => e.bottom - e.top, value);
	return { top: at('top'), bottom: at('bottom'), when, tallAt };
}

/** The tallest a plot can be drawn in a column `width` wide (the width is the only limit). */
export function tallestIn(width: number, stories: Vec3[][], markerHalo = false): number {
	const e = edgesIn({ w: width, h: 4 * width }, stories, PITCH, markerHalo);
	const z = Math.min(e.when('right', width), e.when('left', 0));
	return e.bottom(z) - e.top(z);
}

/**
 * The homepage shows three plots on screens at least this wide (75rem, 1200px at the default text size),
 * then two, then one. The row's layout mirrors the homepage CSS: 1rem side padding, at most 84rem wide,
 * gaps of 2% of the width between 0.5rem and 2rem.
 */
export const PLOT_SWITCH_REM = 75;

/**
 * On a short screen a plot shrinks to fit the first screen, but never below this share of the size its
 * width allows (homepage and week pages alike); past that, the page scrolls instead. Relative to the
 * plot's own full size, so it follows the screen's width; the fit follows its height.
 */
export const PLOT_FLOOR = 0.75;

/** A plot's height: its full size (`cap`, from its width), shrunk to `room` on a short screen, but never
 *  below PLOT_FLOOR of that full size. On a touch screen (`phone`, screen.ts touchScreen) it is always
 *  its full size and the page scrolls, so the homepage's plot and the week pages' match there (the
 *  homepage's title would otherwise leave it less room and a smaller plot). */
export function fitPlot(cap: number, room: number, phone = false): number {
	if (phone) return cap;
	return Math.min(cap, Math.max(room, PLOT_FLOOR * cap));
}

/**
 * The tallest two plots or one are drawn, on the homepage or a week page: the height each of the
 * homepage's three plots has at the switch to two. So fewer plots never jump up in size when they replace
 * more as the screen narrows, and every single plot on the site shares the same ceiling.
 */
let ceilingCache: { rem: number; fontsIn: boolean; value: number } | null = null;
export function plotCeiling(rem: number): number {
	const fontsIn = !!document.fonts?.check(labelFont(12));
	if (ceilingCache && ceilingCache.rem === rem && ceilingCache.fontsIn === fontsIn) return ceilingCache.value;
	const width = PLOT_SWITCH_REM * rem;
	const gap = Math.min(2 * rem, Math.max(0.5 * rem, 0.02 * width));
	const third = (Math.min(width - 2 * rem, 84 * rem) - 2 * gap) / 3;
	const value = tallestIn(third, homeStoryIds.map((id) => storyPoints(id)));
	ceilingCache = { rem, fontsIn, value };
	return value;
}

/**
 * The zoom that makes a plot exactly fill a w x h canvas over a whole turn (as tall as the canvas, or as
 * wide if the width is the limit), and the vertical shift that centers it: no empty band above or below,
 * so the space around a plot is set by the page's own spacing.
 */
export function fitTurn(w: number, h: number, stories: Vec3[][], pitch = PITCH, markerHalo = false): { zoom: number; shift: number } {
	const e = edgesIn({ w, h }, stories, pitch, markerHalo);
	const zoom = Math.min(e.tallAt(h), e.when('right', w), e.when('left', 0));
	return { zoom, shift: (h - e.top(zoom) - e.bottom(zoom)) / 2 };
}
