<script lang="ts">
	let { html }: { html: string } = $props();
</script>

<div class="prose">
	{@html html}
</div>

<style>
	.prose {
		width: min(var(--measure), 100% - 2 * var(--gutter));
		margin: 0 auto;
		font-size: var(--prose-size);
		line-height: var(--prose-leading);
	}

	.prose :global(p) {
		margin: 0 0 1.4rem;
	}

	.prose :global(strong) {
		font-weight: 500;
	}

	.prose :global(em) {
		font-style: italic;
	}

	.prose :global(ul) {
		margin: 0 0 1.4rem;
		padding-left: 1.4rem;
	}

	.prose :global(li) {
		margin-bottom: 0.6rem;
	}

	.prose :global(hr) {
		border: 0;
		border-top: 1px solid rgba(26, 26, 26, 0.15);
		margin: 2.5rem 0;
	}

	/* The site's link style (see app.css), so essay links match the footer, readings and logistics. */
	.prose :global(a) {
		color: var(--cardinal);
		text-decoration-color: var(--link-underline);
		text-underline-offset: var(--link-offset);
		overflow-wrap: anywhere;
	}

	.prose :global(a:hover) {
		text-decoration-color: currentColor;
	}
</style>
