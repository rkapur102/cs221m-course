<script lang="ts">
	import { onMount } from 'svelte';
	import { clock, mediaRoot, parseTranscript, release, type Cue } from '../companion';

	let { id, title }: { id: string; title: string } = $props();
	let film: HTMLVideoElement;
	let chapters = $state<Cue[]>([]);
	let transcript = $state<Cue[]>([]);
	let showText = $state(false);
	let query = $state('');
	let currentTime = $state(0);
	let loading = $state(true);
	let failed = $state(false);
	let share = $state('Copy link');
	const timeline = $derived(showText ? transcript : chapters);
	const entries = $derived(timeline.map(([start, text], i) => ({
		start, text, end: timeline[i + 1]?.[0] ?? Infinity
	})).filter(item => !showText || item.text.toLowerCase().includes(query.trim().toLowerCase())));

	onMount(() => {
		const controller = new AbortController();
		async function load() {
			const get = async (file: string) => {
				const response = await fetch(mediaRoot + file, { signal: controller.signal });
				if (!response.ok) throw new Error(file);
				return response;
			};
			await Promise.allSettled([
				get('lessons.json').then(async (res) => {
					const catalog: { id: string; chapters: Cue[] }[] = await res.json();
					chapters = catalog.find((item) => item.id === id)?.chapters ?? [];
				}),
				get(id + '.srt').then(async (res) => { transcript = parseTranscript(await res.text()); })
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
		film.currentTime = start;
		try { await film.play(); } catch { film?.focus(); }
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

<section aria-label={title + ' video'} class="companion">
	<video bind:this={film} bind:currentTime controls playsinline crossorigin="anonymous" preload="metadata"
		poster={mediaRoot + id + '.jpg'} aria-label={title} onerror={() => failed = true}>
		<source src={mediaRoot + id + '.mp4'} type="video/mp4" />
		<track kind="captions" srclang="en" label="English" src={mediaRoot + id + '.vtt'} />
	</video>
	{#if failed}<p role="alert">Playback failed. Use the MP4 download below.</p>{/if}
	<div class="tools">
		<span>Independent companion · Kokoro narration</span>
		<a href="https://github.com/Zollicoff/cs221m-course/blob/companion-series-v1/{id}.md" target="_blank" rel="noopener">Guide</a>
		<a href={release + id + '.mp4'}>MP4 ↓</a>
		<a href={mediaRoot + id + '.srt'} download>Captions ↓</a>
		<button onclick={copyLink}>{share}</button>
	</div>
	<div class="switch">
		<button aria-pressed={!showText} onclick={() => showText = false}>Chapters</button>
		<button aria-pressed={showText} onclick={() => showText = true}>Transcript</button>
	</div>
	{#if showText}
		<input type="search" aria-label="Search transcript" placeholder="Search transcript" bind:value={query} />
	{/if}
	{#key showText}
		<div class="cues">
			{#each entries as { start, end, text } (start)}
				<button aria-current={currentTime >= start && currentTime < end ? 'true' : undefined}
					onclick={() => seek(start)}>
					<span>{clock(start)}</span>{text}
				</button>
			{:else}
				<p>{loading ? 'Loading…' : timeline.length ? 'No matching lines.' : 'Unavailable. The timed transcript is linked above.'}</p>
			{/each}
		</div>
	{/key}
</section>

<style>
	.companion { margin: 1.25rem 0; text-align: left; font-family: var(--font-body); font-size: 0.9375rem; }
	video { display: block; width: 100%; aspect-ratio: 16/9; background: var(--ink); border-radius: 0.65rem; }
	button { padding: 0; background: none; border: none; cursor: pointer; color: inherit; }
	button:hover, button[aria-pressed="true"] { color: var(--cardinal); }
	.tools, .switch { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; }
	.tools { margin: 0.75rem 0 1rem; font-size: 0.84rem; }
	.tools span { margin-right: auto; color: var(--ink-soft); }
	.tools button { text-decoration: underline; text-underline-offset: var(--link-offset); text-decoration-color: var(--link-underline); }
	.switch button { font-weight: 500; padding: 0.6rem 0; border-bottom: 2px solid transparent; }
	.switch button[aria-pressed="true"] { border-color: currentColor; }
	input { width: 100%; padding: 0.55rem 0.75rem; border: 1px solid var(--outline); border-radius: 0.5rem; margin: 0.6rem 0; }
	.cues { max-height: min(18rem, 38vh); overflow-y: auto; border-block: 1px solid var(--outline); }
	.cues button { display: flex; width: 100%; padding: 0.7rem 0.5rem; gap: 1rem; text-align: left; line-height: 1.5; }
	.cues button:focus-visible { outline-offset: -2px; }
	.cues span { font: 0.8125rem/1.8 var(--font-label); flex: 0 0 3rem; color: var(--cardinal); }
	.cues button:hover, .cues button[aria-current] { background: #fdf4ee; }
</style>
