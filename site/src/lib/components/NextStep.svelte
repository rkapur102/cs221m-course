<script lang="ts">
	import PillLink from './PillLink.svelte';
	import { page } from '$app/state';
	import { neighbors } from '../sequence';
	import { href, sitePath } from '../paths';

	// The end of every page offers the next one in the course order (the same as the navigator's Next), so
	// a reader who finishes a page never has to look for the way on. The last page leads back home.
	const next = $derived(neighbors(sitePath(page.url.pathname)).next);
</script>

{#if next}
	<p class="cta">
		<PillLink href={href(next.href)}>{next.href === '/' ? 'Return to Home' : `Go to ${next.label}`}</PillLink>
	</p>
{/if}

<style>
	.cta {
		width: min(var(--content), 100% - 2 * var(--gutter));
		margin: 2.5rem auto 0;
		text-align: center;
	}
</style>
