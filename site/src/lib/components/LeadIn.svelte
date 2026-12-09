<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import Trajectory from '#lib/trajectory/Trajectory.svelte';
	import { animate } from '../trajectory/animate';
	import { pathGradients } from '../trajectory/palette';
	import { courseStoryId, weeks } from '../course';
	import { href } from '../paths';
	import { fitPlot, fitTurn, plotCeiling, storyPoints, tallestIn, PITCH } from '../trajectory/scene';
	import { screenHeight, touchScreen } from '../screen';
	import weekClusters from '../trajectory/week-clusters.json';
	import TopBar from './TopBar.svelte';
	import Prose from './Prose.svelte';
	import SiteFooter from './SiteFooter.svelte';

	let {
		storyId,
		html,
		header,
		footer,
		progress,
		markerLabel,
		markerColor,
		markerRing
	}: {
		/** Story for the top-bar logo. */
		storyId: string;
		html: string;
		header: Snippet;
		/** Rendered after the essay, e.g. a call to action. */
		footer?: Snippet;
		/** How much of the course path to draw, 0..1. */
		progress: number;
		markerLabel: string;
		markerColor?: string;
		markerRing?: string;
	} = $props();

	/**
	 * Fit the plot to its box over a whole turn, the same way as the homepage: it fills the box's height
	 * exactly, so the space above and below it is the page's spacing alone. Refit once the label font is
	 * in (the Start/End labels count toward what the plot covers).
	 */
	const courseStory = [storyPoints(courseStoryId)];
	let stageW = $state(0);
	let fontsIn = $state(0);
	/** The room from the plot's top to the bottom of the first screen, less the space below the plot. */
	let room = $state(Infinity);
	let stageEl: HTMLDivElement | undefined = $state();
	function measureRoom() {
		if (!stageEl) return;
		const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
		const top = stageEl.getBoundingClientRect().top + window.scrollY;
		room = screenHeight() - top - 2 * rem; // --space-plot below it
	}
	/**
	 * The plot's height: the same rule as the homepage's plots (fitPlot): as tall as its width allows, up
	 * to the site-wide ceiling (plotCeiling), shrunk to fit the first screen on a short one, but never
	 * below three quarters of that full size; shorter screens scroll.
	 */
	const stageH = $derived.by(() => {
		void fontsIn;
		if (!stageW) return 0;
		const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
		return fitPlot(Math.min(tallestIn(stageW, courseStory, true), plotCeiling(rem)), room, touchScreen());
	});
	// Week markers on the course path: a small dot at each other week's point along it (progressFor: week
	// n at n/6), drawn by the plot in its own frame so they move with it; hovering one turns it red, with a halo, and shows
	// "Week n", clicking goes there. The current week is the path's own marker.
	const currentWeek = $derived(Math.round(progress * (weeks.length + 1)));
	// The closing page sits at the path's end; Start, the path's beginning, goes home, where the course starts.
	type Stop = { week: number; at: number; label: string; to: string; quiet?: boolean };
	const weekStops = $derived.by((): Stop[] => {
		const n = weeks.length + 1;
		const list: Stop[] = [{ week: 0, at: 0, label: 'Start', to: '/', quiet: true }];
		// This week's own marker: hovering it lights this week's cluster (the marker draws itself).
		if (currentWeek >= 1 && currentWeek <= weeks.length)
			list.push({ week: currentWeek, at: currentWeek / n, label: `Week ${currentWeek}`, to: '', quiet: true });
		weeks.forEach((_, k) => {
			if (k + 1 !== currentWeek) list.push({ week: k + 1, at: (k + 1) / n, label: `Week ${k + 1}`, to: `/week/${k + 1}` });
		});
		if (currentWeek !== n) list.push({ week: n, at: 1, label: 'Closing', to: '/closing' });
		return list;
	});
	/** The dots appear when the plot has drawn, with the essay, and then breathe (Trajectory pulseAt). */
	let pulseAt = $state<number | undefined>(undefined);
	$effect(() => {
		if (done) pulseAt = performance.now();
		else {
			pulseAt = undefined;
			// Not drawn yet: nothing to hover or click.
			stopPoints = [];
			hoverStop = -1;
		}
	});
	let hoverStop = $state(-1);
	/** Eric Bigelow's idea: hovering a week's dot (or this week's own marker) lights up that week's cluster of
	 *  the cloud (site/scripts/week-clusters.py: the dots around its stretch of the path that share its most
	 *  common story theme); at rest the whole cloud shows. */
	const litDots = $derived(
		hoverStop >= 0
			? (weekClusters as Record<string, { theme: string; dots: number[] }>)[String(weekStops[hoverStop]?.week)]?.dots
			: undefined
	);
	/** Where the dots sit on screen, as of the last frame (for hit-testing; not reactive). */
	let stopPoints: { x: number; y: number; r: number }[] = [];
	let downAt: { x: number; y: number } | null = null;
	function stopAt(e: PointerEvent) {
		const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
		const x = e.clientX - box.left;
		const y = e.clientY - box.top;
		return stopPoints.findIndex((p) => (p.x - x) ** 2 + (p.y - y) ** 2 <= p.r * p.r);
	}
	function onStageMove(e: PointerEvent) {
		if (e.pointerType !== 'touch' && !dragStart) hoverStop = stopAt(e);
		onDragMove(e);
	}
	function onStageDown(e: PointerEvent) {
		downAt = { x: e.clientX, y: e.clientY };
		onDragDown(e);
	}
	function onStageUp(e: PointerEvent) {
		const k = stopAt(e);
		const still = downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < 5;
		onDragEnd(e);
		downAt = null;
		if (still && k >= 0 && weekStops[k].to) goto(href(weekStops[k].to));
	}

	const fitted = $derived.by(() => {
		void fontsIn;
		// Refitted at the current tilt (dragging tilts the plot), so the drawing always stays inside its box.
		return stageW && stageH ? fitTurn(stageW, stageH, courseStory, PITCH + Math.min(MAX_PITCH, Math.max(-MAX_PITCH, dragPitch)), true) : { zoom: 1, shift: 0 };
	});
	onMount(() => {
		document.fonts?.ready.then(() => {
			fontsIn++;
			measureRoom();
		});
		// The header above the plot changes height with the window, the fonts and the week shown.
		const header = stageEl?.parentElement?.previousElementSibling;
		const ro = new ResizeObserver(() => measureRoom());
		if (header) ro.observe(header);
		window.addEventListener('resize', measureRoom);
		measureRoom();
		return () => {
			ro.disconnect();
			window.removeEventListener('resize', measureRoom);
		};
	});

	const DRAW_MS = 2000;
	let draw = $state(0);
	let done = $state(false);
	let controller: AbortController | undefined;
	let instant = $state(false);

	/** Drag to rotate, matching the homepage plots: horizontal turns, vertical tilts (mouse and pen). */
	const DRAG_YAW = 0.008;
	const DRAG_PITCH = 0.006;
	const MAX_PITCH = 0.6;
	let dragYaw = $state(0);
	let dragPitch = $state(0);
	let dragging = $state(false);
	let dragStart: { x: number; y: number; yaw: number; pitch: number; id: number } | null = null;

	function onDragDown(e: PointerEvent) {
		if (e.pointerType === 'mouse' && e.button !== 0) return;
		dragStart = { x: e.clientX, y: e.clientY, yaw: dragYaw, pitch: dragPitch, id: e.pointerId };
		dragging = true;
		(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
	}

	function onDragMove(e: PointerEvent) {
		if (!dragStart || e.pointerId !== dragStart.id) return;
		dragYaw = dragStart.yaw + (e.clientX - dragStart.x) * DRAG_YAW;
		// Touch keeps vertical swipes for scrolling, so only mouse and pen tilt the view.
		if (e.pointerType !== 'touch') {
			const next = dragStart.pitch + (e.clientY - dragStart.y) * DRAG_PITCH;
			dragPitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, next));
		}
	}

	function onDragEnd(e: PointerEvent) {
		if (!dragStart || e.pointerId !== dragStart.id) return;
		dragStart = null;
		dragging = false;
	}

	function skip() {
		controller?.abort();
	}

	/** Restart the draw-in; browser Back/Forward shows the essay at once. */
	function play(returning: boolean) {
		controller?.abort();
		const c = new AbortController();
		controller = c;
		draw = 0;
		done = false;
		instant = returning;
		if (returning) c.abort();
		animate(DRAW_MS, (t) => (draw = t), { signal: c.signal }).then(() => {
			if (controller === c) done = true;
		});
	}

	// Reset synchronously when the story changes, so a reused instance never renders the new
	// story with the old finished state.
	$effect.pre(() => {
		void storyId;
		void progress;
		controller?.abort();
		draw = 0;
		done = false;
		dragYaw = 0;
		dragPitch = 0;
		dragStart = null;
		dragging = false;
	});

	// Runs on first load and after every navigation, including week to week where the
	// component instance is reused.
	// A reload that lands partway down the page (the browser keeps the reader's place) shows it at once too,
	// as Back does: the reader is past the plot, and the hidden essay would leave the screen blank.
	afterNavigate(({ type }) => play(type === 'popstate' || window.scrollY > 0));

	onMount(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.metaKey || e.ctrlKey || e.altKey) return;
			skip();
		};
		const onAny = () => skip();
		window.addEventListener('keydown', onKey);
		window.addEventListener('wheel', onAny, { passive: true });
		window.addEventListener('touchstart', onAny, { passive: true });
		window.addEventListener('pointerdown', onAny, { passive: true });
		return () => {
			controller?.abort();
			window.removeEventListener('keydown', onKey);
			window.removeEventListener('wheel', onAny);
			window.removeEventListener('touchstart', onAny);
			window.removeEventListener('pointerdown', onAny);
		};
	});
