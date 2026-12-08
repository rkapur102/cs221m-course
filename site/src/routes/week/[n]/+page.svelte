<script lang="ts">
	import LeadIn from '#lib/components/LeadIn.svelte';
	import LectureList from '#lib/components/LectureList.svelte';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { progressFor, weeks } from '../../../lib/course';
	import { href } from '../../../lib/paths';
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
		<p class="cta">
			<a class="btn-primary" href={href(`/week/${week.n}/materials`)}>
				<span class="label">Go to Week {week.n}: Materials</span>
				<ArrowRight size="0.97rem" strokeWidth={1.75} aria-hidden="true" />
			</a>
		</p>
	{/snippet}
</LeadIn>

<style>
	h1 {
		/* Page title: 7% of the width, from 2.6rem up to 4rem (smooth, and one way with the width). */
		font-size: clamp(2.6rem, 7vw, 4rem);
	}

	.cta {
		width: min(var(--content), 100% - 2 * var(--gutter));
		margin: 2.5rem auto 0;
		text-align: center;
	}
</style>
