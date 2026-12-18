<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import Play from '@lucide/svelte/icons/play';
	import ChevronUp from '@lucide/svelte/icons/chevron-up';
	import VideoPanel from './VideoPanel.svelte';
	import { mediaRoot } from '../companion';

	let { id, title, children }: { id?: string; title: string; children?: Snippet } = $props();
	const anchor = $derived('video-' + id);
	const open = $derived(page.url.hash === '#' + anchor);

	async function toggle() {
		const url = new URL(page.url.href);
		url.hash = open ? '' : anchor;
		await goto(url, { reset: false, replace: true });
		if (open) document.getElementById(anchor)?.scrollIntoView({ block: 'start' });
	}
</script>

<div class="video-actions" id={id ? anchor : undefined}>
	{@render children?.()}
	{#if id}
		<button type="button" class="btn-quiet" aria-controls={anchor + '-panel'} aria-expanded={open} onclick={toggle}>
			{#if open}<ChevronUp size={15} aria-hidden="true" />Hide video
			{:else}<Play fill="currentColor" size={14} aria-hidden="true" />{id === '00' ? 'Watch course overview' : 'Watch lecture'}{/if}
		</button>
		<noscript><a href={mediaRoot + id + '.mp4'}>Watch {title}</a></noscript>
	{/if}
</div>
{#if id}
	<div id={anchor + '-panel'} hidden={!open}>
		{#if open}
			{#key id}<VideoPanel {id} {title} />{/key}
		{/if}
	</div>
{/if}

<style>
	.video-actions { display: flex; flex-wrap: wrap; gap: 0.55rem; scroll-margin-top: 7rem; }
	button[aria-expanded="true"] { color: var(--cardinal); background: #fdf4ee; border-color: var(--cardinal); }
	@media (max-width: 450px) {
		.video-actions { gap: 0.35rem; }
		.video-actions :global(.btn-quiet) { padding-inline: 0.55rem; font-size: 0.6875rem; }
	}
	@media (max-width: 365px) {
		.video-actions :global(.btn-quiet) { padding-inline: 0.35rem; letter-spacing: 0.02em; }
	}
</style>
