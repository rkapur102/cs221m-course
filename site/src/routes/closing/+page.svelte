<script lang="ts">
	import LeadIn from '#lib/components/LeadIn.svelte';
	import NextStep from '#lib/components/NextStep.svelte';
	import { bridgingHtml } from '../../lib/bridging';
	import { base } from '../../lib/paths';
	import { closing, courseStoryId, progressFor } from '../../lib/course';

	const html = bridgingHtml(closing.bridging, base);
</script>

<svelte:head>
	<title>Closing | CS 221M</title>
</svelte:head>

<LeadIn
	storyId={courseStoryId}
	{html}
	progress={progressFor('closing')}
	markerLabel="The end!"
	markerColor="#eab651"
	markerRing="#8c1515"
>
	{#snippet header()}
		<h1>Closing</h1>
		<p class="done">You've reached the end of the course!</p>
	{/snippet}
	{#snippet footer()}
		<NextStep />
	{/snippet}
</LeadIn>

<style>
	h1 {
		/* Page title: 7% of the width, from 2.6rem up to 4rem (smooth, and one way with the width). */
		font-size: clamp(2.6rem, 7vw, 4rem);
	}

	.done {
		margin: 0.75rem 0 0;
		font-family: var(--font-body);
		font-size: 1.1rem;
		line-height: var(--prose-leading);
		color: var(--muted);
	}
</style>
