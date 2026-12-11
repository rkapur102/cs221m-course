<script lang="ts">
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import TopBar from '#lib/components/TopBar.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import NextStep from '#lib/components/NextStep.svelte';
	import NotebookChart from '#lib/components/NotebookChart.svelte';
	import { colabUrl, courseStoryId, lectureLabel, slidesUrl, weeks } from '../../../lib/course';
	import { notebookPage } from '../../../lib/notebooks';
	import { href } from '../../../lib/paths';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const page = $derived(notebookPage(data.slug)!);
	const nb = $derived(data.nb);
	const storyId = $derived(weeks.find((w) => w.n === page.week)?.storyId ?? courseStoryId);
	const asset = (name: string) => href(`/notebooks/${data.slug}/${name}`);
	const lines = (s: string) => s.split('\n').length;
</script>

<svelte:head>
	<title>{nb.title ?? page.title} | CS 221M</title>
</svelte:head>

<TopBar {storyId} />

<main>
	<!-- As a week's lead-in: the name, then the line that places it ("Lecture 3 Title" there, "Lecture 4
	     Notebook" here), then its two ways out, stacked as Begin and Details are. -->
	<header>
		<h1>{nb.title ?? page.title}</h1>
		<p class="place"><span class="num">{lectureLabel(page.lecture)}</span> Notebook{page.label.match(/ \d+$/)?.[0] ?? ''}</p>
		<div class="buttons">
			<a class="btn-quiet" href={colabUrl(page.file)} target="_blank" rel="noopener">
				<span class="label">Open in Colab</span>
				<ExternalLink size="0.9em" strokeWidth={2} aria-hidden="true" />
			</a>
			{#if page.lecture.slides}
				<a class="btn-quiet" href={href(slidesUrl(page.lecture.num))} target="_blank" rel="noopener">
					<span class="label">Slides</span>
				</a>
			{/if}
		</div>
	</header>

	<div class="nb">
		{#each nb.blocks as block, i (i)}
			{#if block.t === 'md'}
				<div class="md">{@html block.html}</div>
			{:else}
				<div class="cell">
					<pre class="code"><code>{@html block.html}</code></pre>
					{#each block.outputs as out, j (j)}
						<div class="out" class:figure={out.t === 'img' || out.t === 'chart'}>
							{#if out.t === 'text'}
								<pre class="text" class:quiet={out.tone === 'quiet'}>{out.head}</pre>
								{#if out.more}
									<details class="more">
										<summary>Show {lines(out.more)} more lines</summary>
										<pre class="text" class:quiet={out.tone === 'quiet'}>{out.more}</pre>
									</details>
								{/if}
							{:else if out.t === 'fold'}
								<details class="more">
									<summary>{out.label}{out.last ? '' : `, ${lines(out.body)} lines`}</summary>
									<pre class="text quiet">{out.body}</pre>
								</details>
								{#if out.last}<pre class="text">{out.last}</pre>{/if}
							{:else if out.t === 'img'}
								<img src={asset(out.src)} width={out.width} height={out.height} alt="" loading="lazy" decoding="async" />
							{:else if out.t === 'chart'}
								<NotebookChart data={asset(out.data)} src={out.src && asset(out.src)} width={out.width} height={out.height} />
							{:else}
								<div class="html">{@html out.html}</div>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		{/each}
	</div>

	<NextStep />
</main>

<SiteFooter />

<style>
	main {
		padding: var(--page-top) 0 0;
	}

	header {
		width: min(var(--content), 100% - 2 * var(--gutter));
		margin: 0 auto;
		text-align: center;
	}

	h1 {
		font-size: clamp(2.6rem, 7vw, 4rem);
		margin: 0;
		text-wrap: balance;
	}

	/* The week pages' lecture line: the cardinal label, then the name, at their size. */
	.place {
		margin: 1rem 0 0;
		font-size: 1.1rem;
		line-height: 1.4;
	}

	.place .num {
		margin-right: 0.35em;
		font-weight: 500;
		color: var(--cardinal);
	}

	/* One column as wide as the wider pill, as Begin and Details stack. */
	.buttons {
		display: grid;
		grid-template-columns: max-content;
		justify-content: center;
		gap: 0.6rem;
		margin-top: 1.75rem;
	}

	/* Everything in the reading column, as Anthropic's, Notion's and Thinking Machines' articles keep theirs
	   (code too: it scrolls sideways in its panel); only figures and charts step out to the schedule's
	   width, on the same center line. Both widths are fixed: the page never respaces with the window. */
	.nb {
		margin-top: 3.5rem;
		font-size: var(--prose-size);
		line-height: var(--prose-leading);
	}

	.md {
		width: min(var(--measure), 100% - 2 * var(--gutter));
		margin: 0 auto;
	}

	.cell {
		width: min(var(--measure), 100% - 2 * var(--gutter));
		margin: 0.5rem auto 1.9rem;
	}

	/* A figure is centered on the page's line, as wide as the schedule at most (wider than the text). */
	.out.figure {
		width: min(var(--content), 100vw - 2 * var(--gutter));
		margin-left: 50%;
		transform: translateX(-50%);
	}

	/* ---- The notebook's own text ---- */

	.md :global(p) {
		margin: 0 0 1.2rem;
	}

	.md :global(strong) {
		font-weight: 500;
	}

	.md :global(h2) {
		margin: 3.5rem 0 1.1rem;
		font-size: 2rem;
		line-height: 1.15;
		scroll-margin-top: 2rem;
	}

	.md :global(h3) {
		margin: 2.25rem 0 0.75rem;
		font-family: var(--font-body);
		font-size: 1.125rem;
		font-weight: 500;
		line-height: 1.3;
		scroll-margin-top: 2rem;
	}

	.md :global(h4) {
		margin: 1.75rem 0 0.5rem;
		font-family: var(--font-body);
		font-size: 1rem;
		font-weight: 500;
	}

	.md :global(ul),
	.md :global(ol) {
		margin: 0 0 1.2rem;
		padding-left: 1.4rem;
	}

	.md :global(li) {
		margin-bottom: 0.4rem;
	}

	.md :global(img) {
		display: block;
		max-width: 100%;
		height: auto;
		margin: 1.5rem auto;
	}

	.md :global(blockquote) {
		margin: 0 0 1.2rem;
		padding-left: 1rem;
		border-left: 1px solid rgba(26, 26, 26, 0.25);
		color: var(--ink-soft);
	}

	.md :global(code) {
		font-family: var(--font-label);
		font-size: 0.85em;
	}

	.md :global(pre) {
		overflow-x: auto;
		padding: 0.9rem 1rem;
		background: rgba(26, 26, 26, 0.035);
		border-radius: 0.5rem;
		font-size: 0.875rem;
	}

	.md :global(a) {
		overflow-wrap: anywhere;
	}

	.md :global(table),
	.html :global(table) {
		border-collapse: collapse;
		font-size: 0.875rem;
		margin: 0 0 1.2rem;
	}

	.md :global(th),
	.md :global(td),
	.html :global(th),
	.html :global(td) {
		padding: 0.35rem 0.75rem;
		border-bottom: 1px solid rgba(26, 26, 26, 0.12);
		text-align: left;
	}

	.md :global(th),
	.html :global(th) {
		font-weight: 500;
	}

	.md :global(.math-display) {
		margin: 0 0 1.2rem;
		overflow-x: auto;
		text-align: center;
	}

	.md :global(mjx-container svg) {
		max-width: 100%;
	}

	/* ---- Code and outputs ---- */

	pre {
		margin: 0;
		font-family: var(--font-label);
		font-size: 0.8125rem;
		line-height: 1.6;
		white-space: pre;
		overflow-x: auto;
		tab-size: 4;
	}

	/* A faint panel in the pills' hairline: quiet, so the text around it leads. */
	.code {
		padding: 1rem 1.15rem;
		background: rgba(26, 26, 26, 0.035);
		border: 1px solid rgba(26, 26, 26, 0.1);
		border-radius: 0.5rem;
	}

	.code :global(.c) {
		color: rgba(26, 26, 26, 0.55);
	}

	/* What the cell printed: under it, on the page itself, set off by a thin ink rule on its left. Figures
	   stand on their own, with no rule. */
	.out {
		margin-top: 0.75rem;
	}

	.out:not(.figure) {
		padding-left: 1.15rem;
		border-left: 1px solid rgba(26, 26, 26, 0.18);
	}

	.text.quiet {
		color: var(--ink-soft);
	}

	.out > img {
		display: block;
		max-width: 100%;
		height: auto;
		margin: 0 auto;
	}

	.html {
		overflow-x: auto;
		font-size: 0.875rem;
	}

	/* Long printouts, warnings and errors fold away, in the label font, as the pills. */
	.more summary {
		margin-top: 0.4rem;
		font-family: var(--font-label);
		font-size: 0.75rem;
		font-weight: var(--label-regular);
		text-transform: uppercase;
		letter-spacing: var(--label-tracking);
		color: var(--ink-soft);
		cursor: pointer;
		list-style-position: inside;
	}

	.more summary:hover {
		color: var(--cardinal);
	}

	.more[open] summary {
		margin-bottom: 0.4rem;
	}
</style>
