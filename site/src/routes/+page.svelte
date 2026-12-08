<script lang="ts">
	import Hero from '#lib/components/Hero.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import { homeStoryIds } from '../lib/course';
	import StaffGrid from '#lib/components/StaffGrid.svelte';
	import Schedule from '#lib/components/Schedule.svelte';
	import Logistics from '#lib/components/Logistics.svelte';
	import Faq from '#lib/components/Faq.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import { viewState } from '../lib/view.svelte.ts';
	import { page } from '$app/state';
	import { onMount } from 'svelte';

	/* A jump to a section (contents, cues, links) shows every section still waiting to fade in at once, before
	   the browser scrolls: a waiting section sits 14px low, so the jump would otherwise land off by that much
	   (unlike a reload at /#section, which skips the fade). */
	onMount(() => {
		const showAll = () => {
			const waiting = [...document.querySelectorAll<HTMLElement>('main > .section.pending')];
			if (!waiting.length) return;
			// In place at once, without the slide, so the jump aims at where the section really is.
			for (const s of waiting) {
				s.style.transition = 'none';
				s.classList.remove('pending');
			}
			void document.body.offsetHeight;
			for (const s of waiting) s.style.transition = '';
		};
		const onclick = (e: MouseEvent) => {
			const a = (e.target as Element | null)?.closest?.('a[href*="#"]') as HTMLAnchorElement | null;
			if (a && a.pathname === location.pathname) showAll();
		};
		document.addEventListener('click', onclick, true);
		window.addEventListener('hashchange', showAll);
		return () => {
			document.removeEventListener('click', onclick, true);
			window.removeEventListener('hashchange', showAll);
		};
	});

	/** Fade a section up the first time it scrolls into view (skipped under reduced motion). */
	function reveal(node: HTMLElement) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		// Arriving at a specific spot (/#faq-auditing): show everything in place, so the jump lands exactly.
		if (page.url.hash) return;
		if (node.getBoundingClientRect().top < innerHeight) return;
		node.classList.add('pending');
		const io = new IntersectionObserver(
			([entry]) => {
				// Reveal on entering view, or if the page jumped past it (restored scroll, anchor).
				if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
				node.classList.remove('pending');
				io.disconnect();
			},
			{ rootMargin: '0px 0px -8% 0px' }
		);
		io.observe(node);
		return { destroy: () => io.disconnect() };
	}
</script>

<svelte:head>
	<title>CS 221M: Mechanistic Interpretability</title>
	<meta
		name="description"
		content="CS 221M at Stanford: a broad and deep introduction to mechanistic interpretability, with an emphasis on causal methods and large language models."
	/>
</svelte:head>

<TopBar storyId={homeStoryIds[0]} />
<Hero />

<main>
	<section id="about" class="section" use:reveal>
		<h2>Course description</h2>
		<p class="lede">
			What is the internal structure of modern neural networks and how can we study it? This course
			provides a broad and deep introduction to interpretability, the subfield of machine learning
			concerned with understanding precisely how models process information and why they produce
			the outputs they do. We will cover topics such as probing, steering, causal abstraction, and
			sparse autoencoders, with a particular emphasis on causal methods and large language models.
			{#if viewState.current === 'enrolled'}
				The course will include guest lectures from leading interpretability labs across academia
				and industry.
			{/if}
		</p>
	</section>


	<section id="schedule" class="section" use:reveal>
		<h2>Schedule</h2>
		<Schedule />
	</section>

	<!-- Both views share one order (description, schedule, staff); the archive adds Logistics and the FAQ
	     after them, so switching views only adds or removes sections at the end. -->
	<section id="staff" class="section" use:reveal>
		<h2>Staff</h2>
		{#if viewState.current === 'enrolled'}
			<p class="contact">
				Please reach the staff at
				<a href="mailto:cs221m-spr2526-staff@lists.stanford.edu">cs221m-spr2526-staff@lists.stanford.edu</a>.
			</p>
		{/if}
		<StaffGrid />
	</section>

	{#if viewState.current === 'enrolled'}
		<section id="logistics" class="section" use:reveal>
			<h2>Logistics</h2>
			<Logistics />
		</section>
	{/if}

	{#if viewState.current === 'enrolled'}
		<section id="faq" class="section" use:reveal>
			<h2>Frequently asked questions</h2>
			<Faq />
		</section>
	{/if}
</main>

<SiteFooter />

<style>
	/* Hidden while the hero's intro plays; fades in with its "Details" cue. */
	main {
		transition: opacity 700ms ease;
	}

	:global(html[data-intro='playing']) main {
		opacity: 0;
		/* Hidden at once when an intro starts (arriving from another page); only the way back in fades. */
		transition: none;
	}

	.section {
		width: min(var(--content), 100% - 2 * var(--gutter));
		margin: 0 auto;
		padding-top: var(--section-gap);
		/* A jump lands every heading's capitals 1rem from the top, as on Course description (whose heading is
		   trimmed to its capitals): cancel the gap above the heading and the room Forum keeps above its capitals
		   (0.18 of the heading's size). */
		--h2-size: max(calc(2.4 * 0.75rem), calc(var(--heading-curve) * 2.4 / 3.9));
		scroll-margin-top: calc(1rem - var(--section-gap) - 0.18 * var(--h2-size));
		transition:
			opacity 700ms ease,
			transform 700ms ease;
	}

	/* The hero already ends one gap below its "Details" cue; the first section starts right there. */
	#about {
		padding-top: 0;
		scroll-margin-top: 1rem;
	}

	/* Centered, heading and text, as on Chris's canvas. */
	#about {
		text-align: center;
	}

	/* Its heading's box starts at the top of its capitals, so that gap is measured to the letters. */
	#about h2 {
		text-box: trim-start cap alphabetic;
	}

	.section:global(.pending) {
		opacity: 0;
		transform: translateY(14px);
	}

	h2 {
		/* Section header: 2.4rem on wide screens, along the shared heading curve (app.css). */
		/* Sub-heading: --wide rem on wide screens, along the shared heading curve (app.css), stopping at 75% of it. */
		--wide: 2.4;
		font-size: max(calc(var(--wide) * 0.75rem), calc(var(--heading-curve) * var(--wide) / 3.9));
		margin-bottom: 1.25rem;
	}

	.contact {
		margin: 0 0 1.5rem;
	}

	.contact a {
		color: var(--cardinal);
		text-decoration-color: var(--link-underline);
		text-underline-offset: var(--link-offset);
		overflow-wrap: anywhere;
	}

	.contact a:hover {
		text-decoration-color: currentColor;
	}

	.lede {
		max-width: var(--measure);
		/* Centered in the column, as on Chris's canvas. */
		margin: 0 auto;
		font-size: var(--prose-size);
		line-height: var(--prose-leading);
	}
</style>
