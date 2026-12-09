<script lang="ts">
	import TagMark from './TagMark.svelte';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import NotebookPen from '@lucide/svelte/icons/notebook-pen';
	import Presentation from '@lucide/svelte/icons/presentation';
	import { colabUrl, lectureLabel, slidesUrl, type Lecture } from '../course';
	import { href, linkHref } from '../paths';

	let { lecture }: { lecture: Lecture } = $props();
	const headText = $derived(`${lectureLabel(lecture)}: ${lecture.title}`);
	const hasNotebook = $derived(lecture.notebooks.length > 0);
</script>

<!-- Anchor for the navigator's contents menu (extras notebooks have no lecture number). -->
<section class="lecture" id={lecture.label ? undefined : `lecture-${lecture.num}`}>
	<h2>
		{headText.slice(0, headText.lastIndexOf(' ') + 1)}<span class="tail">{headText.slice(headText.lastIndexOf(' ') + 1)}{#if lecture.tag}&nbsp;{/if}<TagMark tag={lecture.tag} /></span>
	</h2>

	<div class="buttons">
		{#each lecture.notebooks as nb}
			<a class="btn-quiet" href={colabUrl(nb.file)} target="_blank" rel="noopener">
				<NotebookPen size="0.9em" strokeWidth={2} aria-hidden="true" />
				<span class="label">Open notebook{nb.label ? ` (${nb.label})` : ''} in Colab</span>
				<!-- Colab is another site: the outbound icon. -->
				<ExternalLink size="0.9em" strokeWidth={2} aria-hidden="true" />
			</a>
		{/each}
		{#if lecture.slides}
			<!-- Hosted on the site (it opens in a new tab), so no outbound icon. -->
			<a class="btn-quiet" href={href(slidesUrl(lecture.num))} target="_blank" rel="noopener">
				<Presentation size="0.9em" strokeWidth={2} aria-hidden="true" />
				<span class="label">Slides (PDF)</span>
			</a>
		{/if}
	</div>
	{#if !hasNotebook}
		<p class="none">No notebook for this lecture.</p>
	{/if}

	{#if lecture.readings.length > 0}
		<div class="supplemental">
			<h3>Supplemental readings:</h3>
			<ul class="readings">
				{#each lecture.readings as r}
					<li>
						<a href={linkHref(r.url)} target="_blank" rel="noopener"><strong>{r.authors}</strong> ({r.year}), <em>{r.title}</em>.</a>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</section>

<style>
	.lecture {
		scroll-margin-top: 2rem;
		padding: 1.5rem 0 1.1rem;
	}

	/* Dividers only between lectures, none above the first (each block is one child of the page's list). */
	.lecture:not(:first-child) {
		border-top: 1px solid rgba(26, 26, 26, 0.1);
	}

	h2 {
		margin: 0 0 0.8rem;
		/* Lecture heading: 1.7rem on wide screens, along the shared sub-heading scale (app.css). */
		/* Sub-heading: --wide rem on wide screens, along the shared heading curve (app.css), stopping at 75% of it. */
		--wide: 1.7;
		font-size: max(calc(var(--wide) * 0.75rem), calc(var(--heading-curve) * var(--wide) / 3.9));
	}

	/* Keeps the mark on the same line as the last word. */
	.tail {
		white-space: nowrap;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.7rem;
	}

	.none {
		margin: 1.05rem 0 0;
		font-family: var(--font-body);
		color: var(--muted);
	}

	.supplemental {
		margin-top: 1.5rem;
		font-size: 0.95rem;
	}

	h3 {
		margin: 0 0 0.8rem;
		font-family: var(--font-body);
		/* The same size as the readings below it. */
		font-size: inherit;
		font-weight: var(--body-weight);
		line-height: 1.4;
		color: var(--muted);
	}

	.readings {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.readings li {
		margin: 0 0 0.45rem;
	}

	.supplemental a {
		color: var(--cardinal);
		text-decoration-color: var(--link-underline);
		text-underline-offset: var(--link-offset);
	}

	.supplemental a:hover {
		text-decoration-color: currentColor;
	}
</style>
