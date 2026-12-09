<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import Trajectory from '#lib/trajectory/Trajectory.svelte';
	import { animate } from '../trajectory/animate';
	import { pathGradients } from '../trajectory/palette';
	import { courseStoryId } from '../course';
	import { fitTurn, plotCeiling, storyPoints, tallestIn } from '../trajectory/scene';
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
	/**
	 * The plot's height: the same rule as a single plot on the homepage, as tall as its width allows, up to
	 * the site-wide ceiling (plotCeiling). Short screens scroll; it does not shrink with the height.
	 */
	const stageH = $derived.by(() => {
		void fontsIn;
		if (!stageW) return 0;
		const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
		return Math.min(tallestIn(stageW, courseStory), plotCeiling(rem));
	});
	const fitted = $derived.by(() => {
		void fontsIn;
		return stageW && stageH ? fitTurn(stageW, stageH, courseStory) : { zoom: 1, shift: 0 };
	});
	onMount(() => {
		document.fonts?.ready.then(() => fontsIn++);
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
	afterNavigate(({ type }) => play(type === 'popstate'));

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

	<div
		class="stage"
		class:dragging
		bind:clientWidth={stageW}
		style:height={stageH ? `${stageH}px` : undefined}
		aria-hidden="true"
		onpointerdown={onDragDown}
		onpointermove={onDragMove}
		onpointerup={onDragEnd}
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
			zoom={fitted.zoom}
			shiftY={fitted.shift}
		/>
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
	.stage {
		--stage-w: min(var(--content), 100cqw - 2 * var(--gutter));
		width: var(--stage-w);
		height: min(23rem, var(--stage-w));
		/* The same spacing as around the homepage plots (--space-plot, app.css). */
		margin: var(--space-plot) auto;
		cursor: grab;
		touch-action: pan-y;
		user-select: none;
		-webkit-user-select: none;
	}

	.stage.dragging {
		cursor: grabbing;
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
