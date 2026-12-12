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

	<!-- One grid with three widths on a shared center line: the reading column, a step out, and the schedule's
	     width. Text cells and code cells are rows of it (subgrid), so each thing in them takes its own width. -->
	<div class="nb">
		{#each nb.blocks as block, i (i)}
			{#if block.t === 'md'}
				<div class="md">{@html block.html}</div>
			{:else}
				<div class="cell">
					<div class="code">
						<pre><code>{@html block.html}</code></pre>
						{#if block.more}
							<details class="more">
								<summary><span class="closed">Show {lines(block.more)} more lines</span><span class="opened">Show fewer lines</span></summary>
								<pre><code>{@html block.more}</code></pre>
							</details>
						{/if}
					</div>
					{#each block.outputs as out, j (j)}
						{@const tier = out.t === 'fold' || out.t === 'text' ? 'text' : out.tier}
						<div class="out {tier}" class:figure={out.t === 'img' || out.t === 'chart'} class:print={out.t === 'text' || out.t === 'fold'}>
							{#if out.t === 'text'}
								<pre class="text" class:quiet={out.tone === 'quiet'} class:wrap={out.wrap}>{out.head}</pre>
								{#if out.more}
									<details class="more">
										<summary><span class="closed">Show {lines(out.more)} more lines</span><span class="opened">Show fewer lines</span></summary>
										<pre class="text" class:quiet={out.tone === 'quiet'} class:wrap={out.wrap}>{out.more}</pre>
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

	/* Three widths on one center line, as Anthropic's, Notion's and Thinking Machines' articles step a few
	   things out of the text: the reading column (700px) for text and code; a step out (840px) for tables,
	   wide printouts and mid-sized figures; the schedule's width (960px) for big figures and the section
	   rules. All fixed: on a narrow window each is the window less its gutters, never respaced by width. */
	/* The header stands apart from the notebook, as a week's lead-in stands above its first lecture. */
	.nb {
		margin-top: 4.5rem;
		font-size: var(--prose-size);
		line-height: var(--prose-leading);
		display: grid;
		grid-template-columns:
			[full-start] minmax(var(--gutter), 1fr)
			[content-start] minmax(0, calc((var(--content) - var(--wide)) / 2))
			[wide-start] minmax(0, calc((var(--wide) - var(--measure)) / 2))
			[text-start] min(var(--measure), 100% - 2 * var(--gutter))
			[text-end] minmax(0, calc((var(--wide) - var(--measure)) / 2))
			[wide-end] minmax(0, calc((var(--content) - var(--wide)) / 2))
			[content-end] minmax(var(--gutter), 1fr) [full-end];
	}

	.md,
	.cell {
		grid-column: full;
		display: grid;
		grid-template-columns: subgrid;
		align-content: start;
	}

	.md > :global(*),
	.cell > * {
		grid-column: text;
		min-width: 0;
	}

	.md > :global(.wide),
	.cell > .wide {
		grid-column: wide;
	}

	.md > :global(.content),
	.md > :global(hr.section),
	.cell > .content {
		grid-column: content;
	}

	.cell {
		margin: 0.4rem 0 1.9rem;
	}

	/* The notebook starts the same distance under the header whatever it opens on. */
	.nb > .md:first-child > :global(:first-child) {
		margin-top: 0;
	}

	/* Inline math too wide for a phone's line scrolls in its own line, as display math does. */
	.md :global(:is(p, li):has(> mjx-container:not([display]))) {
		overflow-x: auto;
		overflow-y: hidden;
	}

	/* ---- The notebook's own text ---- */

	.md :global(p) {
		margin: 0 0 1.2rem;
	}

	.md :global(strong) {
		font-weight: 500;
	}

	/* Each section opens on a hairline across the schedule's width. */
	.md :global(hr.section) {
		margin: 3rem 0 2.25rem;
		border: 0;
		border-top: 1px solid rgba(26, 26, 26, 0.12);
	}

	.md :global(hr:not(.section)) {
		margin: 1.5rem 0 2.5rem;
		border: 0;
		border-top: 1px solid rgba(26, 26, 26, 0.12);
	}

	.md :global(h2) {
		margin: 0 0 1.1rem;
		font-size: 2rem;
		line-height: 1.15;
		scroll-margin-top: 2rem;
	}

	.md :global(h3) {
		margin: 1.25rem 0 0.75rem;
		font-family: var(--font-body);
		font-size: 1.125rem;
		font-weight: 500;
		line-height: 1.3;
		scroll-margin-top: 2rem;
	}

	.md :global(h4) {
		margin: 1rem 0 0.5rem;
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

	.md :global(.fig) {
		margin: 0.5rem 0 1.5rem;
		text-align: center;
	}

	.md :global(img) {
		max-width: 100%;
		height: auto;
		vertical-align: middle;
	}

	.md :global(blockquote) {
		margin: 0 0 1.2rem;
		padding-left: 1rem;
		border-left: 1px solid rgba(26, 26, 26, 0.25);
		color: var(--ink-soft);
	}

	.md :global(blockquote p:last-child) {
		margin-bottom: 0;
	}

	.md :global(code) {
		font-family: var(--font-label);
		font-size: 0.85em;
	}

	/* A code block in the text: the same panel as a code cell. */
	.md :global(pre) {
		margin: 0 -1.15rem 1.2rem;
		padding: 1rem 1.15rem;
		overflow-x: auto;
		background: rgba(26, 26, 26, 0.035);
		border: 1px solid rgba(26, 26, 26, 0.1);
		border-radius: 0.5rem;
		font-size: 0.8125rem;
		line-height: 1.6;
	}

	.md :global(pre code) {
		font-size: inherit;
	}

	.md :global(a) {
		overflow-wrap: anywhere;
	}

	/* Tables scroll in their own box; text starts on the column's edges; numbers line up. */
	.md :global(.table),
	.html {
		overflow-x: auto;
		margin-bottom: 1.2rem;
	}

	/* A table set wider than the text is centered in its step, as the figures are. */
	.md :global(:is(.wide, .content) table),
	.out:is(.wide, .content) .html :global(table) {
		margin-inline: auto;
	}

	.md :global(table),
	.html :global(table) {
		border-collapse: collapse;
		border: 0;
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
	}

	.md :global(th),
	.md :global(td),
	.html :global(th),
	.html :global(td) {
		padding: 0.35rem 0.75rem;
		border: 0;
		border-bottom: 1px solid rgba(26, 26, 26, 0.12);
		text-align: left;
		vertical-align: top;
	}

	.md :global(:is(th, td):first-child),
	.html :global(:is(th, td):first-child) {
		padding-left: 0;
	}

	.md :global(:is(th, td):last-child),
	.html :global(:is(th, td):last-child) {
		padding-right: 0;
	}

	.md :global(th),
	.html :global(th) {
		font-weight: 500;
	}

	/* An output's own headings (titles printed above examples) read as labels, not as the page's headings. */
	.html :global(:is(h1, h2, h3, h4)) {
		margin: 0 0 0.6rem;
		font-family: var(--font-label);
		font-size: 0.75rem;
		font-weight: var(--label-regular);
		text-transform: uppercase;
		letter-spacing: var(--label-tracking);
		text-align: left !important;
		color: var(--ink-soft);
	}

	/* Display math at one size everywhere: a wide equation scrolls rather than shrinking. */
	.md :global(.math-display) {
		margin: 0 0 1.2rem;
		overflow-x: auto;
		overflow-y: hidden;
		text-align: center;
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

	/* A faint panel in the pills' hairline, hung so the code lines up with the text and the panel's tint
	   steps out past it on both sides. */
	.code {
		margin: 0 -1.15rem;
		padding: 1rem 1.15rem;
		background: rgba(26, 26, 26, 0.035);
		border: 1px solid rgba(26, 26, 26, 0.1);
		border-radius: 0.5rem;
	}

	.code :global(.c) {
		color: rgba(26, 26, 26, 0.55);
	}

	.out {
		margin-top: 0.75rem;
	}

	/* What the cell printed: hung like the panel, its thin ink rule under the panel's edge, so printout,
	   code and text share one left edge, however wide (a wide one scrolls in its own box). Figures stand on
	   their own, centered. */
	.out.print {
		margin-left: -1.15rem;
		padding-left: calc(1.15rem - 1px);
		border-left: 1px solid rgba(26, 26, 26, 0.18);
	}

	.text.wrap {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	.text.quiet {
		color: var(--ink-soft);
	}

	.out.figure {
		text-align: center;
	}

	/* At most a screen's worth tall (the graph drawings would fill one), never stretched. */
	.out > img {
		display: inline-block;
		width: auto;
		height: auto;
		max-width: 100%;
		max-height: 36rem;
		vertical-align: top;
	}

	.html {
		font-size: 0.875rem;
	}

	/* Example boxes the notebook's helpers draw hang like the code panel, their border under its edge. */
	.out.text > .html:not(:has(table)) {
		margin-inline: -1.15rem;
	}

	/* A table keeps its shape on every screen: cells stay on one line and a narrow screen scrolls the box. */
	.html :global(:is(th, td)) {
		white-space: nowrap;
	}

	/* Long printouts, warnings and errors fold away, in the label font, as the pills. */
	/* Tall enough to tap (about 2rem), drawn where the line was. */
	.more summary {
		margin-top: 0.15rem;
		padding-block: 0.5em;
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
		margin-bottom: 0.15rem;
	}

	.more[open] > summary .closed,
	.more:not([open]) > summary .opened {
		display: none;
	}
</style>
