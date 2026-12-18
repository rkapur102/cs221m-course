<script lang="ts">
	import { citeEnd, lectureAnchor, lectureLabel, slidesUrl, type Lecture } from '../course';
	import { notebookPages } from '../notebooks';
	import { href, linkHref } from '../paths';
	import { hug } from '../hug';

	let { lecture }: { lecture: Lecture } = $props();

	const videoId = $derived.by(() => {
		if (lecture.num >= 1 && lecture.num <= 10) return String(lecture.num).padStart(2, '0');
		switch (lecture.notebooks[0]?.file) {
			case 'extra_rsa_pragmatics.ipynb': return 'A';
			case 'extra_sparse_autoencoders.ipynb': return 'B';
		}
	});
</script>

<!-- Anchor for the navigator's contents menu (lecture-7, topic-1). -->
<section class="lecture" id={lectureAnchor(lecture)}>
	<!-- As on the schedule: the cardinal label above the title. -->
	<h2><span class="kicker">{lectureLabel(lecture)}</span> {lecture.title}</h2>

	<!-- The schedule's words, no icons: Notebook opens the notebook's page on the site (which links Colab),
	     Slides the hosted PDF. -->
	<div class="buttons">
		{#each notebookPages.filter((p) => p.lecture === lecture) as nb}
			<a class="btn-quiet" href={href(nb.href)}>
				<span class="label" use:hug>Notebook{nb.notebook.title ? `: ${nb.notebook.title}` : ''}</span>
			</a>
		{/each}
		{#if lecture.slides}
			<a class="btn-quiet" href={href(slidesUrl(lecture.num))} target="_blank" rel="noopener">
				<span class="label">Slides</span>
			</a>
		{/if}
		{#if videoId}
			<a class="btn-quiet" href="https://zollicoff.github.io/cs221m-course/#{videoId}" target="_blank" rel="noopener noreferrer">
				<span class="label">Unofficial video companion</span>
			</a>
		{/if}
	</div>

	{#if lecture.readings.length > 0}
		<div class="supplemental">
			<h3>Suggested readings</h3>
			<ul class="readings">
				{#each lecture.readings as r}
					<li>
						<a class="cite" href={linkHref(r.url)} target="_blank" rel="noopener"><strong>{r.authors}</strong> ({r.year}), <em>{r.title}</em>{citeEnd(r.title)}</a>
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
		/* Lecture heading: 1.5rem on every screen, the size of the schedule's week names (the same level:
		   one item within a section; heading review, 12/15). A long title wraps. */
		font-size: 1.5rem;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.7rem;
	}
	/* A long notebook name wraps inside its pill where the column is narrower than it (phones), so the
	   page never scrolls sideways; its lines balanced and as far apart as the label's own size allows. The
	   pill then fits its widest line (hug.ts), so it stays a pill around its text. */
	.buttons .btn-quiet {
		max-width: 100%;
		white-space: normal;
	}
	.buttons .label {
		line-height: 1.5;
		text-align: center;
		text-wrap: balance;
	}

	/* The red label above the title, as "Lecture 7" sits beside its title on the schedule. */
	.kicker {
		display: block;
		margin-bottom: 0.35rem;
		font-family: var(--font-body);
		font-size: 0.875rem;
		font-weight: 500;
		letter-spacing: 0;
		line-height: 1.2;
		color: var(--cardinal);
	}

	.supplemental {
		margin-top: 1.5rem;
		font-size: 0.9375rem;
	}

	/* A label in the schedule's vocabulary (grey small capitals, no colon), not a sentence. */
	h3 {
		margin: 0 0 0.75rem;
		font-family: var(--font-label);
		font-size: 0.75rem;
		font-weight: var(--label-regular);
		text-transform: uppercase;
		letter-spacing: var(--label-tracking);
		line-height: 1;
		color: var(--ink-soft);
	}

	.readings {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.readings li {
		margin: 0 0 0.45rem;
	}

	/* Readings use the site's link style (app.css). */
</style>
