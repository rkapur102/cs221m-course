<script lang="ts">
	import { notebookSlug } from '../notebooks';
	import { citeEnd, extras, guestParts, lectureLabel, scheduleFor, scheduleWeekAnchor, slidesUrl, weeks, type Lecture, type Notebook, type Reading, type ScheduleRow } from '../course';
	import { viewState } from '../view.svelte.ts';
	import { href, linkHref } from '../paths';
	import { proximity } from '../proximity';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';

	const shown = $derived(scheduleFor(viewState.current));
	/** Which lists are open: a lecture's (or guest row's) readings or notebooks, keyed "kind:row". */
	let open = $state<Record<string, boolean>>({});

	const guestWeeks = $derived.by(() => {
		const byWeek = new Map<number, ScheduleRow[]>();
		for (const row of shown.guestRows) byWeek.set(row.week, [...(byWeek.get(row.week) ?? []), row]);
		return [...byWeek.entries()].map(([n, rows]) => ({ n, rows }));
	});

	function toggle(key: string) {
		open[key] = !open[key];
	}
	/** Escape closes the list its button opened. */
	function closeOnEscape(e: KeyboardEvent, key: string) {
		if (e.key === 'Escape' && open[key]) {
			open[key] = false;
			e.preventDefault();
		}
	}
</script>

