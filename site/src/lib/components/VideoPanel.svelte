<script lang="ts">
	import { onMount } from 'svelte';
	import {
		clock,
		parseGuide,
		parseTranscript,
		videoAsset,
		type Cue,
		type GuideBlock,
		type GuideInline
	} from '../companion';
	import { base } from '../paths';

	let { id, title }: { id: string; title: string } = $props();

	const configuredBase = import.meta.env.VITE_VIDEO_BASE ?? '';
	const asset = (file: string) => videoAsset(file, configuredBase, base);

	let film: HTMLVideoElement;
	let chapters = $state<Cue[]>([]);
	let transcript = $state<Cue[]>([]);
	let guideBlocks = $state<GuideBlock[]>([]);
	let tab = $state<'chapters' | 'transcript' | 'guide'>('chapters');
	let query = $state('');
	let currentTime = $state(0);
	let loading = $state(true);
	let failed = $state(false);
	let share = $state('Copy link');

	const timeline = $derived(tab === 'transcript' ? transcript : chapters);
	const entries = $derived(
		timeline
			.map(([start, text, cueEnd], i) => ({
				key: `${start}-${i}`,
				start,
				text,
				end: cueEnd ?? timeline[i + 1]?.[0] ?? Infinity
			}))
			.filter(
				(item) =>
					tab !== 'transcript' ||
					item.text.toLowerCase().includes(query.trim().toLowerCase())
			)
	);

	onMount(() => {
		const controller = new AbortController();
		async function load() {
			const get = async (file: string) => {
				const response = await fetch(asset(file), { signal: controller.signal });
				if (!response.ok) throw new Error(file);
				return response;
			};
			await Promise.allSettled([
				get('lessons.json').then(async (res) => {
					const catalog: { id: string; chapters: Cue[] }[] = await res.json();
					chapters = catalog.find((item) => item.id === id)?.chapters ?? [];
				}),
				get(`${id}.srt`).then(async (res) => {
					transcript = parseTranscript(await res.text());
				}),
				get(`${id}.md`).then(async (res) => {
					guideBlocks = parseGuide(await res.text(), base);
				})
			]);
			loading = false;
		}
		void load();
		return () => {
			controller.abort();
			film?.pause();
		};
	});

	async function seek(start: number) {
		if (!film) return;
		film.currentTime = start;
		try {
			await film.play();
		} catch {
			film?.focus();
		}
	}

	async function copyLink() {
		try {
			await navigator.clipboard.writeText(location.href);
			share = 'Link copied';
		} catch {
			window.prompt('Copy lesson link', location.href);
		}
	}
</script>