</script>

<TopBar {storyId} />

<main>
	<header>
		{@render header()}
	</header>

	<div class="stage-wrap">
		<div
			class="stage"
			class:dragging
			bind:this={stageEl}
			bind:clientWidth={stageW}
			style:height={stageH ? `${stageH}px` : undefined}
			aria-hidden="true"
			onpointerdown={onStageDown}
			onpointermove={onStageMove}
			onpointerup={onStageUp}
			onpointerleave={() => (hoverStop = -1)}
			style:cursor={weekStops[hoverStop]?.to ? 'pointer' : undefined}
			onpointercancel={onDragEnd}
			onlostpointercapture={onDragEnd}
		>
			<Trajectory
				storyIds={[courseStoryId]}
				draw={draw * progress}
				yaw={dragYaw}
				pitch={dragPitch}
				gradients={[pathGradients[0]]}
				idle={!dragging}
				ghost
				marker={{ label: markerLabel, color: markerColor, ring: markerRing }}
				stops={weekStops}
				{hoverStop}
				{pulseAt}
				lit={litDots}
				onstops={(pts: { x: number; y: number; r: number }[]) => (stopPoints = pts)}
				zoom={fitted.zoom}
				shiftY={fitted.shift}
			/>
		</div>
		<!-- The week markers as links for keyboards and screen readers (the plot draws them for the eye). -->
		<nav class="visually-hidden" aria-label="Weeks">
			{#each weekStops.filter((st) => st.to) as st (st.week)}<a href={href(st.to)}>{st.week === 0 ? 'Home' : st.label}</a>{/each}
		</nav>
	</div>

	<div class="essay" class:shown={done} class:instant>
		<Prose {html} />
		{@render footer?.()}
	</div>
</main>

<SiteFooter />

<style>
	main {
		padding: var(--page-top) 0 0;
		/* The plot's size is worked out from this width (cqw), so it follows the page smoothly. */
		container-type: inline-size;
	}

	/* The space above and below the plot is measured from the letters, as on the homepage: the header is
	   trimmed to the baseline of its last line, and the essay to the capitals of its first line, so their
	   line spacing does not add to the gap. */
	header {
		width: min(var(--content), 100% - 2 * var(--gutter));
		margin: 0 auto;
		text-align: center;
		text-box: trim-end cap alphabetic;
	}

	/* The plot's height is set in the script (the same rule as a single homepage plot); this is the
	   stand-in until it runs: about the site-wide ceiling (plotCeiling), or square on phones. */
	.stage-wrap {
		--stage-w: min(var(--content), 100cqw - 2 * var(--gutter));
		position: relative;
		width: var(--stage-w);
		/* The same spacing as around the homepage plots (--space-plot, app.css). */
		margin: var(--space-plot) auto;
	}

	.stage {
		width: 100%;
		height: min(23rem, var(--stage-w));
		cursor: grab;
		touch-action: pan-y;
		user-select: none;
		-webkit-user-select: none;
	}

	.stage.dragging {
		cursor: grabbing;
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

	.visually-hidden a:focus {
		/* Seen while tabbing through them. */
		position: fixed;
		top: 1rem;
		left: 50%;
		transform: translateX(-50%);
		clip: auto;
		width: auto;
		height: auto;
		padding: 0.4rem 0.8rem;
		background: var(--bg);
		border-radius: 999px;
		box-shadow: var(--chrome-shadow);
	}

	.essay {
		text-box: trim-start cap alphabetic;
		opacity: 0;
		transform: translateY(10px);
		transition:
			opacity 800ms ease,
			transform 800ms ease;
	}

	.essay.instant {
		transition: none;
	}

	/* A reload that lands partway down (app.html): the essay is simply there, before the app starts. */
	:global(html[data-landed]) .essay {
		opacity: 1;
		transform: none;
		transition: none;
	}

	.essay.shown {
		opacity: 1;
		transform: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.essay {
			transition: none;
		}
	}
</style>
