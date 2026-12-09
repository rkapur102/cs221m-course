<script lang="ts">
	import { onDestroy } from 'svelte';
	import { goto } from '$app/navigation';
	import Trajectory from '../trajectory/Trajectory.svelte';
	import { animate, prefersReducedMotion } from '../trajectory/animate';
	import { pathGradients } from '../trajectory/palette';
	import { href, sitePath } from '../paths';

	let { storyId }: { storyId: string } = $props();

	const SPIN_MS = 450;
	let yaw = $state(0);
	let spinning = false;
	const ctrl = new AbortController();

	/** Hover redraws the path, as the Back and Next arrows do (same duration). */
	const TRACE_MS = 450;
	let draw = $state(1);
	let traceCtrl: AbortController | undefined;
	function trace() {
		if (spinning) return;
		traceCtrl?.abort();
		traceCtrl = new AbortController();
		draw = 0;
		animate(TRACE_MS, (t) => (draw = t), { signal: traceCtrl.signal });
	}

	onDestroy(() => {
		ctrl.abort();
		traceCtrl?.abort();
	});

	/** Go home; on the homepage itself, reload it so the intro plays again. */
	function home() {
		spinning = false;
		if (sitePath(location.pathname) === '/') {
			// Drop any #section so the reload starts at the top with the intro.
			if (location.hash) history.replaceState(history.state, '', href('/'));
			location.reload();
		} else {
			goto(href('/'));
		}
	}

	async function onclick(e: MouseEvent) {
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
		e.preventDefault();
		if (spinning) return;
		if (prefersReducedMotion()) {
			home();
			return;
		}
		spinning = true;
		await animate(SPIN_MS, (t) => (yaw = t * Math.PI * 2), { signal: ctrl.signal });
		if (ctrl.signal.aborted) return;
		home();
	}
</script>

<a class="logo" data-tap href={href('/')} aria-label="CS 221M home" {onclick} onmouseenter={trace} onfocus={trace}>
	<Trajectory
		storyIds={[storyId]}
		{draw}
		centerDrawn
		fitCircle={0.36}
		{yaw}
		simplify={3}
		showCloud={false}
		showLabels={false}
		gradients={[pathGradients[0]]}
		lineScale={1.1}
	/>
</a>

<style>
	.logo {
		display: block;
		width: 4rem;
		height: 4rem;
		flex: none;
	}

	/* The same soft highlight the Back and Next arrows get on hover (app.css --soft-fill), so it reads as
	   a button. */
	.logo {
		position: relative;
		isolation: isolate;
		border-radius: 999px;
	}

	.logo::before {
		content: '';
		position: absolute;
		/* A little wider than the control, so the soft edge has room to fade. */
		inset: -0.3rem;
		z-index: -1;
		border-radius: inherit;
		background: var(--soft-fill);
		opacity: 0;
		transition: opacity 150ms ease;
	}

	/* Hover with a mouse; on phones a tap lights it and it fades out just after (tap.ts). */
	@media (hover: hover) {
		.logo:hover::before {
			opacity: 1;
		}
	}
	.logo:global(.tapped)::before {
		opacity: 1;
	}

	.logo:focus-visible {
		outline: 2px solid var(--cardinal);
		outline-offset: 4px;
		border-radius: 0.4rem;
	}
</style>
