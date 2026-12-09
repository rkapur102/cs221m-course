<script lang="ts">
	import { page } from '$app/state';
	import TopBar from '#lib/components/TopBar.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import PillLink from '#lib/components/PillLink.svelte';
	import { courseStoryId } from '../lib/course';
	import { href } from '../lib/paths';

	// Every error the site can show (a page that does not exist, or one that failed to load), set like the
	// site's other pages: the top bar, a small capitals label, a Forum title, a line of body text, and one
	// pill back to the homepage, where the course starts.
	const missing = $derived(page.status === 404);
	const title = $derived(missing ? 'Page not found' : 'Something went wrong');
	const line = $derived(
		missing
			? "This page doesn't exist, or it has moved. The course starts from the homepage."
			: "This page couldn't load. Try again in a moment, or start from the homepage."
	);
</script>

<svelte:head>
	<title>{title} | CS 221M</title>
</svelte:head>

<TopBar storyId={courseStoryId} />

<main>
	<header>
		<p class="code caps">Error {page.status}</p>
		<h1>{title}</h1>
		<p class="line">{line}</p>
	</header>

	<p class="cta">
		<PillLink href={href('/')}>Home</PillLink>
	</p>
</main>

<SiteFooter />

<style>
	/* The page fills the screen: the title at the top, as on every subpage, and the buttons at the bottom,
	   the same fixed distance above the footer as every page's content ends (5rem, +layout). */
	main {
		padding: var(--page-top) 0 0;
		flex: 1 0 auto;
		display: flex;
		flex-direction: column;
	}

	header {
		width: min(var(--measure), 100% - 2 * var(--gutter));
		margin: 0 auto 2.5rem;
		text-align: center;
	}

	/* The label above the title, as "CS 221M" above the course title. */
	.code {
		margin: 0 0 0.5rem;
		font-size: 1.125rem;
		line-height: 1.2;
	}

	h1 {
		/* Page title: as on every subpage (7% of the width, from 2.6rem up to 4rem). */
		font-size: clamp(2.6rem, 7vw, 4rem);
	}

	.line {
		margin: 1rem 0 0;
		font-size: var(--prose-size);
		line-height: var(--prose-leading);
		text-wrap: balance;
	}

	.cta {
		width: min(var(--content), 100% - 2 * var(--gutter));
		margin: auto auto 0;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.75rem 1.25rem;
	}
</style>