{#snippet renderInlines(nodes: GuideInline[])}
	{#each nodes as node, i (i)}
		{#if node.type === 'text'}
			{node.text}
		{:else if node.type === 'strong'}
			<strong>{@render renderInlines(node.children)}</strong>
		{:else if node.type === 'em'}
			<em>{@render renderInlines(node.children)}</em>
		{:else if node.type === 'del'}
			<del>{@render renderInlines(node.children)}</del>
		{:else if node.type === 'code'}
			<code>{node.text}</code>
		{:else if node.type === 'br'}
			<br />
		{:else if node.type === 'link'}
			<a href={node.href} target="_blank" rel="noopener">{@render renderInlines(node.children)}</a>
		{/if}
	{/each}
{/snippet}

{#snippet renderBlocks(blocks: GuideBlock[])}
	{#each blocks as block, i (i)}
		{#if block.type === 'heading'}
			{#if block.depth === 1}
				<h3>{@render renderInlines(block.children)}</h3>
			{:else if block.depth === 2}
				<h4>{@render renderInlines(block.children)}</h4>
			{:else}
				<h5>{@render renderInlines(block.children)}</h5>
			{/if}
		{:else if block.type === 'paragraph'}
			<p>{@render renderInlines(block.children)}</p>
		{:else if block.type === 'inline'}
			{@render renderInlines(block.children)}
		{:else if block.type === 'list'}
			{#if block.ordered}
				<ol start={block.start}>
					{#each block.items as item, j (j)}
						<li>{@render renderBlocks(item)}</li>
					{/each}
				</ol>
			{:else}
				<ul>
					{#each block.items as item, j (j)}
						<li>{@render renderBlocks(item)}</li>
					{/each}
				</ul>
			{/if}
		{:else if block.type === 'blockquote'}
			<blockquote>{@render renderBlocks(block.blocks)}</blockquote>
		{:else if block.type === 'code'}
			<pre><code>{block.text}</code></pre>
		{:else if block.type === 'hr'}
			<hr />
		{/if}
	{/each}
{/snippet}

<section aria-label="{title} video" class="companion">
	<video
		bind:this={film}
		bind:currentTime
		controls
		playsinline
		crossorigin="anonymous"
		preload="metadata"
		poster={asset(`${id}.jpg`)}
		aria-label={title}
		onerror={() => (failed = true)}
	>
		<source src={asset(`${id}.mp4`)} type="video/mp4" onerror={() => (failed = true)} />
		<track kind="captions" srclang="en" label="English" src={asset(`${id}.vtt`)} />
	</video>
	{#if failed}
		<p class="error" role="alert">Playback failed. Use the MP4 download below.</p>
	{/if}
	<div class="tools">
		<span>Companion video · Kokoro narration</span>
		<a href={asset(`${id}.mp4`)} download="cs221m-{id}.mp4">MP4 ↓</a>
		<a href={asset(`${id}.srt`)} download="cs221m-{id}.srt">Captions ↓</a>
		<button type="button" onclick={copyLink}>{share}</button>
	</div>
	<div class="switch" role="tablist" aria-label="Video companion panels">
		<button type="button" role="tab" aria-selected={tab === 'chapters'} onclick={() => (tab = 'chapters')}>
			Chapters
		</button>
		<button type="button" role="tab" aria-selected={tab === 'transcript'} onclick={() => (tab = 'transcript')}>
			Transcript
		</button>
		<button type="button" role="tab" aria-selected={tab === 'guide'} onclick={() => (tab = 'guide')}>
			Guide
		</button>
	</div>
	{#if tab === 'transcript'}
		<input
			type="search"
			aria-label="Search transcript"
			placeholder="Search transcript"
			bind:value={query}
		/>
	{/if}
	{#if tab === 'guide'}
		<div class="guide" role="tabpanel">
			{#if guideBlocks.length}
				{@render renderBlocks(guideBlocks)}
			{:else}
				<p class="empty">{loading ? 'Loading…' : 'Lesson guide unavailable.'}</p>
			{/if}
		</div>
	{:else}
		{#key tab}
			<div class="cues" role="tabpanel">
				{#each entries as { key, start, end, text } (key)}
					<button
						type="button"
						aria-current={currentTime >= start && currentTime < end ? 'true' : undefined}
						onclick={() => seek(start)}
					>
						<span>{clock(start)}</span>{text}
					</button>
				{:else}
					<p class="empty">
						{loading
							? 'Loading…'
							: timeline.length
								? 'No matching lines.'
								: 'Unavailable. Use the captions download above.'}
					</p>
				{/each}
			</div>
		{/key}
	{/if}
</section>

<style>
	.companion {
		margin: 1.25rem 0;
		text-align: left;
		font-family: var(--font-body);
		font-size: 0.9375rem;
	}
	video {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		background: var(--ink);
		border-radius: 0.65rem;
	}
	.error {
		margin: 0.6rem 0 0;
		color: var(--cardinal);
	}
	button {
		padding: 0;
		background: none;
		border: none;
		cursor: pointer;
		color: inherit;
	}
	button:hover,
	button[aria-selected='true'] {
		color: var(--cardinal);
	}
	.tools,
	.switch {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
	}
	.tools {
		margin: 0.75rem 0 0.75rem;
		font-size: 0.84rem;
	}
	.tools span {
		margin-right: auto;
		color: var(--ink-soft);
	}
	.tools button {
		text-decoration: underline;
		text-underline-offset: var(--link-offset);
		text-decoration-color: var(--link-underline);
	}
	.switch button {
		font-weight: 500;
		padding: 0.55rem 0;
		border-bottom: 2px solid transparent;
	}
	.switch button[aria-selected='true'] {
		border-color: currentColor;
	}
	input {
		width: 100%;
		padding: 0.55rem 0.75rem;
		border: 1px solid var(--outline);
		border-radius: 0.5rem;
		margin: 0.6rem 0;
	}
	.cues,
	.guide {
		max-height: min(18rem, 38vh);
		overflow-y: auto;
		border-block: 1px solid var(--outline);
	}
	.cues button {
		display: flex;
		width: 100%;
		padding: 0.7rem 0.5rem;
		gap: 1rem;
		text-align: left;
		line-height: 1.5;
	}
	.cues button:focus-visible {
		outline-offset: -2px;
	}
	.cues span {
		font: 0.8125rem / 1.8 var(--font-label);
		flex: 0 0 3rem;
		color: var(--cardinal);
	}
	.cues button:hover,
	.cues button[aria-current] {
		background: #fdf4ee;
	}
	.guide {
		padding: 0.85rem 0.5rem;
		line-height: 1.55;
	}
	.guide h3,
	.guide h4,
	.guide h5 {
		font-family: var(--font-title);
		font-weight: var(--title-weight);
		line-height: 1.25;
	}
	.guide h3 {
		font-size: 1.15rem;
		margin: 0 0 0.6rem;
	}
	.guide h4 {
		font-size: 1rem;
		margin: 1rem 0 0.45rem;
	}
	.guide h5 {
		font-size: 0.9375rem;
		margin: 0.85rem 0 0.35rem;
	}
	.guide p,
	.guide ul,
	.guide ol,
	.guide blockquote,
	.guide pre {
		margin: 0 0 0.65rem;
	}
	.guide ul,
	.guide ol {
		padding-left: 1.25rem;
	}
	.guide li {
		margin-bottom: 0.3rem;
	}
	.guide blockquote {
		padding-left: 0.75rem;
		border-left: 2px solid var(--outline);
		color: var(--ink-soft);
	}
	.guide pre {
		overflow-x: auto;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--outline);
		border-radius: 0.4rem;
		font-family: var(--font-label);
		font-size: 0.8125rem;
	}
	.guide code {
		font-family: var(--font-label);
		font-size: 0.85em;
	}
	.guide hr {
		border: 0;
		border-top: 1px solid var(--outline);
		margin: 0.85rem 0;
	}
	.empty {
		margin: 0.75rem 0.5rem;
		color: var(--ink-soft);
	}
</style>
