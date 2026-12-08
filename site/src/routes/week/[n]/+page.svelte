<script lang="ts">
	import LeadIn from '#lib/components/LeadIn.svelte';
	import LectureList from '#lib/components/LectureList.svelte';
	import NextStep from '#lib/components/NextStep.svelte';
	import { progressFor, weeks } from '../../../lib/course';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const week = $derived(data.week);
</script>

<svelte:head>
	<title>Week {week.n} | CS 221M</title>
</svelte:head>

<LeadIn
	storyId={week.storyId}
	html={data.html}
	progress={progressFor(week.n)}
	markerLabel="Week {week.n} of {weeks.length}"
>
	{#snippet header()}
		<h1>Week {week.n}</h1>
		<LectureList lectures={week.lectures} />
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
</style>
