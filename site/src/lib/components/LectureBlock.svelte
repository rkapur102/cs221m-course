<script lang="ts">
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import { citeEnd, colabUrl, lectureLabel, slidesUrl, type Lecture } from '../course';
	import { href, linkHref } from '../paths';

	let { lecture }: { lecture: Lecture } = $props();
</script>

<!-- Anchor for the navigator's contents menu (extras notebooks have no lecture number). -->
<section class="lecture" id={lecture.label ? undefined : `lecture-${lecture.num}`}>
	<!-- As on the schedule: the cardinal label above the title. -->
	<h2><span class="kicker">{lectureLabel(lecture)}</span> {lecture.title}</h2>

	<!-- The schedule's words: Notebook leaves the site (Colab), so it carries the outbound icon; Slides are
	     hosted here, so they carry none. One signal each, no leading icons. -->
	<div class="buttons">
		{#each lecture.notebooks as nb}
			<a class="btn-quiet" href={colabUrl(nb.file)} target="_blank" rel="noopener">
				<span class="label">Notebook{nb.title ? `: ${nb.title}` : ''}</span>
				<ExternalLink size="0.9em" strokeWidth={2} aria-hidden="true" />
			</a>
		{/each}
		{#if lecture.slides}
			<a class="btn-quiet" href={href(slidesUrl(lecture.num))} target="_blank" rel="noopener">
				<span class="label">Slides</span>
			</a>
		{/if}
	</div>

	{#if lecture.readings.length > 0}
		<div class="supplemental">
			<h3>Readings</h3>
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
		/* Lecture heading: 1.7rem on wide screens, along the shared heading curve (app.css), stopping at 1.5rem
		   on phones (a long title wraps there instead of shrinking further). */
		--wide: 1.7;
		font-size: max(1.5rem, calc(var(--heading-curve) * var(--wide) / 3.9));
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.7rem;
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
		color: rgba(26, 26, 26, 0.6);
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