<!-- A link that opens a document in a new tab (slides, a notebook): its word, then the site's outbound
     icon (app.css), as on every link that opens a new tab. -->
{#snippet doc(label: string, to: string, aria?: string, newTab = true)}
	<a class="mat" href={to} target={newTab ? '_blank' : undefined} rel={newTab ? 'noopener' : undefined} aria-label={aria}><span class="word">{label}</span></a>
{/snippet}

<!-- A list that opens in place (readings, several notebooks): its word and a chevron that turns over. -->
{#snippet disclosure(key: string, label: string, aria: string)}
	<button
		type="button"
		class="mat"
		aria-expanded={open[key] ?? false}
		aria-label={aria}
		onclick={() => toggle(key)}
		onkeydown={(e) => closeOnEscape(e, key)}
		><span class="word">{label}</span><ChevronDown class="glyph chev" size="0.75em" strokeWidth={2.25} aria-hidden="true" /></button
	>
{/snippet}

{#snippet readingsList(key: string, readings: Reading[])}
	{#if open[key]}
		<ul class="list readings">
			{#each readings as r (r.url)}
				<li><a class="cite" href={linkHref(r.url)} target="_blank" rel="noopener"><strong>{r.authors}</strong> ({r.year}), <em>{r.title}</em>{citeEnd(r.title)}</a></li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#snippet notebooksList(key: string, notebooks: Notebook[])}
	{#if open[key]}
		<ul class="list notebooks">
			{#each notebooks as nb (nb.file)}
				<li><a href={href(`/notebooks/${notebookSlug(nb.file)}`)}>{nb.title ?? nb.label}</a></li>
			{/each}
		</ul>
	{/if}
{/snippet}

<!-- A week of the course (or Extras): the row links to its first page (the link covers the row, ::after).
     Under each lecture's title, on its left edge, its materials, always visible (Michael: materials in
     zero clicks): Slides and a single Notebook open their documents; Readings and Notebooks open a list in
     place. They sit above the row's link. -->
{#snippet linkedWeek(name: string, to: string, lectures: Lecture[], dated: boolean)}
	<div class="row linked">
		<a class="week row-link" data-tap href={to}>{name}</a>
		<ul class="items">
			{#each lectures as lec (lec.title)}
				{@const r = `readings:${lec.title}`}
				{@const n = `notebooks:${lec.title}`}
				<li>
					<!-- Extras have no dates: no empty slot (on phones it left a gap before the label). -->
					{#if shown.showDates && dated}<span class="date">{lec.date}</span>{/if}
					<span class="num">{lectureLabel(lec)}</span>
					<span class="name">{lec.title}</span>
					{#if lec.notebooks.length || lec.slides || lec.readings.length}
						<span class="mats">
							{#if lec.notebooks.length > 1}
								{@render disclosure(n, 'Notebooks', `Notebooks for ${lec.title}`)}
							{:else if lec.notebooks.length}
								{@render doc('Notebook', href(`/notebooks/${notebookSlug(lec.notebooks[0].file)}`), `Notebook for ${lec.title}`, false)}
							{/if}
							{#if lec.slides}{@render doc('Slides', href(slidesUrl(lec.num)), `Slides for ${lec.title}`)}{/if}
							{#if lec.readings.length}{@render disclosure(r, 'Readings', `Readings for ${lec.title}`)}{/if}
						</span>
					{/if}
					{@render notebooksList(n, lec.notebooks)}
					{@render readingsList(r, lec.readings)}
				</li>
			{/each}
		</ul>
		<span class="arrow" aria-hidden="true"><ArrowRight size="1.1em" strokeWidth={1.75} /></span>
	</div>
{/snippet}

<div class="schedule">
	<ol class="weeks" class:dated={shown.showDates} use:proximity={'.weeks > li'}>
		{#each weeks as week (week.n)}
			<li>{@render linkedWeek(`Week ${week.n}`, href(`/week/${week.n}`), week.lectures, true)}</li>
		{/each}

		{#each guestWeeks as week (week.n)}
			<!-- Anchor so the navigator's contents can jump to the top of this week. -->
			<li id={scheduleWeekAnchor(week.n)}>
				<div class="row">
					<span class="week">Week {week.n}</span>
					<ul class="items">
						{#each week.rows as row (row.date)}
							{@const parts = guestParts(row.title)}
							{@const r = `readings:${row.date}`}
							<li>
								{#if shown.showDates}<span class="date">{row.date}</span>{/if}
								<span class="num">{parts.label}</span>
								<span class="name">{parts.name}</span>
								{#if row.link || row.readings}
									<span class="mats">
										{#if row.link}{@render doc(row.link.label, linkHref(row.link.url))}{/if}
										{#if row.readings}{@render disclosure(r, 'Readings', `Readings for ${parts.name}`)}{/if}
									</span>
								{/if}
								{#if row.readings}{@render readingsList(r, row.readings)}{/if}
							</li>
						{/each}
					</ul>
				</div>
			</li>
		{/each}

		<!-- Numbered like lectures (Topic 1, Topic 2: a third word, as Week and Lecture are two), as on the Extras page and in the contents. -->
		<li>{@render linkedWeek('Extras', href('/extras'), extras, false)}</li>
	</ol>
</div>

<style>
	/* One grid for the whole schedule, shared by every week through subgrid, so the date, label and title
	   columns line up down the page and sit one equal gap apart: week | date (archive) | label | title |
	   arrow. The date and label columns are as wide as their longest entry. */
	.weeks {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: 9.75rem max-content 1fr 1.5rem;
		/* The least space between any two columns, the same everywhere (the week column has more, its own
		   width); each column is as wide as its longest entry. */
		column-gap: 2rem;
	}
	.weeks.dated {
		grid-template-columns: 9.75rem max-content max-content 1fr 1.5rem;
	}

	.weeks > li,
	.row,
	.items,
	.items > li {
		display: grid;
		grid-template-columns: subgrid;
	}
	.weeks > li,
	.row {
		grid-column: 1 / -1;
	}

	/* Dividers only between weeks, none above the first or below the last (the site's rule: no line at
	   an element's top or bottom edge). */
	.weeks > li + li {
		border-top: 1px solid rgba(26, 26, 26, 0.12);
	}

	.weeks > li {
		/* A jump to a week stops 1px early, so the divider above it sits at the very top. */
		scroll-margin-top: 1px;
	}

	.row {
		/* Fixed padding (room for the hover tint); one step smaller on phones (below). The row reaches out by
		   its side padding, so its text lines up with the heading and the footer and only the tint spills into
		   the margin. */
		--row-pad: 0.75rem;
		padding: 1rem var(--row-pad);
		margin-inline: calc(-1 * var(--row-pad));
		color: inherit;
		text-decoration: none;
	}

	.linked {
		position: relative;
		transition: background-color 160ms ease;
	}

	/* The week's name is the link, stretched over the whole row; the materials sit above it (z-index), so
	   they work on their own and do not light the row. */
	.row-link {
		color: inherit;
		text-decoration: none;
	}
	.row-link::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	.row-link:focus-visible {
		outline: none;
	}

	.linked:has(.row-link:focus-visible) {
		background: rgba(196, 101, 45, 0.06);
		outline: 2px solid var(--cardinal);
		outline-offset: -2px;
	}
	/* Hover with a mouse; on phones a tap tints it and it fades out just after (tap.ts). */
	@media (hover: hover) {
		.linked:has(.row-link:hover) {
			background: rgba(196, 101, 45, 0.06);
		}
	}
	.linked:has(.row-link:global(.tapped)) {
		background: rgba(196, 101, 45, 0.06);
	}

	.week {
		grid-column: 1;
		grid-row: 1;
		font-family: var(--font-title);
		letter-spacing: -0.01em;
		/* One size on every screen: the lecture titles beside it do not shrink, so it never drops below them. */
		font-size: 1.35rem;
		line-height: 1.3;
	}

	.items {
		grid-column: 2 / -2;
		grid-row: 1;
		list-style: none;
		margin: 0;
		padding: 0;
		/* Lectures 1.25rem apart, with or without materials; a title and its materials much closer (0.375rem),
		   so each lecture reads as one group. Fixed, at every width and height. */
		row-gap: 1.25rem;
	}

	/* A lecture: label and title on its first line, then its materials and any open list under the title. */
	.items > li {
		grid-column: 1 / -1;
		align-items: baseline;
		/* Lecture titles at 400, a step heavier than the interface text (Chris: "the lectures are a little
		   light"; both reviews: 370 read light beside the 500 label). */
		font-weight: 400;
	}

	/* Dates in italic, as on the week pages, at the label's size, in the quieter ink. */
	.date {
		grid-column: 1;
		grid-row: 1;
		font-family: var(--font-body);
		font-size: 0.875rem;
		font-style: italic;
		font-weight: var(--ui-weight);
		color: var(--ink-soft);
		white-space: nowrap;
	}

	/* Heavier than the titles beside them (Chris: the lectures read too light). */
	.num {
		grid-column: -3;
		grid-row: 1;
		font-weight: 500;
		font-family: var(--font-body);
		font-size: 0.875rem;
		color: var(--cardinal);
		white-space: nowrap;
	}

	.name,
	.mats,
	.list {
		grid-column: -2;
	}
	.name {
		grid-row: 1;
	}

	/* A lecture's materials, on the title's left edge: quiet words in the label font, grey ink, each with
	   one mark saying what it does (the outbound icon opens a new tab, a chevron opens a list). Red only on
	   hover, like every link. */
	.mats {
		display: flex;
		flex-wrap: wrap;
		column-gap: 1.25rem;
		row-gap: 0.5rem;
		margin-top: 0.375rem;
		position: relative;
		z-index: 1;
	}

	.mat {
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		position: relative;
		padding: 0;
		border: 0;
		background: none;
		font-family: var(--font-label);
		font-size: 0.75rem;
		font-weight: var(--label-regular);
		text-transform: uppercase;
		letter-spacing: var(--label-tracking);
		line-height: 1;
		color: var(--ink-soft);
		white-space: nowrap;
		text-decoration: none;
		cursor: pointer;
		transition: color 150ms ease;
	}
	.mat .word {
		display: block;
		/* Trimmed to the capitals, so the glyph sits on their middle. */
		text-box: trim-both cap alphabetic;
	}
	.mat :global(.glyph) {
		flex: none;
	}
	.mat :global(.chev) {
		transition: transform 150ms ease;
	}
	.mat[aria-expanded='true'] :global(.chev) {
		transform: rotate(180deg);
	}
	.mat:hover,
	.mat:focus-visible,
	.mat[aria-expanded='true'] {
		color: var(--cardinal);
	}
	.mat:focus-visible {
		outline: 2px solid var(--cardinal);
		outline-offset: 3px;
		border-radius: 2px;
	}
	/* Fingers: each takes at least 44px square around its letters, reaching into the empty space around it
	   (::before; ::after is the outbound icon). */
	@media (pointer: coarse) {
		.mat::before {
			content: '';
			position: absolute;
			left: 50%;
			top: 50%;
			width: max(100%, 44px);
			height: 44px;
			transform: translate(-50%, -50%);
		}
	}

	/* An open list, under the materials, in the title's column: body type a step under the titles (0.875rem),
		so it never competes with them. Readings and notebooks alike. */
	.list {
		list-style: none;
		margin: 0.5rem 0 0;
		padding: 0;
		font-family: var(--font-body);
		font-weight: var(--body-weight);
		font-size: 0.875rem;
		line-height: 1.45;
		position: relative;
		z-index: 1;
	}
	.list li {
		margin: 0 0 0.375rem;
	}
	.list li:last-child {
		margin-bottom: 0;
	}
	/* Its links take the site's link style (app.css); authors in the site's one bold weight, as on the
	   materials pages. */
	.list strong {
		font-weight: 500;
	}

	/* Pinned to the first lecture's line (one line box tall, the arrow centered in it), so an open list
		never pulls it down into the readings. */
	.arrow {
		grid-column: -2 / -1;
		grid-row: 1;
		display: inline-flex;
		align-items: center;
		align-self: start;
		height: 1lh;
		justify-self: end;
		/* The quieter ink at rest, as every small icon; red on hover, as the materials. */
		color: var(--ink-soft);
		transition:
			transform 160ms ease,
			color 160ms ease;
	}

	/* Weeks away from the pointer (proximity.ts) lighten by color, not opacity, so the labels stay a red. */
	.weeks > li:global([data-dim]) {
		opacity: 1;
	}
	.weeks > li:global([data-dim]) :is(.week, .name, .date, .list, .list a) {
		color: rgba(26, 26, 26, 0.55);
	}
	.weeks > li:global([data-dim]) .num {
		color: rgba(140, 21, 21, 0.55);
	}
	.weeks > li:global([data-dim]) .mat {
		color: rgba(26, 26, 26, 0.45);
	}

	.linked:has(.row-link:hover) .arrow,
	.linked:has(.row-link:focus-visible) .arrow {
		color: var(--cardinal);
		transform: translateX(3px);
	}

	/* Phones: the week's name above its lectures, and each lecture stacked on one left edge: a kicker (the
	   date in the archive, then the label), the title, then its materials. */
	@media (max-width: 640px) {
		.weeks,
		.weeks.dated {
			grid-template-columns: 1fr 1.25rem;
		}
		.row {
			--row-pad: 0.5rem;
			row-gap: 0.75rem;
		}
		.week {
			grid-column: 1;
		}
		.items {
			grid-column: 1;
			grid-row: 2;
			display: flex;
			flex-direction: column;
			gap: 1.25rem;
		}
		.items > li {
			display: flex;
			flex-wrap: wrap;
			column-gap: 0.75rem;
			align-items: baseline;
		}
		.name,
		.mats,
		.list {
			flex-basis: 100%;
		}
		.name {
			margin-top: 0.15rem;
		}
		.mats {
			margin-top: 0.375rem;
		}
		/* On the week's name, its first line. */
		.arrow {
			grid-column: 2;
			grid-row: 1;
			align-self: center;
			height: auto;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.linked,
		.arrow,
		.mat,
		.mat :global(.chev) {
			transition: none;
		}
	}
</style>
