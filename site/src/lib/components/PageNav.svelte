<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import List from '@lucide/svelte/icons/list';
	import { neighbors, readingOrder, type PageRef } from '../sequence';
	import { contentsFor, pageOf } from '../contents';
	import { href, sitePath } from '../paths';
	import { proximity } from '../proximity';
	/** A part of a section (Office hours under Logistics) keeps its section's label dark with it. */
	const sectionOf = (el: HTMLElement) => (el.closest('.group')?.querySelector<HTMLElement>(':scope > .parent') ?? null);
	import { viewState } from '../view.svelte.ts';
	import { animate } from '../trajectory/animate';
	import ArrowGlyph from './ArrowGlyph.svelte';
	import Trajectory from '../trajectory/Trajectory.svelte';
	import { pathGradients } from '../trajectory/palette';
	import { logo } from '../logo.svelte';
	import DownGlyph from './DownGlyph.svelte';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from '../trajectory/animate';

	/**
	 * Desktop: the menu rises out of the bar, revealed upward from the bar's own outline.
	 * Phones: a bottom sheet that slides up (and back down from wherever it was dragged to).
	 */
	function reveal(node: HTMLElement) {
		if (prefersReducedMotion()) return { duration: 0 };
		if (node.classList.contains('sheet')) {
			const from = dragY;
			return {
				duration: 260,
				easing: cubicOut,
				css: (_t: number, u: number) => `transform: translateY(calc(${from * (1 - u)}px + ${u * 100}%));`
			};
		}
		// Grow the menu's height up from the bar's. (A clip would also clip the menu's shadow until the
		// animation ended; a box's own shadow is never clipped by its height, so it shows throughout.)
		const full = node.offsetHeight;
		const from = Math.min(full, node.parentElement!.querySelector<HTMLElement>('.pill')!.offsetHeight);
		return {
			duration: 220,
			easing: cubicOut,
			css: (t: number) => `height: ${from + (full - from) * t}px;`
		};
	}

	const TRACE_MS = 450;
	const path = $derived.by(() => {
		const p = sitePath(page.url.pathname);
		return p.length > 1 ? p.replace(/\/+$/, '') : p;
	});
	const nav = $derived(neighbors(path));
	const current = $derived(readingOrder().find((p) => p.href === path));
	const groups = $derived(contentsFor(viewState.current));

	/* The section in view on this page (the ids its contents items link to), marked in the contents as you
	   scroll or click: the lowest one whose top has passed a line near the top of the screen (at the very end, the
	   lowest on screen). */
	const sectionIds = $derived(
		groups
			.flatMap((g) => g.items.flatMap((i) => [i, ...(i.children ?? [])]))
			.filter((i) => pageOf(i.href) === path && i.href.includes('#'))
			.map((i) => decodeURIComponent(i.href.split('#')[1]))
	);
	let activeId: string | null = $state(null);
	// A clicked item stays marked until the reader scrolls by hand (near the end of a page the jump can stop
	// short, leaving a later section higher on screen).
	let pinned = false;
	function pick(h: string) {
		open = false;
		if (pageOf(h) !== path) return;
		activeId = decodeURIComponent(h.split('#')[1] ?? '') || null;
		pinned = true;
	}
	const unpin = () => (pinned = false);
	let spyFrame = 0;
	function spy() {
		if (pinned || spyFrame) return;
		spyFrame = requestAnimationFrame(() => {
			spyFrame = 0;
			const line = 5 * parseFloat(getComputedStyle(document.documentElement).fontSize); // near the top, where a jumped-to section lands
			const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
			// By position on the page, not menu order (guest lectures, listed last, link into the schedule).
			let found: string | null = null;
			let best = -Infinity;
			for (const id of sectionIds) {
				const top = document.getElementById(id)?.getBoundingClientRect().top;
				if (top === undefined) continue;
				if ((top <= line || (atEnd && top < innerHeight)) && top > best) {
					best = top;
					found = id;
				}
			}
			activeId = found;
		});
	}
	$effect(() => {
		void [sectionIds, path];
		pinned = false;
		spy();
	});
	const inView = (h: string) => pageOf(h) === path && decodeURIComponent(h.split('#')[1] ?? '') === activeId;

	/* The bar names where the reader is, as the contents mark it: the page, then the section in view once one
	   is (Home: "Schedule", "Office hours"; a week's materials: "Week 4: Lecture 8"; Extras: "Extras: Topic 2";
	   a guest week on the schedule: "Week 6"). */
	const here = $derived.by(() => {
		if (activeId === null) return null;
		for (const g of groups) {
			for (const item of g.items) {
				for (const x of [item, ...(item.children ?? [])]) {
					if (!inView(x.href)) continue;
					if (path === '/') return x.tag ? g.heading : x === item ? (item.short ?? item.label) : x.label;
					const page = current?.label.split(':')[0];
					return page && x.tag ? `${page}: ${x.tag}` : x.label;
				}
			}
		}
		return null;
	});

	let open = $state(false);
	let dock: HTMLDivElement | undefined = $state();
	let card: HTMLDivElement | undefined = $state();

	/** Phones get the bottom sheet; matches the site's 640px phone breakpoint. */
	let phone = $state(false);
	onMount(() => {
		const mq = window.matchMedia('(max-width: 640px)');
		const sync = () => (phone = mq.matches);
		sync();
		mq.addEventListener('change', sync);
		return () => mq.removeEventListener('change', sync);
	});

	/* On the homepage, on every screen, the bar waits until the reader scrolls a little (as Notion's does), so
	   the first screen is the hero alone; back at the top it steps away again. */
	const HOLD_UNTIL_REM = 3;
	let nearTop = $state(true);
	const held = $derived(path === '/' && nearTop && !open);
	function trackTop() {
		nearTop = window.scrollY < HOLD_UNTIL_REM * parseFloat(getComputedStyle(document.documentElement).fontSize);
	}
	onMount(() => {
		trackTop();
		window.addEventListener('scroll', trackTop, { passive: true });
		return () => window.removeEventListener('scroll', trackTop);
	});

	async function toggle() {
		open = !open;
		if (open) {
			dragY = 0;
			await tick();
			(card?.querySelector<HTMLElement>('[aria-current="location"]') ?? card?.querySelector<HTMLElement>('[aria-current="page"]'))?.scrollIntoView({ block: 'center' });
		}
	}

	/** Drag the sheet's handle down to dismiss it (a tap on the handle closes it too). */
	let dragY = $state(0);
	let dragFrom: { y: number; id: number } | null = null;
	/** A drag that did not go far enough snaps back; the click that follows it should not close the sheet. */
	let dragged = false;
	function dragStart(e: PointerEvent) {
		dragFrom = { y: e.clientY, id: e.pointerId };
		dragged = false;
		(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
	}
	function dragMove(e: PointerEvent) {
		if (!dragFrom || e.pointerId !== dragFrom.id) return;
		dragY = Math.max(0, e.clientY - dragFrom.y);
		if (dragY > 6) dragged = true;
	}
	function dragEnd(e: PointerEvent) {
		if (!dragFrom || e.pointerId !== dragFrom.id) return;
		dragFrom = null;
		if (dragY > 70) open = false;
		else dragY = 0;
	}

	afterNavigate(() => (open = false));

	function onpointerdown(e: PointerEvent) {
		const t = e.target as Element;
		if (!open || !dock || dock.contains(t) || t.closest?.('[data-keeps-menu]')) return;
		open = false;
	}

	/** Hovering an arrow redraws its trajectory. */
	let backDraw = $state(1);
	let nextDraw = $state(1);
	const ctrls: Record<'back' | 'next', AbortController | null> = { back: null, next: null };
	function trace(which: 'back' | 'next') {
		ctrls[which]?.abort();
		const ctrl = new AbortController();
		ctrls[which] = ctrl;
		const set = (v: number) => (which === 'back' ? (backDraw = v) : (nextDraw = v));
		set(0);
		animate(TRACE_MS, set, { signal: ctrl.signal });
	}
	onDestroy(() => {
		ctrls.back?.abort();
		ctrls.next?.abort();
	});

	function typing(el: Element | null): boolean {
		if (!(el instanceof HTMLElement)) return false;
		// Also leave arrow keys alone on buttons and disclosures, which may use them.
		return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'SUMMARY'].includes(el.tagName);
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && open) {
			open = false;
			dock?.querySelector<HTMLElement>('.current')?.focus();
			return;
		}
		if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented) return;
		if (typing(document.activeElement)) return;
		const target: PageRef | null =
			e.key === 'ArrowLeft' ? nav.back : e.key === 'ArrowRight' ? nav.next : null;
		if (!target) return;
		e.preventDefault();
		goto(href(target.href));
	}
