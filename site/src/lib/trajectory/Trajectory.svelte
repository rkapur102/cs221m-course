<script lang="ts">
	import { cloud, type Emotion, type Vec3 } from './data';
	import { project } from './projection';
	import { cloudColors as defaultCloudColors, gradientAt, pathGradients } from './palette';
	import { IDLE_TURNS_PER_SECOND, prefersReducedMotion } from './animate';
	import { splitPath } from './splitPath';
	import {
		BASE_YAW,
		PITCH,
		PERSP,
		MAX_PITCH_OFFSET,
		cloudPoints,
		endRadius,
		frameFor,
		gridPieces,
		labelFont,
		labelSize,
		lineWidth,
		scaleFor,
		storyPoints,
		markerRadius,
		HALO_REST,
		HALO_BREATH
	} from './scene';

	interface Props {
		storyIds: string[];
		/** How much of each path is drawn, 0..1. The cloud fades in slightly ahead. */
		draw?: number;
		/** Per-story draw progress, overriding `draw` for the stories it covers. */
		draws?: number[];
		/** Multiplier on the path line width. */
		lineScale?: number;
		/** Extra rotation about the vertical axis, in radians. */
		yaw?: number;
		/** Tilt offset added to the base camera pitch, in radians (clamped to +/-0.6 in total). */
		pitch?: number;
		/** Show the undrawn remainder of each path as a faint thin line. */
		ghost?: boolean;
		/** Marks the tip of the drawn path with a halo dot and a label, instead of the End marker. */
		marker?: { label: string; color?: string; ring?: string };
		/**
		 * Stops along the first path (fractions of its length), drawn as small dots in the frame itself so
		 * they move exactly with the path: drawn ones in the path's color, ones still ahead as faint rings on
		 * its remainder. The one at `hoverStop` turns red with the progress marker's halo and shows its
		 * label, like Start. Their positions on
		 * screen are reported to `onstops` after every frame, for hit-testing (no re-render).
		 */
		stops?: { at: number; label: string; quiet?: boolean }[];
		hoverStop?: number;
		onstops?: (points: { x: number; y: number; r: number }[]) => void;
		/**
		 * Cloud dots to light up (indices into the cloud): they grow and keep full strength while the rest of
		 * the cloud fades back, keeping its colors (Eric Bigelow's idea: a week's cluster lights up). Changes at
		 * once with it (no fade).
		 */
		lit?: number[];
		/** When set (a performance.now() time), the stops appear from then (fading in over 0.7s, with the
		 *  page's text), and their faint halos breathe slowly for as long as the page is open. Until then
		 *  they are not drawn. */
		pulseAt?: number;
		showCloud?: boolean;
		showLabels?: boolean;
		gradients?: string[][];
		/** Rotate very slowly while visible. */
		idle?: boolean;
		/** Keep only Start, End and every Nth point of each path (for small renderings). */
		simplify?: number;
		cloudColors?: Record<Emotion, string>;
		/** Multiplier on how much of the cell the cloud fills (1 leaves a margin for rotation). */
		zoom?: number;
		/** Moves the drawing down by this many CSS px (a parent uses it to center the drawing). */
		shiftY?: number;
		/** Center the drawn path itself on the canvas, as projected at the current angle (the home logo, with no
		 * cloud: centering the 3D path leaves its tilted drawing off-center, by a different amount per story). */
		centerDrawn?: boolean;
		/** With centerDrawn: the drawn path (at rest) is shrunk, if needed, to fit inside a circle of this
		 * radius, as a fraction of the canvas's shorter side (the home logo's round hover state). */
		fitCircle?: number;
		/**
		 * The canvas size in CSS px, when the parent has laid it out; the plot then draws at that size
		 * right away instead of waiting to measure itself.
		 */
		width?: number;
		height?: number;
		class?: string;
	}

	let {
		storyIds,
		draw = 1,
		draws,
		lineScale = 1,
		yaw = 0,
		pitch = 0,
		ghost = false,
		marker,
		stops,
		hoverStop = -1,
		onstops,
		pulseAt,
		lit,
		showCloud = true,
		showLabels = true,
		gradients = pathGradients,
		idle = false,
		simplify = 0,
		cloudColors = defaultCloudColors,
		zoom = 1,
		shiftY = 0,
		centerDrawn = false,
		fitCircle,
		width,
		height,
		class: className = ''
	}: Props = $props();

	const IDLE_SPEED = 2 * Math.PI * IDLE_TURNS_PER_SECOND; // radians per second
	const EMOTIONS: Emotion[] = ['anger', 'disgust', 'fear', 'happiness', 'sadness', 'surprise'];

	let wrap: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	/** As measured; a size passed in by the parent (width, height) takes precedence. */
	let measured = $state({ w: 0, h: 0 });
	const size = $derived(width !== undefined && height !== undefined ? { w: width, h: height } : measured);
	let idleYaw = $state(0);

	const stories = $derived(storyIds.map((id) => storyPoints(id, simplify)));
	/** The lit set: it changes at once with the hover, as the staff photos turn to color (no fade). */
	const litSet = $derived(lit?.length ? new Set(lit) : null);
	const frame = $derived(frameFor(showCloud, stories));

	/** Per-story segment colors, computed once per story and gradient. */
	const colors = $derived(
		stories.map((pts, i) => {
			const stops = gradients[i % gradients.length];
			return pts.map((_, j) => gradientAt(stops, pts.length > 1 ? j / (pts.length - 1) : 0));
		})
	);

	/**
	 * A label rendered once into a small canvas (white halo, then the text), cached by its text and style,
	 * and drawn as an image so it can sit between pixels (see render()).
	 */
	const labelCache = new Map<string, { canvas: HTMLCanvasElement; w: number; h: number; pad: number }>();
	function labelImage(text: string, font: string, fill: string, halo: number, haloColor: string, dpr: number) {
		const key = [text, font, fill, halo, haloColor, dpr].join('|');
		const hit = labelCache.get(key);
		if (hit) return hit;
		const probe = document.createElement('canvas').getContext('2d')!;
		probe.font = font;
		const size = parseFloat(font.match(/(\d+(?:\.\d+)?)px/)?.[1] ?? '12');
		const pad = halo + 2;
		const w = probe.measureText(text).width + 2 * pad;
		const h = size * 1.6 + 2 * pad;
		const c = document.createElement('canvas');
		c.width = Math.ceil(w * dpr);
		c.height = Math.ceil(h * dpr);
		const x = c.getContext('2d')!;
		x.scale(dpr, dpr);
		x.font = font;
		x.textBaseline = 'middle';
		x.lineJoin = 'round';
		x.lineWidth = halo;
		x.strokeStyle = haloColor;
		x.strokeText(text, pad, h / 2);
		x.fillStyle = fill;
		x.fillText(text, pad, h / 2);
		const im = { canvas: c, w: c.width / dpr, h: c.height / dpr, pad };
		if (labelCache.size > 64) labelCache.clear();
		labelCache.set(key, im);
		return im;
	}

	function render() {
		if (!canvas || size.w === 0 || size.h === 0) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const { w, h } = size;
		const dpr = window.devicePixelRatio || 1;
		// Labels (Start, End, the progress marker, week stops) are drawn as small images (labelImage), which
		// move smoothly between pixels with their dots; text drawn directly snaps to whole pixels and would
		// hop against the dot as the plot turns.
		const label = (text: string, x: number, y: number, fill: string, halo: number, haloColor: string) => {
			const im = labelImage(text, ctx.font, fill, halo, haloColor, dpr);
			ctx.drawImage(im.canvas, x - im.pad, y - im.h / 2, im.w, im.h);
		};
		// A soft, edgeless glow (as the logo's hover fill): the color at the center, fading to nothing at
		// radius R. Every marker's halo uses it.
		const glow = (x: number, y: number, R: number, color: string, peak: number) => {
			const h = color.replace('#', '');
			const rgb = h.length === 3 ? [...h].map((c) => parseInt(c + c, 16)) : [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
			const c = rgb.join(', ');
			const g = ctx.createRadialGradient(x, y, 0, x, y, R);
			g.addColorStop(0, `rgba(${c}, ${peak})`);
			g.addColorStop(0.45, `rgba(${c}, ${peak * 0.8})`);
			g.addColorStop(1, `rgba(${c}, 0)`);
			ctx.beginPath();
			ctx.arc(x, y, R, 0, Math.PI * 2);
			ctx.fillStyle = g;
			ctx.fill();
		};
		const pw = Math.round(w * dpr);
		const ph = Math.round(h * dpr);
		if (canvas.width !== pw || canvas.height !== ph) {
			canvas.width = pw;
			canvas.height = ph;
		}
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, w, h);

		const angle = BASE_YAW + yaw + idleYaw;
		const { center, radius } = frame;
		const opts = {
			pitch: PITCH + Math.min(MAX_PITCH_OFFSET, Math.max(-MAX_PITCH_OFFSET, pitch)),
			persp: PERSP,
			scale: scaleFor(showCloud, zoom, radius)
		};
		const base = (p: Vec3) => project([p[0] - center[0], p[1] - center[1], p[2] - center[2]], angle, size, opts);
		let dx = 0;
		let dy = shiftY;
		let fit = 1;
		if (centerDrawn) {
			let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
			for (const pts of stories) {
				for (const p of pts) {
					const q = base(p);
					x0 = Math.min(x0, q.x);
					x1 = Math.max(x1, q.x);
					y0 = Math.min(y0, q.y);
					y1 = Math.max(y1, q.y);
				}
			}
			if (x0 <= x1) {
				dx = w / 2 - (x0 + x1) / 2;
				dy = h / 2 - (y0 + y1) / 2;
			}
			if (fitCircle) {
				// Measured at rest (no spin), so the size holds steady while the logo turns.
				const rest = (p: Vec3) => project([p[0] - center[0], p[1] - center[1], p[2] - center[2]], BASE_YAW, size, opts);
				let rx0 = Infinity, rx1 = -Infinity, ry0 = Infinity, ry1 = -Infinity;
				const qs = stories.flatMap((pts) => pts.map(rest));
				for (const q of qs) {
					rx0 = Math.min(rx0, q.x);
					rx1 = Math.max(rx1, q.x);
					ry0 = Math.min(ry0, q.y);
					ry1 = Math.max(ry1, q.y);
				}
				const cx = (rx0 + rx1) / 2;
				const cy = (ry0 + ry1) / 2;
				const reach = Math.max(0, ...qs.map((q) => Math.hypot(q.x - cx, q.y - cy)));
				if (reach > 0) fit = Math.min(1, (fitCircle * Math.min(w, h)) / reach);
			}
		}
		const proj = (p: Vec3) => {
			const q = base(p);
			q.x = w / 2 + (q.x + dx - w / 2) * fit;
			q.y = h / 2 + (q.y + dy - h / 2) * fit;
			return q;
		};

		const m = Math.min(w, h);
		const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
		const ts = stories.map((_, i) => clamp01(draws?.[i] ?? draw));
		const t = Math.max(clamp01(draw), ...ts);
		const cloudAlpha = Math.min(1, (draws ? Math.max(0, ...ts) : t) * 3);

		// 1. Faint floor grid.
		if (showCloud && cloudAlpha > 0) {
			ctx.globalAlpha = cloudAlpha;
			ctx.lineWidth = 1;
			for (const piece of gridPieces) {
				ctx.strokeStyle = `rgba(26, 26, 26, ${(0.1 * piece.fall).toFixed(3)})`;
				ctx.beginPath();
				for (const [p0, p1] of piece.ends) {
					const a = proj(p0);
					const b = proj(p1);
					ctx.moveTo(a.x, a.y);
					ctx.lineTo(b.x, b.y);
				}
				ctx.stroke();
			}

			// 2. Cloud dots, batched by emotion. With `lit`, the rest fade back as the lit ones come forward.
			const r0 = 1.7;
			const focusIn = litSet ? 1 : 0;
			const passes = litSet ? [false, true] : [null];
			for (const pass of passes) {
				const grow = pass ? 1 + 0.7 * focusIn : 1;
				ctx.globalAlpha = cloudAlpha * (pass === false ? 1 - 0.6 * focusIn : 1);
				for (const emo of EMOTIONS) {
					ctx.fillStyle = cloudColors[emo];
					ctx.beginPath();
					for (let i = 0; i < cloudPoints.length; i++) {
						if (cloud.emotion[i] !== emo) continue;
						if (pass !== null && litSet!.has(i) !== pass) continue;
						const q = proj(cloudPoints[i]);
						const r = r0 * (1 + 0.12 * q.depth) * grow;
						ctx.moveTo(q.x + r, q.y);
						ctx.arc(q.x, q.y, r, 0, Math.PI * 2);
					}
					ctx.fill();
				}
			}
			ctx.globalAlpha = 1;
		}

		if (t <= 0) return;

		const line = lineWidth(m, lineScale);
		const halo = line * 2.6;
		const markerR = m >= 160 ? line * 0.8 : 0;
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';

		const projected = stories.map((pts) => pts.map(proj));
		const split = projected.map((q, s) => splitPath(q, ts[s]));
		const visible = split.map((sp, s) => (ts[s] <= 0 ? [] : sp.head));

		// Faint remainder of each path, starting exactly where the drawn part ends.
		if (ghost) {
			ctx.strokeStyle = 'rgba(26, 26, 26, 0.12)';
			ctx.lineWidth = Math.max(1, line * 0.5);
			split.forEach((sp, s) => {
				const q = ts[s] <= 0 ? projected[s] : sp.tail;
				if (q.length < 2) return;
				ctx.beginPath();
				ctx.moveTo(q[0].x, q[0].y);
				for (const p of q.slice(1)) ctx.lineTo(p.x, p.y);
				ctx.stroke();
			});
		}

		// 3. Light halo under every path.
		if (showCloud) {
			ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
			ctx.lineWidth = halo;
			for (const q of visible) {
				if (q.length < 2) continue;
				ctx.beginPath();
				ctx.moveTo(q[0].x, q[0].y);
				for (const p of q.slice(1)) ctx.lineTo(p.x, p.y);
				ctx.stroke();
			}
		}

		// 4. Gradient segments with small sentence markers.
		visible.forEach((q, s) => {
			ctx.lineWidth = line;
			for (let j = 1; j < q.length; j++) {
				ctx.strokeStyle = colors[s][j - 1];
				ctx.beginPath();
				ctx.moveTo(q[j - 1].x, q[j - 1].y);
				ctx.lineTo(q[j].x, q[j].y);
				ctx.stroke();
			}
			if (markerR > 0) {
				const n = stories[s].length;
				for (let j = 1; j < Math.min(q.length, n - 1); j++) {
					if (j === q.length - 1 && q.length - 1 > (n - 1) * ts[s]) continue;
					ctx.fillStyle = colors[s][j];
					ctx.beginPath();
					ctx.arc(q[j].x, q[j].y, markerR, 0, Math.PI * 2);
					ctx.fill();
					ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
					ctx.lineWidth = 0.8;
					ctx.stroke();
				}
			}
		});

		// 4b. Stops along the first path (week markers), in this same frame so they move with it.
		if (stops?.length && pulseAt !== undefined && projected[0]?.length > 1) {
			const q = projected[0];
			const at = (f: number) => {
				const x = Math.min(1, Math.max(0, f)) * (q.length - 1);
				const j = Math.min(q.length - 2, Math.floor(x));
				const u = x - j;
				return { x: q[j].x + (q[j + 1].x - q[j].x) * u, y: q[j].y + (q[j + 1].y - q[j].y) * u, j };
			};
			// One size for every marker on these plots: the current week's, Start, and each stop.
			const base = markerRadius(line);
			// The ambient pulse: once the plot has drawn (pulseAt), each stop's faint halo breathes slowly,
			// for as long as the page is open (frames keep coming from the idle turn).
			const still = prefersReducedMotion();
			const since = Math.max(0, performance.now() - pulseAt);
			const pulse = still ? 0 : 0.5 - 0.5 * Math.cos((2 * Math.PI * since) / 2200);
			// Fading in with the page's text (at once with reduced motion, which draws no further frames).
			const fadeIn = still ? 1 : Math.min(1, since / 700);
			ctx.save();
			ctx.globalAlpha = fadeIn;
			const pts = stops.map((st, k) => {
				const p = at(st.at);
				const reached = st.at <= ts[0] + 1e-6;
				const hovered = k === hoverStop;
				const r = base;
				// A quiet stop sits on a point that draws its own marker (Start, and this week's marker); Start
				// takes the hover look in its own drawing (below).
				if (st.quiet) {
					// Start is clickable like the week dots, so it breathes with the same faint grey glow (its dot
					// and label are drawn later, over it); this week's marker has its own red glow.
					if (st.at === 0 && !hovered) glow(p.x, p.y, r * (HALO_REST + HALO_BREATH * pulse), '#1a1a1a', 0.1 + 0.1 * pulse);
					return { x: p.x, y: p.y, r: base * 2.6 + 3 };
				}
				// One look for every clickable dot: a faint grey glow (the logo hover's soft, edgeless fill),
				// breathing slowly (pulse, above). Weeks passed are solid black like Start, weeks ahead light grey;
				// hovered, any of them turns red with a red glow, as the current week's marker is.
				if (!hovered) {
					glow(p.x, p.y, r * (HALO_REST + HALO_BREATH * pulse), '#1a1a1a', 0.1 + 0.1 * pulse);
				}
				// Hovered: red, with the progress marker's soft halo around it (same size).
				if (hovered) {
					glow(p.x, p.y, r * HALO_REST, '#8c1515', 0.3);
				}
				ctx.beginPath();
				ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
				if (hovered) {
					ctx.fillStyle = '#8c1515';
					ctx.fill();
					ctx.strokeStyle = '#ffffff';
					ctx.lineWidth = 1.5;
					ctx.stroke();
				} else if (reached) {
					ctx.fillStyle = '#1a1a1a';
					ctx.fill();
					ctx.strokeStyle = '#ffffff';
					ctx.lineWidth = 1.5;
					ctx.stroke();
				} else {
					// A week ahead: a faded grey dot, no outline.
					ctx.fillStyle = 'rgba(26, 26, 26, 0.26)';
					ctx.fill();
				}
				return { x: p.x, y: p.y, r: base * 2.6 + 3 };
			});
			if (hoverStop >= 0 && hoverStop < stops.length && !stops[hoverStop].quiet && m >= 60) {
				const p = pts[hoverStop];
				ctx.font = labelFont(labelSize(m));
				const text = stops[hoverStop].label;
				const tw = ctx.measureText(text).width;
				let tx = p.x + base * 2.6 + 4;
				if (tx + tw > w - 4) tx = p.x - base * 2.6 - 4 - tw;
				label(text, tx, p.y, '#1a1a1a', 3.5, 'rgba(255, 255, 255, 0.9)');
			}
			ctx.restore();
			onstops?.(pts);
		}

		// 5. Start and End markers with labels.
		if (m < 60) return;
		const endR = endRadius(line);
		const font = labelSize(m);
		ctx.font = labelFont(font);
		ctx.textBaseline = 'middle';
		// With week stops (the week pages) every marker shares one size; Start, hovered, takes the stops' hover
		// look (red with a red glow), its label staying ink.
		const markR = stops?.length ? markerRadius(line) : endR;
		const startStop = stops?.findIndex((st) => st.quiet && st.at === 0) ?? -1;
		const startHovered = pulseAt !== undefined && startStop >= 0 && hoverStop === startStop;
		const mark = (p: { x: number; y: number }, fill: string, text: string, labelFill = fill) => {
			if (fill === '#8c1515' && labelFill !== fill) glow(p.x, p.y, markR * HALO_REST, fill, 0.3);
			ctx.beginPath();
			ctx.arc(p.x, p.y, markR, 0, Math.PI * 2);
			ctx.fillStyle = fill;
			ctx.fill();
			ctx.strokeStyle = '#ffffff';
			ctx.lineWidth = 1.5;
			ctx.stroke();
			if (showLabels) {
				label(text, p.x + markR + 4, p.y, labelFill, 3, 'rgba(255, 255, 255, 0.85)');
			}
		};
		// Progress marker: soft halo, solid dot, and a label that flips or slides to stay inside the canvas.
		const tip = (p: { x: number; y: number }, mk: { label: string; color?: string; ring?: string }) => {
			const fill = mk.color ?? '#8c1515';
			const r = markerRadius(line);
			glow(p.x, p.y, r * HALO_REST, fill, mk.ring ? 0.45 : 0.3);
			ctx.beginPath();
			ctx.fillStyle = fill;
			ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
			ctx.fill();
			ctx.strokeStyle = mk.ring ?? '#ffffff';
			ctx.lineWidth = mk.ring ? 2 : 1.5;
			ctx.stroke();
			if (!showLabels) return;
			const markerFont = font;
			ctx.font = labelFont(markerFont);
			const tw = ctx.measureText(mk.label).width;
			const gap = r * 2.6 + 4;
			const edge = 4;
			let tx = p.x + gap;
			if (tx + tw > w - edge) tx = p.x - gap - tw;
			tx = Math.min(w - edge - tw, Math.max(edge, tx));
			label(mk.label, tx, p.y, '#1a1a1a', 3.5, 'rgba(255, 255, 255, 0.9)');
		};
		visible.forEach((q, s) => {
			if (q.length === 0) return;
			if (s === 0 && startHovered) mark(q[0], '#8c1515', 'Start', '#1a1a1a');
			else mark(q[0], '#1a1a1a', 'Start');
			if (marker) tip(q[q.length - 1], marker);
			else if (ts[s] >= 1) mark(q[q.length - 1], '#8c1515', 'End');
		});
	}

	// Redraw whenever an input changes.
	$effect(() => {
		void [draw, draws, lineScale, yaw, pitch, idleYaw, showCloud, showLabels, ghost, marker, stops, hoverStop, pulseAt, litSet, cloudColors, colors, frame, size.w, size.h, zoom, shiftY, centerDrawn, fitCircle];
		render();
	});

	// Canvas text does not make the browser load a font (it is preloaded, but in case): redraw once in.
	$effect(() => {
		let live = true;
		document.fonts
			?.load(labelFont(12))
			.catch(() => undefined)
			.then(() => {
				if (!live) return;
				// Labels cached before the font arrived were drawn in a stand-in font.
				labelCache.clear();
				render();
			});
		return () => (live = false);
	});

	// Size tracking.
	$effect(() => {
		const ro = new ResizeObserver(([entry]) => {
			const r = entry.contentRect;
			measured = { w: r.width, h: r.height };
		});
		ro.observe(wrap);
		return () => ro.disconnect();
	});

	// Idle rotation, paused when hidden, off-screen or under reduced motion.
	$effect(() => {
		if (!idle) return;
		let raf = 0;
		let last = 0;
		let onScreen = true;
		const tick = (now: number) => {
			if (last) idleYaw = (idleYaw + ((now - last) / 1000) * IDLE_SPEED) % (2 * Math.PI);
			last = now;
			raf = requestAnimationFrame(tick);
		};
		const sync = () => {
			const run = onScreen && !document.hidden && !prefersReducedMotion();
			if (run && !raf) {
				last = 0;
				raf = requestAnimationFrame(tick);
			} else if (!run && raf) {
				cancelAnimationFrame(raf);
				raf = 0;
			}
		};
		const io = new IntersectionObserver(([entry]) => {
			onScreen = entry.isIntersecting;
			sync();
		});
		io.observe(wrap);
		document.addEventListener('visibilitychange', sync);
		sync();
		return () => {
			cancelAnimationFrame(raf);
			raf = 0;
			io.disconnect();
			document.removeEventListener('visibilitychange', sync);
		};
	});
</script>

<div class="trajectory {className}" bind:this={wrap}>
	<canvas bind:this={canvas} aria-hidden="true"></canvas>
</div>

<style>
	.trajectory {
		position: relative;
		width: 100%;
		height: 100%;
	}

	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
</style>
