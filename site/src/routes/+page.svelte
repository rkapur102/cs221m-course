<script lang="ts">
	import CompanionVideo from '#lib/components/CompanionVideo.svelte';
	import Emails from '#lib/components/Emails.svelte';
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
	import { goto } from '$app/navigation';
	import { lessonPath } from '../lib/companion';
	import { href } from '../lib/paths';

	// Keep the original shared video links working on the full course site.
	$effect(() => {
		const id = page.url.hash.slice(1);
		if (/^(0[0-9]|10|A|B)$/.test(id)) void goto(href(lessonPath(id)), { replace: true });
	});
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
		let io: IntersectionObserver | undefined;
		let mo: MutationObserver | undefined;
		// A section already on screen shows with the page; one starting at the floating navigator or below
		// (on laptops, the course description's heading sits right behind it) waits and fades up as it comes
		// into view, so the page arrives in order, top to bottom, and nothing moves behind the bar.
		const decide = () => {
			const navZone = 6 * parseFloat(getComputedStyle(document.documentElement).fontSize);
			if (node.getBoundingClientRect().top < innerHeight - navZone) return;
			node.classList.add('pending');
			io = new IntersectionObserver(
				([entry]) => {
					// Reveal on entering view, or if the page jumped past it (restored scroll, anchor).
					if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
					node.classList.remove('pending');
					io?.disconnect();
				},
				{ rootMargin: '0px 0px -8% 0px' }
			);
			io.observe(node);
		};
		// Decided once the hero has its final size: when its intro ends, or (no intro) a frame after mount.
		const root = document.documentElement;
		if (root.dataset.intro === 'playing') {
			mo = new MutationObserver(() => {
				if (root.dataset.intro === 'playing') return;
				mo?.disconnect();
				decide();
			});
			mo.observe(root, { attributes: true, attributeFilter: ['data-intro'] });
		} else {
			requestAnimationFrame(() => requestAnimationFrame(decide));
		}
		return {
			destroy: () => {
				io?.disconnect();
				mo?.disconnect();
			}
		};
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
		<div class="col">
			<CompanionVideo id="00" title="Course overview" />
		</div>
		<h2 class="col">Course description</h2>
		<p class="lede col">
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
				Please reach the staff at <Emails />.
			</p>
		{/if}
		<StaffGrid />
	</section>

	{#if viewState.current === 'enrolled'}
		<section id="logistics" class="section" use:reveal>
			<h2 class="col">Logistics</h2>
			<div class="col"><Logistics /></div>
		</section>
	{/if}

	{#if viewState.current === 'enrolled'}
		<section id="faq" class="section" use:reveal>
			<h2 class="col">Frequently asked questions</h2>
			<div class="col"><Faq /></div>
		</section>
	{/if}
</main>

<SiteFooter />

<style>
	/* Hidden while the hero's intro plays; then it fades in once the hero's buttons are mostly in (they take
	   0.7s, most of it in the first 0.3s), the next step down, as on the Anthropic page. */
	main {
		transition: opacity 600ms ease-out 300ms;
		/* The staff grid runs out into the margins; it never widens the page. */
		overflow-x: clip;
	}

	/* Landing mid-page on a reload (Hero): no intro, so the page is simply there. */
	:global(html[data-landed]) main,
	:global(html[data-landed]) .section {
		transition: none;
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
		   trimmed to its capitals): cancel the gap above the heading and the room the title font keeps above
		   its capitals (--title-cap-room of the heading's size, app.css). */
		--h2-size: var(--section-heading);
		scroll-margin-top: calc(1rem - var(--section-gap) - var(--title-cap-room) * var(--h2-size));
		transition:
			opacity 700ms ease,
			transform 700ms ease;
	}

	/* The hero supplies the gap between Begin and the overview button. */
	#about {
		padding-top: 0;
		scroll-margin-top: 1rem;
	}

	/* Heading and text centered in the 700px column (Rhea's call, as on Chris's canvas). */
	#about {
		text-align: center;
	}

	#about :global(.video-actions) {
		justify-content: center;
	}

	/* Its heading's box starts at the top of its capitals, so that gap is measured to the letters. */
	#about h2 {
		margin-top: 2rem;
		text-box: trim-start cap alphabetic;
	}

	/* The staff section sits narrower than the full-width schedule (Chris's canvas drew it inset): exactly
	   as wide as the columns in use, centered on the page. Four columns (the photos span 784px edge to edge,
	   between the 700px reading column and the 960px schedule), then three, then two as the window narrows
	   (StaffGrid). The breakpoints are where each row, plus the page's side margins (2 x 1.5rem), stops
	   fitting: four 54.5rem, three 40.5rem (9.5rem columns, 4.5rem gaps). */
	#staff {
		--col: var(--staff-col);
		width: calc(4 * var(--staff-col) + 3 * var(--staff-gap));
	}

	@media (max-width: 54.5rem) {
		#staff {
			width: calc(3 * var(--staff-col) + 2 * var(--staff-gap));
		}
	}

	@media (max-width: 40.5rem) {
		#staff {
			width: calc(2 * var(--staff-col) + var(--staff-gap));
		}
	}

	/* Phones: two narrower columns (StaffGrid), or the full width on the very narrowest screens. */
	@media (max-width: 30rem) {
		#staff {
			--col: 8.5rem;
			width: min(2 * 8.5rem + 2rem, 100% - 2 * var(--gutter));
		}
	}

	/* "Staff" and the email line start where the leftmost photo does (each photo is centered in its
	   column). */
	#staff > h2,
	#staff > .contact {
		padding-left: calc((var(--col) - var(--staff-photo)) / 2);
	}

		.section:global(.pending) {
		opacity: 0;
		transform: translateY(14px);
	}

	h2 {
		/* Section header (app.css). */
		font-size: var(--section-heading);
		margin-bottom: 1.25rem;
	}

	/* The reading column (700px) for sections of running text: the description, Logistics and the FAQ,
	   headings included, left-aligned inside it. The schedule and staff keep the full width, their
	   headings on the same left edge as their content. */
	.col {
		max-width: var(--measure);
		margin-left: auto;
		margin-right: auto;
	}

	/* The text size of the description, Logistics and the FAQ around it. */
	.contact {
		margin-top: 0;
		margin-bottom: 1.5rem;
		font-size: var(--prose-size);
	}

	/* The site's link style (app.css); long addresses may break. */
	.contact :global(a) {
		overflow-wrap: anywhere;
	}

	.lede {
		/* Line breaks balanced, so the last line never ends on a lone word. */
		text-wrap: pretty;
		margin-top: 0;
		margin-bottom: 0;
		font-size: var(--prose-size);
		line-height: var(--prose-leading);
	}
</style>
