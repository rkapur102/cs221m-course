<script lang="ts">
	import PillLink from './PillLink.svelte';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { page } from '$app/state';
	import { neighbors } from '../sequence';
	import { href, sitePath } from '../paths';

	// The end of every page in the course order offers both ways (Chris: more than one exit at the end of a
	// lesson): the page after on top, as the way on, and the page before under it, its arrow pointing back (Rhea), stacked the
	// same way as Begin and Details in the hero, at the width of the wider one. The same steps as the navigator's
	// Back and Next. The arrows say which way, so the labels are just the pages' names (as in the navigator).
	const steps = $derived(neighbors(sitePath(page.url.pathname)));
	const name = (p: { href: string; label: string }) => (p.href === '/' ? 'Home' : p.label);
</script>

{#if steps.back || steps.next}
	<p class="cta">
		{#if steps.next}
			<PillLink href={href(steps.next.href)} aria-label={`Next: ${name(steps.next)}`}>{name(steps.next)}</PillLink>
		{/if}
		{#if steps.back}
			<PillLink variant="secondary" href={href(steps.back.href)} iconStart={ArrowLeft} icon={null} aria-label={`Back: ${name(steps.back)}`}>{name(steps.back)}</PillLink>
		{/if}
	</p>
{/if}

<style>
	.cta {
		width: min(var(--content), 100% - 2 * var(--gutter));
		margin: 2.5rem auto 0;
		/* One column as wide as the wider pill, both stretched to it; the same space as Begin and Details. */
		display: grid;
		grid-template-columns: max-content;
		justify-content: center;
		gap: 0.75rem;
	}
</style>
