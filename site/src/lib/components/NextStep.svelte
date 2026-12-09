<script lang="ts">
	import PillLink from './PillLink.svelte';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { page } from '$app/state';
	import { neighbors } from '../sequence';
	import { href, sitePath } from '../paths';

	// The end of every page in the course order offers both ways (Chris: more than one exit at the end of a
	// lesson): the page before on the left, its arrow pointing back, and the page after on the right, as
	// Begin and Details sit in the hero; stacked where they do not fit. The same steps as the navigator's
	// Back and Next. The arrows say which way, so the labels are just the pages' names (as in the navigator).
	const steps = $derived(neighbors(sitePath(page.url.pathname)));
	const name = (p: { href: string; label: string }) => (p.href === '/' ? 'Home' : p.label);
</script>

{#if steps.back || steps.next}
	<p class="cta">
		{#if steps.back}
			<PillLink variant="secondary" href={href(steps.back.href)} iconStart={ArrowLeft} icon={null} aria-label={`Back: ${name(steps.back)}`}>{name(steps.back)}</PillLink>
		{/if}
		{#if steps.next}
			<PillLink href={href(steps.next.href)} aria-label={`Next: ${name(steps.next)}`}>{name(steps.next)}</PillLink>
		{/if}
	</p>
{/if}

<style>
	.cta {
		width: min(var(--content), 100% - 2 * var(--gutter));
		margin: 2.5rem auto 0;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		/* The same space as between Begin and Details. */
		gap: 0.75rem 1.25rem;
	}
</style>