</script>

<svelte:window {onkeydown} {onpointerdown} onscroll={spy} onresize={spy} onwheel={unpin} ontouchmove={unpin} onkeydowncapture={unpin} />

<!-- Wherever an arrow leads home: the page's own logo mark, the same trajectory as the top bar's (logo.svelte.ts),
     at the arrow's size, redrawing on hover as the arrows do. -->
{#snippet homeMark(draw: number)}
	<span class="home-mark">
		<Trajectory
			storyIds={[logo.storyId]}
			{draw}
			centerDrawn
			fitCircle={0.36}
			simplify={3}
			showCloud={false}
			showLabels={false}
			gradients={[pathGradients[0]]}
			lineScale={1.1}
		/>
	</span>
{/snippet}

<div class="dock" class:held bind:this={dock}>
	<nav class="pill" aria-label="Course pages" inert={open}>
		{#if nav.back}
			<a
				class="arrow"
				data-tap
				href={href(nav.back.href)}
				aria-label={`Back: ${nav.back.label}`}
				onmouseenter={() => trace('back')}
				onfocus={() => trace('back')}
			>
				{#if nav.back.href === '/'}
					<!-- The course starts from home (Week 1's lead-in): the logo mark, as Extras' Next. -->
					{@render homeMark(backDraw)}
				{:else}
					<ArrowGlyph side="back" draw={backDraw} />
				{/if}
			</a>
		{:else}
			<!-- Nothing comes before home: the page's logo mark, greyed, since home is where you are. -->
			<span class="arrow off" aria-hidden="true">{@render homeMark(1)}</span>
		{/if}

		<button class="current" aria-expanded={open} aria-controls="contents" onclick={toggle}>
			<List size="0.86rem" strokeWidth={1.75} aria-hidden="true" />
			<span class="label">{here ?? current?.label ?? (path === '/' ? 'Home' : 'Contents')}</span>
		</button>

		{#if nav.next}
			<a
				class="arrow"
				data-tap
				href={href(nav.next.href)}
				aria-label={`Next: ${nav.next.label}`}
				onmouseenter={() => trace('next')}
				onfocus={() => trace('next')}
			>
				{#if nav.next.href === '/'}
					<!-- The course ends back home (Extras): the logo mark. -->
					{@render homeMark(nextDraw)}
				{:else}
					<ArrowGlyph side="next" draw={nextDraw} />
				{/if}
			</a>
		{:else}
			<span class="arrow off" aria-hidden="true"><ArrowGlyph side="next" /></span>
		{/if}
	</nav>

	{#if open}
		<!-- Desktop: grows out of the bar (same width, same bottom edge). Phones: a sheet across the bottom of the screen. -->
		<div
			class="panel"
			class:sheet={phone}
			class:dragging={dragY > 0}
			style:transform={phone && dragY ? `translateY(${dragY}px)` : undefined}
			transition:reveal
		>
			{#if phone}
				<button
					class="handle"
					data-tap
					aria-label="Close contents"
					onclick={() => {
						if (!dragged) open = false;
						dragged = false;
					}}
					onpointerdown={dragStart}
					onpointermove={dragMove}
					onpointerup={dragEnd}
					onpointercancel={dragEnd}
				>
					<span class="handle-mark"><DownGlyph /></span>
				</button>
			{/if}
			<div class="scroller" id="contents" role="navigation" aria-label="Contents" bind:this={card} use:proximity={{ items: '.heading, .item, .parent', partner: sectionOf }}>
				{#each groups as g (g.heading)}
					{#if g.href}
						<a
							class="heading"
							href={href(g.href)}
							aria-current={g.href === path ? 'page' : undefined}
							class:here={g.href === path && activeId === null}
							onclick={() => (open = false)}>{g.heading}</a
						>
					{:else}
						<p class="heading">{g.heading}</p>
					{/if}
					<ul>
						{#each g.items as item (item.href + item.label)}
							{#if item.children}
								<!-- A section with parts: its name in the label column (like "Lecture 1"), its parts in the
								     entry column, so every entry lines up on the same edge (no indent). -->
								<li class="group">
									<a
										class="parent"
										href={href(item.href)}
										aria-current={inView(item.href) ? 'location' : undefined}
										onclick={() => pick(item.href)}>{item.short ?? item.label}</a
									>
									<ul class="sub">
										{#each item.children as sub (sub.href)}
											<li>
												<a class="item" href={href(sub.href)} aria-current={inView(sub.href) ? 'location' : undefined} onclick={() => pick(sub.href)}>
													<span class="text">{sub.label}</span>
												</a>
											</li>
										{/each}
									</ul>
								</li>
							{:else}
								<li>
									<a
										class="item"
										href={href(item.href)}
										aria-current={item.href === path ? 'page' : inView(item.href) ? 'location' : undefined}
										class:here={item.href === path && activeId === null}
										onclick={() => pick(item.href)}
									>
										<span class="tag">{item.tag ?? ''}</span>
										<span class="text">{item.label}</span>
									</a>
								</li>
							{/if}
						{/each}
					</ul>
				{/each}
			</div>
		</div>
	{/if}
</div>

<style>
	/* On arrival at the homepage, hidden until its intro ends; then it rises in from below the screen. */
	/* Landing mid-page on a reload: already in place, no entrance. */
	:global(html[data-landed]) .dock {
		transition: none;
	}
	:global(html[data-entering]) .dock,
	.dock.held {
		opacity: 0;
		visibility: hidden;
		transform: translateY(calc(100% + 1.25rem));
	}
	.dock {
		/* Quick, as the reference's header (about a third of a second, most of it at the start). */
		transition:
			opacity 350ms ease-out,
			transform 350ms cubic-bezier(0.33, 1, 0.68, 1);
		/* Wide enough that the longest lecture name fits on one line in the contents (in Geologica: 271px of
		   text, plus the 'Lecture N' column, its gap and the menu's padding, about 404px). */
		--nav-w: min(25.5rem, calc(100vw - 2 * var(--gutter)));
		--nav-h: 2.75rem;
		/* One outline and one soft shadow for the bar, the desktop menu and the phone sheet, on every screen size. */
		--nav-outline: var(--chrome-outline);
		--nav-shadow: var(--chrome-shadow);
		position: fixed;
		left: 0;
		right: 0;
		/* 1.25rem from the bottom, mirroring the top bar's 1.25rem from the top (TopBar padding). */
		bottom: max(1.25rem, env(safe-area-inset-bottom));
		margin-inline: auto;
		z-index: 20;
		width: var(--nav-w);
		font-family: var(--font-body);
	}

	.pill {
		display: flex;
		align-items: stretch;
		height: var(--nav-h);
		background: var(--bg);
		border-radius: 999px;
		box-shadow: var(--nav-shadow);
		/* A neutral backdrop filter (it changes nothing visible) also keeps iOS Safari 26 from sampling the
		   bar's white for its toolbar tint, which painted over the shadow below it. */
		-webkit-backdrop-filter: saturate(100%);
		backdrop-filter: saturate(100%);
	}

	/* The arrow cells: 3rem, one step down to 2.75rem on small phones (so the longest page name still
	   fits); the arrows and the gap beside the page name stay in proportion. */
	.dock {
		--arrow-cell: 3rem;
	}
	@media (max-width: 26rem) {
		.dock {
			--arrow-cell: 2.75rem;
		}
	}
	/* Phones: the contents open as a full-width sheet, so the bar needn't fit the longest lecture name.
	   It scales with the screen: 78% of its width, up to the old 320px, so it stays under 80% of the
	   screen, the width at which iOS Safari 26 takes a fixed bar for a toolbar and paints its color over
	   the strip below it, cutting off the shadow. Its height follows its width (about 15%, between 44px,
	   the smallest comfortable tap target, and 48px), so a narrower bar does not read thin or squat. */
	@media (max-width: 640px) {
		.dock {
			--nav-w: min(20rem, 78vw);
			--nav-h: clamp(2.75rem, 0.15 * var(--nav-w), 3rem);
		}
	}
	.arrow {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: var(--arrow-cell);
		border-radius: 999px;
		position: relative;
		isolation: isolate;
	}
	/* The soft partial highlight on hover (app.css --soft-fill), as behind the home logo. */
	.arrow::before {
		content: '';
		position: absolute;
		/* A little wider than the arrow's cell, so the soft edge has room to fade. */
		inset: -0.3rem;
		z-index: -1;
		border-radius: inherit;
		background: var(--soft-fill);
		opacity: 0;
		transition: opacity 150ms ease;
	}
	.arrow :global(.arrow-glyph) {
		width: calc(var(--arrow-cell) * 0.583);
	}
	/* Hover with a mouse; on phones a tap lights it and it fades out just after (tap.ts), since a phone
	   would otherwise keep :hover after the tap and leave the fill stuck on. */
	@media (hover: hover) {
		.arrow:hover::before {
			opacity: 1;
		}
	}
	.arrow:global(.tapped)::before {
		opacity: 1;
	}
	/* The top bar's logo scaled down (same fit, 0.36 of its box, so the drawn mark spans at most 0.72 of
	   it): the mark is at most as wide as the arrows (0.583 of the cell). */
	.home-mark {
		display: block;
		width: calc(var(--arrow-cell) * 0.583 / 0.72);
		aspect-ratio: 1;
		flex: none;
	}
	.arrow.off {
		opacity: 0.2;
	}

	.current {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: calc(var(--arrow-cell) * 0.183);
		min-width: 0;
		padding: 0 0.25rem;
		border: 0;
		background: none;
		color: var(--ink);
		font-family: var(--font-body);
		/* The interface size (bar, contents, buttons), at the buttons' weight. */
		font-weight: var(--ui-weight);
		font-size: 0.875rem;
		line-height: 1;
		cursor: pointer;
	}
	.current :global(svg) {
		flex: none;
	}
	.current .label {
		/* Room for descenders, which overflow: hidden would otherwise clip. */
		line-height: 1.3;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	@media (hover: hover) {
		.current:hover {
			color: var(--cardinal);
		}
	}

	.arrow:focus-visible,
	.current:focus-visible,
	.handle:focus-visible,
	.panel a:focus-visible {
		outline: 2px solid var(--cardinal);
		outline-offset: 2px;
	}

	/* Desktop menu: sits over the bar at the bar's width, bottom edges aligned. */
	.panel {
		/* Wide enough for "Lecture 10" at the interface size. */
		--label-col: 4.9rem;
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		background: var(--bg);
		border-radius: 1.25rem;
		box-shadow: var(--nav-shadow);
		overflow: hidden;
		/* Keep the list anchored to the bottom so the menu reveals it in place as it grows upward. */
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
	}
	.scroller {
		/* Keeps its full size while the menu grows, so it is revealed rather than squashed. */
		flex: none;
		max-height: min(26rem, calc(100dvh - 6rem));
		overflow-y: auto;
		overscroll-behavior: contain;
		/* The site's standard gutter on every side. */
		padding: var(--gutter);
		/* Fade the list out at its top and bottom edges as it scrolls. */
		mask-image: linear-gradient(to bottom, transparent, #000 1rem, #000 calc(100% - 1.25rem), transparent);
	}

	/* Two columns: the tag ("Lecture 3", "Guest") and the name; headings sit over the names. */
	.item {
		display: grid;
		grid-template-columns: var(--label-col) 1fr;
		column-gap: 0.4rem;
	}
	.heading {
		display: block;
		margin: 1rem 0 0.3rem;
		padding-left: calc(var(--label-col) + 0.4rem);
		font-family: var(--font-body);
		/* One size for all interface text (bar, contents, buttons), as on Notion's page. */
		font-size: 0.875rem;
		/* Interface text matches the bar: 14px at 400. */
		font-weight: var(--ui-weight);
		line-height: 1.25rem;
		color: var(--cardinal);
		text-decoration: none;
	}
	.heading:first-child {
		margin-top: 0;
	}
	/* Whatever you are looking at is bold: the page's heading at its top (or on a page with no sections), an
	   entry once its section is in view. Same size as the entries, so the two read as one style. */
	a.heading.here {
		font-weight: 500;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.item {
		align-items: baseline;
		padding: 0.2rem 0;
		color: var(--ink);
		text-decoration: none;
		font-size: 0.875rem;
		font-weight: var(--ui-weight);
		line-height: 1.25rem;
	}
	/* A section with parts: the same two columns as a lecture row. */
	.group {
		display: grid;
		grid-template-columns: var(--label-col) 1fr;
		column-gap: 0.4rem;
		align-items: baseline;
	}
	.parent {
		display: block;
		padding: 0.2rem 0;
		line-height: 1.25rem;
		color: var(--ink);
		text-decoration: none;
	}
	.parent[aria-current='location'] {
		color: var(--cardinal);
		font-weight: 500;
	}
	.sub .item {
		display: block;
	}
	.tag,
	.parent {
		font-family: var(--font-body);
		font-size: 0.875rem;
		font-weight: var(--ui-weight);
		white-space: nowrap;
	}
	/* A page's own row is marked until one of its sections is (Materials, then the lecture in view), as the
	   week's heading is. */
	.item[aria-current='location'],
	.item.here {
		color: var(--cardinal);
	}
	.item[aria-current='location'] .text,
	.item.here .text {
		font-weight: 500;
	}


	/* Phone menu: a sheet across the whole bottom of the screen, like Notion's, with a
	   downward trajectory arrow as its handle (drag it down or tap it to close). */
	.panel.sheet {
		position: fixed;
		bottom: 0;
		border-radius: 1.25rem 1.25rem 0 0;
		/* Same outline and shadow as the bar, cast upward since the sheet sits on the bottom edge. */
		box-shadow: var(--nav-outline), 0 -6px 22px rgba(26, 26, 26, 0.09);
		transition: transform 200ms ease;
	}
	.panel.sheet.dragging {
		transition: none;
	}
	.handle {
		display: flex;
		justify-content: center;
		width: 100%;
		/* Same space above the handle as the sheet's side gutter. */
		padding: var(--gutter) 0 0.75rem;
		border: 0;
		background: none;
		cursor: grab;
		touch-action: none;
	}
	.handle :global(.down-glyph) {
		height: 1.9rem;
	}
	/* The handle's arrow gets the same soft highlight as the bar's arrows and the home logo. */
	.handle-mark {
		display: flex;
		position: relative;
		isolation: isolate;
		padding: 0 0.6rem;
		border-radius: 999px;
	}
	.handle-mark::before {
		content: '';
		position: absolute;
		inset: -0.3rem;
		z-index: -1;
		border-radius: inherit;
		background: var(--soft-fill);
		opacity: 0;
		transition: opacity 150ms ease;
	}
	@media (hover: hover) {
		.handle:hover .handle-mark::before {
			opacity: 1;
		}
	}
	.handle:global(.tapped) .handle-mark::before {
		opacity: 1;
	}
	.sheet .scroller {
		max-height: min(72dvh, 34rem);
		/* Extra room at the bottom so the last rows can scroll up out of the fade, clear of Safari's toolbar. */
		padding: 0.5rem var(--gutter) calc(env(safe-area-inset-bottom) + 5rem);
		/* A fade at the bottom (like Notion's), so rows dissolve under the browser toolbar. */
		mask-image: linear-gradient(
			to bottom,
			transparent,
			#000 1rem,
			#000 calc(100% - 6rem),
			rgba(0, 0, 0, 0.45) calc(100% - 3rem),
			transparent calc(100% - 0.75rem)
		);
	}
	.sheet .item {
		/* The phone sheet: the same 14px as everywhere, with more room between rows for fingers. */
		padding: 0.3rem 0;
	}
</style>
