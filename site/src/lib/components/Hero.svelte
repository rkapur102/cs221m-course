<script lang="ts">
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import PillLink from './PillLink.svelte';
	import { href } from '../paths';
	import Trajectory from '../trajectory/Trajectory.svelte';
	import { storyPoints, tallestIn, plotCeiling, turnExtent, fitTurn as fit, fitPlot, PITCH } from '../trajectory/scene';
	import { touchScreen } from '../screen';
	import { tick, untrack } from 'svelte';
	import { animate, easeInOutCubic, prefersReducedMotion } from '../trajectory/animate';
	import { pathGradients } from '../trajectory/palette';
	import { homeStoryIds } from '../course';
	import { viewState } from '../view.svelte.ts';
	import { IntroController, shouldPlayIntro } from '../intro.svelte.ts';
	import stanfordLogo from '../../../../images/stanford_logo.png';
	import goodfireLogo from '../../../../images/goodfire_logo.PNG';


	/** Drag sensitivity, radians per pixel, and the pitch limit shared with Trajectory. */
	const DRAG_YAW = 0.008;
	const DRAG_PITCH = 0.006;
	const MAX_PITCH = 0.6;
	const SCROLL_DELAY_MS = 1800;
	const SCROLL_MS = 1200;

	const intro = new IntroController({ onComplete: () => scheduleAutoScroll() });
	const gradients = pathGradients.slice(0, 3);

	let hero: HTMLElement;
	let started = $state(false);
	/** One shared plot instead of three; chosen in layoutPlots(). */
	/** How many plots the homepage shows: three on wide screens, then two, then one. */
	let count = $state<1 | 2 | 3>(3);

	const done = $derived(intro.phase === 'done');
	/** When the drawing looks finished (easeInOutCubic is about 99% drawn by then), the bars, buttons and
	 *  page come in, so no still beat waits for the clock's end (Pentagram). */
	const DRAW_MS = 2000; // IntroController's default draw time
	const CHROME_AT = 1700;
	const revealed = $derived(done || (started && intro.progress * DRAW_MS >= CHROME_AT));

	// While the intro plays, the page below the hero stays hidden, so the plots have the screen to
	// themselves; it fades in with the cue. (app.html marks a fresh homepage load before it paints.)
	$effect(() => {
		const root = document.documentElement;
		if (started && !revealed) root.dataset.intro = 'playing';
		else delete root.dataset.intro;
		// The bars, held back on arrival (app.html), come in with the page.
		if (revealed) delete root.dataset.entering;
	});
	let dragYaw = $state(0);
	let dragPitch = $state(0);
	let dragging = $state(false);
	const yaw = $derived(dragYaw);
	const pitch = $derived(dragPitch);
	// No spin: the plots draw in on their slow turn alone, as the week pages' path does (LeadIn: 2s, the
	// same ease), every time.
	const draw = $derived(easeInOutCubic(intro.progress));

	// The opening, after the Anthropic system-card page (traced frame by frame), one step about every third
	// of a second: the plots draw on their own first; then the title rises into place; then the lines around
	// it (the logos, "CS 221M", "Stanford University") together, all the same short distance; and as the
	// drawing ends, the top bar drops in, the navigator rises, and the buttons fade up together
	// (CSS, on data-intro / data-entering). Each eases to a soft stop. Timed on the drawing's own clock, so
	// the text keeps pace with the plots, and every step is finished by the time the drawing is.
	// One step every 0.3s, ending on the drawing's visual end: title 1100, lines 1400, bars and buttons
	// 1700 (CHROME_AT).
	const TITLE_AT = 1100;
	const TITLE_MS = 600;
	const DETAILS_AT = TITLE_AT + 300;
	const DETAILS_MS = DRAW_MS - DETAILS_AT;
	function rise(at: number, ms: number, dist: string): string | undefined {
		if (!started || done) return undefined;
		const t = Math.min(1, Math.max(0, (intro.progress * DRAW_MS - at) / ms));
		const e = 1 - Math.pow(1 - t, 3);
		return `opacity: ${e}; transform: translateY(calc(${1 - e} * ${dist}))`;
	}
	// The title rises a third of its size (as Anthropic's: 24px on a 75px title); the lines around it 10px.
	const titleRise = $derived(rise(TITLE_AT, TITLE_MS, '0.3em'));
	const detailsRise = $derived(rise(DETAILS_AT, DETAILS_MS, '0.625rem'));

	let cancelAutoScroll: (() => void) | undefined;
	/** Set by layoutPlots(): the column is narrower than its full width (phones), so no auto-scroll. */
	let phoneLayout = false;

	/** After the intro runs out on its own, glide down to the course details unless the visitor acts first. */
	function scheduleAutoScroll() {
		const target = document.getElementById('about');
		if (!target || phoneLayout || prefersReducedMotion() || window.scrollY > 0) return;
		const ctrl = new AbortController();
		const { signal } = ctrl;
		const events = ['wheel', 'touchstart', 'keydown', 'pointerdown', 'pagehide'] as const;
		const cancel = () => {
			ctrl.abort();
			clearTimeout(timer);
			for (const e of events) window.removeEventListener(e, cancel);
			window.removeEventListener('scroll', onScroll);
			cancelAutoScroll = undefined;
		};
		let expected = window.scrollY;
		const onScroll = () => {
			// Scrolls we did not make ourselves (scrollbar drag, anchor jump) take over.
			if (Math.abs(window.scrollY - expected) > 3) cancel();
		};
		const timer = setTimeout(async () => {
			const from = window.scrollY;
			// The heading lands one section gap below the top edge, the room it has under the buttons, so
			// the description arrives with space around it (a contents jump lands closer, at 1rem).
			const sectionGap = parseFloat(getComputedStyle(target).getPropertyValue('--section-gap')) * parseFloat(getComputedStyle(document.documentElement).fontSize) || 48;
			// Its laid-out position: the section may still be partway through fading up (a transform), which a
			// measured box would include.
			let top = 0;
			for (let el: HTMLElement | null = target; el; el = el.offsetParent as HTMLElement | null) top += el.offsetTop;
			const to = Math.max(0, top - sectionGap);
			await animate(
				SCROLL_MS,
				(t) => {
					if (signal.aborted) return;
					expected = from + (to - from) * t;
					// The two-number form scrolls instantly in every browser; the 'instant' option is not supported everywhere.
					window.scrollTo(0, expected);
				},
				{ ease: easeInOutCubic, signal }
			);
			cancel();
		}, SCROLL_DELAY_MS);
		for (const e of events) window.addEventListener(e, cancel, { passive: true });
		window.addEventListener('scroll', onScroll, { passive: true });
		cancelAutoScroll = cancel;
	}

	let dragStart: { x: number; y: number; yaw: number; pitch: number; id: number; sideways: boolean } | null = null;

	function onDragDown(e: PointerEvent) {
		if (e.pointerType === 'mouse' && e.button !== 0) return;
		dragStart = { x: e.clientX, y: e.clientY, yaw: dragYaw, pitch: dragPitch, id: e.pointerId, sideways: e.pointerType !== 'touch' };
		dragging = true;
		(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
	}

	function onDragMove(e: PointerEvent) {
		if (!dragStart || e.pointerId !== dragStart.id) return;
		dragYaw = dragStart.yaw + (e.clientX - dragStart.x) * DRAG_YAW;
		// A finger tilts the view too, once its swipe has started sideways: the browser keeps a swipe that
		// starts up or down for scrolling the page (touch-action: pan-y), and these few moves before it
		// takes over should not tilt.
		const dx = Math.abs(e.clientX - dragStart.x);
		const dy = Math.abs(e.clientY - dragStart.y);
		if (!dragStart.sideways && dx > 8 && dx > dy) dragStart.sideways = true;
		if (dragStart.sideways) {
			const next = dragStart.pitch + (e.clientY - dragStart.y) * DRAG_PITCH;
			dragPitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, next));
		}
	}

	function onDragEnd(e: PointerEvent) {
		if (!dragStart || e.pointerId !== dragStart.id) return;
		dragStart = null;
		dragging = false;
	}

	// Play on every arrival (load, reload, coming from another route). Hero is remounted per arrival,
	// so the controller is fresh; in-page hash navigation leaves it alone.
	let arrived = false;
	afterNavigate(({ type, from, to }) => {
		if (arrived) return;
		arrived = true;
		const play = shouldPlayIntro({
			type,
			fromPath: from ? from.url.pathname : null,
			toPath: to ? to.url.pathname : location.pathname,
			hash: location.hash,
			reduced: prefersReducedMotion()
		});
		// A reload that lands partway down the page (SvelteKit restores the reader's place before this runs)
		// skips the intro and shows the page at once, with no fade, as most sites do: playing it would hold
		// a blank screen where the reader left off.
		const midPage = window.scrollY > 0;
		if (play && !midPage) {
			started = true;
			intro.start();
		} else {
			// Usually already marked by app.html; the layout clears it once the page has settled.
			if (midPage) document.documentElement.dataset.landed = '';
			intro.skip();
		}
	});

	onMount(() => () => {
		intro.skip();
		cancelAutoScroll?.();
	});


	// ---- Layout ----------------------------------------------------------------------------------
	// Computed top-down in one pass from the screen, the text and the plots' own geometry (the same
	// numbers they draw with), then applied as sizes; nothing waits on the plots to report back, so
	// there is no feedback loop: no lag, no deadlock, no jump. The hero takes its content's height.
	//
	// The rules:
	// - A fixed gap (--space-plot) above the plots (from the subtitle's baseline) and below them (to the
	//   buttons), and a section gap under the buttons.
	// - How many plots (three, two, one) depends on the width alone.
	// - Their height fills what is left of one screen down to the buttons, never more than their columns'
	//   width allows (and the site-wide ceiling), and never less than three quarters of that (PLOT_FLOOR,
	//   scene.ts), so they always read at a proper size; shorter screens scroll. The week pages' plot
	//   follows the same rule (LeadIn).
	// - Where the plots cannot fill the screen, the hero is shorter and more of the page shows.
	let subEl: HTMLElement;
	let cueEl = $state<HTMLAnchorElement>();
	let plotsEl: HTMLElement;
	/** The plots' height, the columns' width, the space above and below them, zoom and offset. */
	let plotH = $state(0);
	let colW = $state(0);
	/** Margin before each plot after the first, so the drawings sit PLOT_GAP x their height apart. */
	let plotStep = $state(0);
	let contentW = 0;
	let gapAbove = $state(0);
	let gapBelow = $state(0);
	let plotZoom = $state(1);
	let plotShift = $state(0);

	/**
	 * Where the gaps are measured: above the plots from the subtitle's baseline (it is trimmed there,
	 * text-box in the CSS), below them to the buttons' outline, their visible edge.
	 */
	function textInsets(): { subBelowBaseline: number; cueCapInset: number } {
		return { subBelowBaseline: 0, cueCapInset: 0 };
	}

	const homeStories = homeStoryIds.map((id) => storyPoints(id));

	let svhProbe: HTMLDivElement | undefined;
	function screenHeight(): number {
		if (typeof CSS === 'undefined' || !CSS.supports('height', '100svh')) return window.innerHeight;
		if (!svhProbe) {
			svhProbe = document.createElement('div');
			svhProbe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
			document.body.appendChild(svhProbe);
		}
		return svhProbe.getBoundingClientRect().height || window.innerHeight;
	}

	function layoutPlots() {
		if (!hero || !subEl || !cueEl || !plotsEl) return;
		const vw = window.innerWidth;
		// The screen's height with the browser's toolbars showing (100svh): it stays the same while a phone's
		// toolbar collapses or reappears during a swipe, so the plots do not resize as the page is moved.
		const vh = screenHeight();
		const heroCs = getComputedStyle(hero);
		const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
		const content = hero.clientWidth - parseFloat(heroCs.paddingLeft) - parseFloat(heroCs.paddingRight);
		const colGap = parseFloat(getComputedStyle(plotsEl).getPropertyValue('--gap')) || 0;
		contentW = content;
		const foot = cueEl.parentElement!;
		// The space above and below the plots (--space-plot, app.css: a fixed length).
		const plotGapCss = getComputedStyle(hero).getPropertyValue('--space-plot').trim();
		const gap = parseFloat(plotGapCss) * (plotGapCss.endsWith('rem') ? rem : 1);
		const { subBelowBaseline, cueCapInset } = textInsets();

		// Everything in the hero except the plots, their two gaps and the title (none of it depends on the
		// plots); the title's height is taken from titleEnvelope() below, so the room never grows back as
		// the screen narrows, nor shrinks as it widens.
		const titleNow = (subEl.parentElement!.querySelector('h1') as HTMLElement).getBoundingClientRect().height;
		// The subtitle likewise: budgeted at its full size (it is one line wherever it grows; a wrapped
		// subtitle, on phones, is already taller).
		const subNow = subEl.getBoundingClientRect().height;
		const subRoom = Math.max(subNow, subEnvelope(rem));
		// Where the subtitle rests (it may be partway through rising in, during the intro).
		const subLift = new DOMMatrix(getComputedStyle(subEl).transform === 'none' ? undefined : getComputedStyle(subEl).transform).m42;
		const head =
			subEl.getBoundingClientRect().bottom - subLift - hero.getBoundingClientRect().top - subBelowBaseline - titleNow - subNow + subRoom;
		// From the top of the cue's capitals to the bottom of the hero.
		const tail = foot.getBoundingClientRect().height - cueCapInset;
		// No room is kept for the floating navigator, on any screen: on the homepage it waits for a short
		// scroll (PageNav), so the first screen is the hero alone, down to the buttons. One room for every
		// width, so the plots never shrink as the window widens.
		const room = vh - head - titleEnvelope(vw, rem) - tail - 2 * gap;

		// Every size here changes in one direction with the screen: as it narrows the plots only shrink
		// (or hold), as it widens they only grow, and likewise with its height; and continuously.
		const one = Math.min(content, 36 * rem);
		const third = (Math.min(content, 84 * rem) - 2 * colGap) / 3;
		const oneMost = tallestIn(one, [homeStories[0]]);
		const threeMost = tallestIn(third, homeStories);
		// A plot is as tall as its column allows, up to the site-wide ceiling (plotCeiling), the same rule as
		// the week pages' plot, and it also fits the first screen, on every width; a window too short for
		// three quarters of that height (PLOT_FLOOR) scrolls instead of shrinking the plot further.
		// The first screen ends at the buttons: the space below them (the foot's padding) may sit past the
		// bottom edge, so the plot gets that height instead of empty space. One rule for every width.
		const fitRoom = room + parseFloat(getComputedStyle(foot).paddingBottom);
		// The glide down to the details after the intro is for full-width layouts; on phones the first
		// screen already ends at the cue.
		phoneLayout = one < 36 * rem;
		const sized = (cap: number) => fitPlot(cap, fitRoom, touchScreen());
		// Three plots, then two, then one, chosen by the width alone (the height only sizes them, so a short
		// window never flips between three and one). Fewer plots are never drawn taller than the site-wide
		// ceiling (plotCeiling: the height of three plots at the switch to two). Each layout stays while its
		// plots would be as tall as the next one's; once they would be shorter, the next takes over. At each
		// switch the heights are equal and they never grow as the screen narrows, so the size passes
		// through without a jump or a reversal.
		const ceiling = plotCeiling(rem);
		const two = (Math.min(content, (2 / 3) * 84 * rem) - colGap) / 2;
		const twoMost = tallestIn(two, homeStories.slice(0, 2));
		const threeCap = threeMost;
		const twoCap = Math.min(twoMost, ceiling);
		const oneCap = Math.min(oneMost, ceiling);
		count = threeCap >= twoCap - 0.5 ? 3 : twoCap >= oneCap - 0.5 ? 2 : 1;
		const h = Math.max(1, sized(count === 3 ? threeCap : count === 2 ? twoCap : oneCap));
		colW = count === 3 ? third : count === 2 ? two : one;
		gapAbove = gap - subBelowBaseline;
		gapBelow = gap - cueCapInset;
		heightTo(h);
	}

	// When the plots' height changes by more than a few pixels at once (one plot replacing three, the
	// title gaining a line), it eases to the new height instead of snapping; small steps (a window being
	// dragged) follow exactly. Each frame re-fits the drawing to its current box, so it always fits, and
	// everything below glides with it.
	const EASE_MS = 220;
	let easing: { from: number; to: number; start: number; raf: number } | null = null;

	/**
	 * The space between the drawings: fixed (4rem, as between the staff columns), like all the site's
	 * spacing; the plots themselves are what grow and shrink. Only if the screen is too narrow for that much
	 * does it take what is left.
	 */
	const PLOT_GAP_REM = 4;

	/** Fit the drawings to their boxes at the current tilt: dragging a plot tilts it, and at another tilt the
	 *  drawing reaches higher or lower over its turn, so its zoom and shift are refitted (it stays inside its
	 *  box, and the space around it stays the page's own). */
	function fitTilt(h: number) {
		const fitted = fit(colW, h, homeStories.slice(0, count), PITCH + Math.min(MAX_PITCH, Math.max(-MAX_PITCH, dragPitch)));
		plotZoom = fitted.zoom;
		plotShift = fitted.shift;
	}
	$effect(() => {
		void dragPitch;
		untrack(() => {
			if (plotH && colW) fitTilt(plotH);
		});
	});

	function showHeight(h: number) {
		plotH = h;
		const stories = homeStories.slice(0, count);
		const fitted = fit(colW, h, stories);
		fitTilt(h);
		// What the drawings cover across their canvases at rest; the canvases may overlap (they are
		// transparent), so each one is placed to leave exactly the chosen space between neighbouring drawings.
		const e = turnExtent({ stories, size: { w: colW, h }, zoom: fitted.zoom });
		const drawn = e.right - e.left;
		const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
		const gap = count > 1 ? Math.min(PLOT_GAP_REM * rem, (contentW - count * drawn) / (count - 1)) : 0;
		plotStep = gap - (colW - drawn);
	}

	function heightTo(h: number) {
		if (easing) {
			easing.to = h;
			return;
		}
		if (!plotH || Math.abs(h - plotH) <= 8 || prefersReducedMotion()) {
			showHeight(h);
			return;
		}
		easing = { from: plotH, to: h, start: performance.now(), raf: 0 };
		const step = (now: number) => {
			if (!easing) return;
			const t = Math.min(1, (now - easing.start) / EASE_MS);
			showHeight(easing.from + (easing.to - easing.from) * easeInOutCubic(t));
			if (t < 1) easing.raf = requestAnimationFrame(step);
			else easing = null;
		};
		easing.raf = requestAnimationFrame(step);
	}

	// The title gains a line as the screen narrows (see its CSS); otherwise it shrinks. For the plots'
	// room it counts as its tallest at this width or any wider one, so its shrinking never hands room back
	// to the plots (they would grow as the screen narrows), and over the last stretch of width before
	// each wrap that height already rises toward the new line's, so the line never takes it all at once.
	// The title's CSS: size f(w) = min(max(4.6vw, 2.2rem + 1.5vw), 3.9rem, 43.75rem / 11.25), line height
	// 1.15, at most 71% of the width (and 700px) per line; its longest line at each stage (one line, two)
	// is measured.
	const WRAP_AHEAD = 140;
	let titleModel: { ems: number[]; wraps: number[] } | null = null;
	// The title on one line spans at most the reading column (--measure, 43.75rem = 700px): its size stops
	// where that line would reach 700px (--title-ems, app.css: its length in ems in the title font, with a
	// hair of room).
	const TITLE_LINE = 'Mechanistic Interpretability';
	const MEASURE = 43.75;
	function titleEms() {
		return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--title-ems')) || 13;
	}
	function titleSize(w: number, rem: number) {
		return Math.min(Math.max(0.046 * w, 2.2 * rem + 0.015 * w), 3.9 * rem, (MEASURE / titleEms()) * rem);
	}
	function titleStages(rem: number): { ems: number[]; wraps: number[] } {
		if (titleModel) return titleModel;
		// Measured in the page itself, in the title's own font, weight and tracking (its optical size follows
		// the size, so at a typical title size, 60px).
		const probe = document.createElement('span');
		probe.style.cssText =
			'position:absolute;visibility:hidden;white-space:nowrap;font-family:var(--font-title);font-weight:var(--title-weight);font-size:60px;letter-spacing:-0.01em';
		document.body.append(probe);
		const em = (t: string) => {
			probe.textContent = t;
			return probe.getBoundingClientRect().width / 60;
		};
		const ems = [em(TITLE_LINE), em('Interpretability')];
		// The width at which each stage's longest line stops fitting (found by halving).
		const wraps = ems.slice(0, -1).map((e) => {
			let lo = 100;
			let hi = 6000;
			for (let i = 0; i < 30; i++) {
				const mid = (lo + hi) / 2;
				if (e * titleSize(mid, rem) <= Math.min(0.71 * mid, MEASURE * rem)) hi = mid;
				else lo = mid;
			}
			return hi;
		});
		probe.remove();
		const model = { ems, wraps };
		const family = getComputedStyle(document.documentElement).getPropertyValue('--font-title');
		if (document.fonts.check(`600 1em ${family}`)) titleModel = model;
		return model;
	}
	/** The title's height at width w, rising smoothly to the next line's over the stretch before a wrap. */
	function titleHeightAt(w: number, rem: number): number {
		const { wraps } = titleStages(rem);
		const lines = 1 + wraps.filter((x) => w < x).length;
		const next = wraps.find((x) => x <= w && w < x + WRAP_AHEAD);
		let extra = 0;
		if (next !== undefined) {
			const t = (next + WRAP_AHEAD - w) / WRAP_AHEAD;
			extra = 1.15 * titleSize(next, rem) * t * t * (3 - 2 * t);
		}
		return lines * 1.15 * titleSize(w, rem) + extra;
	}
	/** The tallest the title gets at this width or any wider one. Sampled at every whole pixel (a fixed
	 * grid, so the samples do not shift as the window is dragged), to where the title stops growing. */
	function titleEnvelope(w: number, rem: number): number {
		let most = titleHeightAt(w, rem);
		const end = Math.max(...titleStages(rem).wraps.map((x) => x + WRAP_AHEAD), (3.9 * rem) / 0.046);
		for (let x = Math.floor(w) + 1; x <= end; x++) most = Math.max(most, titleHeightAt(x, rem));
		return most;
	}

	/** The subtitle's height on one line at its widest-screen size (1.2rem): its line's half-leading and
	 * ascent, as it is trimmed to the baseline. It grows with the screen up to that size, so the room
	 * budgets for it at full size and never shrinks as the screen widens. */
	function subEnvelope(rem: number): number {
		const ctx = document.createElement('canvas').getContext('2d')!;
		ctx.font = `400 100px ${getComputedStyle(subEl!).fontFamily}`;
		const m = ctx.measureText('Stanford University');
		const ascent = m.fontBoundingBoxAscent / 100;
		const descent = m.fontBoundingBoxDescent / 100;
		return ((1.4 - ascent - descent) / 2 + ascent) * 1.2 * rem;
	}

	/** Lay out again after a change that moves text (fonts in, the view switching the subtitle). */
	async function relayout() {
		await tick();
		layoutPlots();
	}

	onMount(() => {
		layoutPlots();
		// Resizing lays out in the same frame, before it paints.
		window.addEventListener('resize', layoutPlots);
		document.fonts.ready.then(layoutPlots);
		return () => {
			window.removeEventListener('resize', layoutPlots);
			if (easing) cancelAnimationFrame(easing.raf);
			svhProbe?.remove();
			svhProbe = undefined;
		};
	});

	$effect(() => {
		void viewState.current;
		relayout();
	});

	// A tap that skips the intro can be followed by a click on the freshly shown cue; ignore it briefly.
	let cueArmed = $state(false);
	/** The hero buttons' intro state (styled below). */
	const cueClass = $derived(
		['cue', started && revealed && 'fade', started && !revealed && 'pending', (started || revealed) && !cueArmed && 'unarmed'].filter(Boolean).join(' ')
	);
	$effect(() => {
		if (!revealed) {
			cueArmed = false;
			return;
		}
		const t = setTimeout(() => (cueArmed = true), 450);
		return () => clearTimeout(t);
	});

	// While the intro plays, hold the page still; any input fast-forwards it.
	$effect(() => {
		if (!started || revealed) return;
		const root = document.documentElement;
		const prev = root.style.overflow;
		root.style.overflow = 'hidden';
		const skip = () => intro.skip();
		const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
		for (const e of events) window.addEventListener(e, skip, { passive: true });
		return () => {
			root.style.overflow = prev;
			for (const e of events) window.removeEventListener(e, skip);
		};
	});
</script>

<section class="hero" bind:this={hero} aria-labelledby="course-title">
	<header class="head">
		<div class="mark" style={detailsRise}>
			<img src={stanfordLogo} alt="Stanford" width="44" height="44" class="su" />
			<span class="times" aria-hidden="true">&times;</span>
			<img src={goodfireLogo} alt="Goodfire" width="31" height="40" class="gf" />
		</div>
		<p class="code caps" style={detailsRise} aria-hidden="true">CS 221M</p>
		<h1 id="course-title" style={titleRise}>
			<span class="visually-hidden">CS 221M: </span>
			<span class="line">Mechanistic</span>
			<span class="line">Interpretability</span>
		</h1>
		<p class="sub" bind:this={subEl} style={detailsRise}>Stanford University{viewState.current === 'enrolled' ? ', Spring 2026' : ''}</p>
	</header>

	<div
		class="plots"
		bind:this={plotsEl}
		style:height={plotH ? `${plotH}px` : undefined}
		style:margin-top={plotH ? `${gapAbove}px` : undefined}
		style:margin-bottom={plotH ? `${gapBelow}px` : undefined}
		class:single={count === 1}
		class:double={count === 2}
		class:dragging
		role="presentation"
		onpointerdown={onDragDown}
		onpointermove={onDragMove}
		onpointerup={onDragEnd}
		onpointercancel={onDragEnd}
		onlostpointercapture={onDragEnd}
	>
		{#each homeStoryIds.slice(0, count) as id, i (id)}
			<div class="cell" aria-hidden="true" style:flex={colW ? 'none' : undefined} style:width={colW ? `${colW}px` : undefined} style:margin-left={i && colW ? `${plotStep}px` : undefined}>
				<Trajectory storyIds={[id]} {draw} {yaw} {pitch} gradients={[gradients[i]]} idle={!dragging}
				zoom={plotZoom} shiftY={plotShift} width={colW || undefined} height={plotH || undefined} />
			</div>
		{/each}
		<!-- What the plots show (Amir's wording), just under them while the pointer is over them. -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<p class="caption" onpointerdown={(e) => e.stopPropagation()}>
			Adapted from Goodfire’s <a href="https://www.goodfire.com/research/stories-in-space" target="_blank" rel="noopener"
				>work on story trajectories</a
			>, {count === 1 ? 'this plot shows' : 'each plot shows'} the activations of a language model as it reads a short story.
		</p>
	</div>

	<div class="foot">
		<!-- Always laid out so the plots do not shift when the cue appears after the intro. One button, Begin,
		     which starts the course (Rhea: a Details button to scroll down was one too many). -->
		<PillLink bind:el={cueEl} class={cueClass} href={href('/week/1')} tabindex={started && !revealed ? -1 : 0}>Begin</PillLink>
	</div>
</section>

<style>
	.hero {
		/* Spacing: --space-plot (app.css) above and below the plots, 1rem before the course overview button. */
		/* As tall as its content: layoutPlots() sizes the plots so that is one screen where it can be,
		   less where they cannot fill it (more of the page shows), more on very short screens (it
		   scrolls). Nothing in it can overflow. */
		display: flex;
		flex-direction: column;
		align-items: center;
		/* Always clear the top bar (top 1.25rem + the 4rem logo) with room to spare. */
		/* A little closer to the top bar than a subpage title ("Week 5") sits. */
		padding: calc(var(--page-top) - 0.75rem) 1rem 0;
		overflow: hidden;
	}

	.head {
		text-align: center;
		max-width: 100%;
	}

	.mark {
		/* The logos stay at their full size on every screen; the Goodfire mark in proportion to the seal. */
		--seal: 2.6rem;
		--gf: calc(var(--seal) * 0.85);
		/* Three columns, the outer two equal, so the × sits exactly on the page's center line whatever the
		   two logos' widths (inline-flex centered the group, which put the × off center). */
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 0.7rem;
		margin-bottom: 1.25rem;
	}
	.mark .su {
		justify-self: end;
	}
	.mark .gf {
		justify-self: start;
	}

	.mark img {
		display: block;
		height: var(--seal);
		width: auto;
	}

	/* The seal PNG carries ~7.3% transparent padding on each side; the Goodfire PNG has almost none.
	   Pull the seal's right edge in so the ink-to-times gap matches the other side. */
	.mark .su {
		margin-right: calc(var(--seal) * -0.073);
	}

	.mark .gf {
		height: var(--gf);
	}

	/* In the label font, like "CS 221M" just below it. */
	.times {
		font-family: var(--font-label);
		font-weight: var(--label-regular);
		font-size: 1.1rem;
		color: var(--muted);
	}

	/* The course code: a small capitals label in the label font above the title (Chris's canvas), moving
	   with it. */
	.code {
		margin: 0 0 0.5rem;
		/* Chris's canvas: 18px. */
		font-size: 1.125rem;
		line-height: 1.2;
		color: var(--ink);
	}

	/* The title has one continuous size, so it never jumps in size; as the screen narrows its words move
	   to the next line instead (breaks only between its words):
	   - wide screens: 4.6% of the width up to 3.9rem, one line (--title-ems long, at most 700px), never wider
	     than the 700px reading column;
	   - it never gets smaller than 2.2rem + 1.5vw (41px on a phone) and never spans more than 71% of the
	     width, so instead of shrinking further it wraps: "Mechanistic" / "Interpretability",
	     below about 695px. */
	h1 {
		font-size: min(var(--heading-curve), calc(var(--measure) / var(--title-ems)));
		letter-spacing: -0.01em;
		max-width: min(71vw, var(--measure));
		margin-inline: auto;
		text-wrap: balance;
	}

	/* Lines break only between "Mechanistic" and "Interpretability". */
	h1 .line {
		white-space: nowrap;
	}

	.sub {
		margin: 0.75rem 0 0;
		font-family: var(--font-body);
		/* A step heavier than body text, as on Chris's canvas: small text reads too light at 300. */
		font-weight: var(--ui-weight);
		/* Along the shared heading curve from 1.2rem on wide screens, down to 1.03rem. */
		font-size: max(1.03rem, calc(var(--heading-curve) * 1.2 / 3.9));
		line-height: 1.4;
		text-wrap: balance;
		color: var(--cardinal);
		/* Trimmed to the baseline, so the gap below is measured from the letters. */
		text-box: trim-end cap alphabetic;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	.plots {
		/* The columns the plots are sized for are this far apart (fixed, as the space between them). */
		--gap: 4rem;
		flex: none;
		width: 100%;
		max-width: 84rem;
		/* The plots sit in a centered row; their widths and the space between them are set by the script
		   (--gap only sets the columns they are sized for). Before it runs they share the row equally. */
		display: flex;
		justify-content: center;
		/* Height and the space above and below are set by layoutPlots(); these hold until it runs. */
		height: clamp(12rem, 40vh, 30rem);
		margin-block: var(--space-plot);
	}

	.plots {
		cursor: grab;
		touch-action: pan-y;
		user-select: none;
		-webkit-user-select: none;
	}

	.plots.dragging {
		cursor: grabbing;
	}

	/* As the week pages' caption (the footer's 0.8rem, the quieter ink), along the plots' foot (only their
	   floor's faint grid is there, and Begin sits close below), so nothing moves when it shows; on a band
	   of the page's white with no edges (it eases in from clear over 2rem above the text and 4rem at each
	   side), so a path that runs under it fades out short of the words; shown while the pointer is over the plots, or its link has focus. Phones, which
	   cannot point, have the footer's credit. */
	.plots {
		position: relative;
	}
	.caption {
		position: absolute;
		bottom: 0;
		left: 50%;
		translate: -50% 0;
		width: min(calc(var(--measure) + 8rem), 100%);
		margin: 0;
		padding: 2rem 4rem 0.25rem;
		background: #fff;
		/* Eased, not straight, ramps, so the band's edge is never seen. */
		-webkit-mask-image:
			linear-gradient(to bottom, transparent, rgb(0 0 0 / 0.15) 0.75rem, rgb(0 0 0 / 0.6) 1.4rem, #000 2rem),
			linear-gradient(to right, transparent, rgb(0 0 0 / 0.6) 2.5rem, #000 4rem, #000 calc(100% - 4rem), rgb(0 0 0 / 0.6) calc(100% - 2.5rem), transparent);
		-webkit-mask-composite: source-in;
		mask-image:
			linear-gradient(to bottom, transparent, rgb(0 0 0 / 0.15) 0.75rem, rgb(0 0 0 / 0.6) 1.4rem, #000 2rem),
			linear-gradient(to right, transparent, rgb(0 0 0 / 0.6) 2.5rem, #000 4rem, #000 calc(100% - 4rem), rgb(0 0 0 / 0.6) calc(100% - 2.5rem), transparent);
		mask-composite: intersect;
		font-size: 0.8rem;
		line-height: 1.5;
		color: var(--ink-soft);
		text-align: center;
		text-wrap: balance;
		cursor: auto;
		opacity: 0;
		pointer-events: none;
		transition: opacity 300ms ease;
	}
	.caption a:not(:hover, :focus-visible) {
		color: inherit;
	}
	@media (hover: hover) {
		.plots:not(.dragging):hover .caption,
		.caption:focus-within {
			opacity: 1;
			pointer-events: auto;
		}
	}
	@media (hover: none) {
		.caption {
			display: none;
		}
	}

	/* Two plots: two of the three columns' width (2/3 of 84rem). */
	.plots.double {
		max-width: 56rem;
	}

	.plots.single {
		max-width: 36rem;
	}

	.cell {
		flex: 1 1 0;
		position: relative;
		min-width: 0;
		min-height: 0;
	}

	.foot {
		flex: 0 0 auto;
		/* Keep the overview action close to Begin. */
		padding-bottom: 1rem;
		display: grid;
		grid-template-columns: max-content;
		justify-content: center;
		gap: 0.75rem;
	}

	/* The look comes from .btn-primary / .btn-secondary (app.css); here only the intro's timing. */
	.foot :global(.cue.unarmed) {
		pointer-events: none;
	}

	/* Before the app starts on a fresh load, the text waits for the plots (rise(), above). */
	:global(html[data-intro='playing']) .head > * {
		opacity: 0;
	}

	.foot :global(.cue.pending),
	:global(html[data-intro='playing']) .foot :global(.cue) {
		visibility: hidden;
	}

	/* The pair fades up together, as one row (the reference staggers only a list that runs downward):
	   8px, with a long soft finish. */
	.foot :global(.cue.fade) {
		animation: fade-in 700ms cubic-bezier(0.33, 1, 0.68, 1) both;
	}

	@keyframes fade-in {
		from {
			opacity: 0;
			transform: translateY(0.5rem);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.foot :global(.cue.fade) {
			animation: none;
		}
	}
</style>
