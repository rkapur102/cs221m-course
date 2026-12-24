<script lang="ts">
	import { notebookSlug } from '../notebooks';
	import { citeEnd, extras, guestParts, lectureLabel, scheduleFor, scheduleWeekAnchor, slidesUrl, weeks, type Lecture, type Notebook, type Reading, type ScheduleRow } from '../course';
	import { viewState } from '../view.svelte.ts';
	import { lessonPath, videoId } from '../companion';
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
{#snippet doc(label: string, to: string, aria?: string, newTab = true, slot = '')}
	<a class="mat {slot}" href={to} target={newTab ? '_blank' : undefined} rel={newTab ? 'noopener' : undefined} aria-label={aria}><span class="word">{label}</span></a>
{/snippet}

<!-- A list that opens in place (readings, several notebooks): its word, then a tail (the chevron that turns
     over, after a plural's "s") that hangs in the gap after the word, so the column is as wide as the word
     alone (the designers: the eye measures the rhythm between the words, which repeat on every line). -->
{#snippet disclosure(key: string, word: string, aria: string, slot = '', plural = '')}
	<button
		type="button"
		class="mat {slot}"
		aria-expanded={open[key] ?? false}
		aria-label={aria}
		onclick={() => toggle(key)}
		onkeydown={(e) => closeOnEscape(e, key)}
		><span class="word">{word}</span><span class="tail"
			>{#if plural}<span class="word">{plural}</span>{/if}<ChevronDown class="glyph chev" size="0.75em" strokeWidth={2.25} aria-hidden="true" /></span
		></button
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
     Each lecture's materials in columns of their own to the right of the titles, always visible (Michael:
     materials in zero clicks, and the titles easier to read down when the materials are apart): Notebook,
     Slides, Readings, each kind in its own column, a gap where a lecture has none. Slides and a single
     Notebook open their documents; Readings and Notebooks open a list in place. They sit above the row's
     link. -->
{#snippet linkedWeek(name: string, to: string, lectures: Lecture[], dated: boolean)}
	<div class="row linked">
		<a class="week row-link" data-tap href={to}>{name}</a>
		<ul class="items">
			{#each lectures as lec (lec.title)}
				{@const video = videoId(lec)}
				{@const r = `readings:${lec.title}`}
				{@const n = `notebooks:${lec.title}`}
				<li>
					<!-- Extras have no dates: no empty slot (on phones it left a gap before the label). -->
					{#if shown.showDates && dated}<span class="date">{lec.date}</span>{/if}
					<span class="num">{lectureLabel(lec)}</span>
					<span class="name">{lec.title}</span>
					{#if lec.notebooks.length || lec.slides || lec.readings.length || video}
						<span class="mats">
							{#if lec.slides}{@render doc('Slides', href(slidesUrl(lec.num)), `Slides for ${lec.title}`, true, 'sl')}{/if}
							{#if lec.notebooks.length > 1}
								{@render disclosure(n, 'Notebook', `Notebooks for ${lec.title}`, 'nb', 's')}
							{:else if lec.notebooks.length}
								{@render doc('Notebook', href(`/notebooks/${notebookSlug(lec.notebooks[0].file)}`), `Notebook for ${lec.title}`, false, 'nb')}
							{/if}
							{#if video}
								{@render doc('▶ Watch lecture', href(lessonPath(video)), `Watch ${lec.title}`, false, 'watch')}
							{/if}
							{#if lec.readings.length}{@render disclosure(r, 'Readings', `Readings for ${lec.title}`, 'rd')}{/if}
							<!-- A short dash in each column this lecture has nothing for, so the column reads "none". -->
							{#if !lec.slides}<span class="none sl" aria-hidden="true"></span>{/if}
							{#if !lec.notebooks.length}<span class="none nb" aria-hidden="true"></span>{/if}
							{#if !video}<span class="none watch" aria-hidden="true"></span>{/if}
							{#if !lec.readings.length}<span class="none rd" aria-hidden="true"></span>{/if}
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
										{#if row.link}{@render doc(row.link.label, linkHref(row.link.url), undefined, true, row.link.label === 'Slides' ? 'sl guest' : 'doc')}{/if}
										{#if row.readings}{@render disclosure(r, 'Readings', `Readings for ${parts.name}`, 'rd')}{/if}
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
	/* One grid for the whole schedule, shared by every week through subgrid, so every column lines up down
	   the page: week | date (archive) | label | title | notebook | slides | readings | arrow. Each column is
	   as wide as its longest entry (the title's too, so the materials start one gap after the longest
	   title on every line); the arrow's takes what is left and keeps the arrow on the right edge. */
	.schedule {
		container: schedule / inline-size;
	}

	.weeks {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns:
			[week] 7.5rem [num] max-content [name] minmax(0, max-content) [sl] max-content [nb] max-content [watch] max-content [rd]
			max-content [arrow] minmax(1.5rem, 1fr) [end];
		/* One gap between every two columns: label, title and each material are the same distance apart. */
		column-gap: 2rem;
		/* One spacing scale, letter to letter, the same at every width and in both views (Mouthwash review,
		   12/15): each step clearly larger than the last, so each level groups. Every line is trimmed to its
		   capitals and baseline (text-box, below), so a margin is the gap you see and no layout gets extra air
		   from its line boxes. */
		--step: 0.75rem; /* inside a lecture's head: label, title, materials */
		--s-item: 1rem; /* between readings */
		--s-block: 1.5rem; /* head to an open list, and one open list to the next */
		--s-lecture: 2rem; /* lecture to lecture */
		--s-week: 2rem; /* each side of the rule between weeks */
	}
	.weeks.dated {
		grid-template-columns:
			[week] 7.5rem [date] max-content [num] max-content [name] minmax(0, max-content) [sl] max-content [nb]
			max-content [watch] max-content [rd] max-content [arrow] minmax(1.5rem, 1fr) [end];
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
		padding: var(--s-week) var(--row-pad);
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
		font-weight: var(--title-weight);
		font-variant-numeric: lining-nums;
		letter-spacing: -0.01em;
		/* One size on every screen, a step over the lecture titles (Rhea: a little bigger). */
		font-size: 1.5rem;
		line-height: 1.2;
		text-box: trim-both cap alphabetic;
	}

	.items {
		grid-column: 2 / -2;
		grid-row: 1;
		list-style: none;
		margin: 0;
		padding: 0;
		row-gap: var(--s-lecture);
	}

	/* A lecture: label and title on its first line, then its materials and any open list under the title. */
	.items > li {
		grid-column: 1 / -1;
		align-items: baseline;
		/* Lecture titles lead their group (type review, 12/15): the bold weight, above the readings that
		   open under them (15px). */
		font-weight: 500;
	}

	/* Dates in italic, as on the week pages, at the label's size, in the quieter ink. */
	.date {
		grid-column: 1;
		grid-row: 1;
		font-family: var(--font-body);
		font-size: 0.875rem;
		font-style: italic;
		/* The slant axis itself, for WebKit, which leaves italic upright (app.css). */
		font-variation-settings: 'slnt' -12;
		font-weight: var(--ui-weight);
		color: var(--ink-soft);
		white-space: nowrap;
	}

	/* Heavier than the titles beside them (Chris: the lectures read too light). */
	.num {
		grid-column: num;
		grid-row: 1;
		font-weight: 500;
		font-family: var(--font-body);
		font-size: 0.875rem;
		color: var(--cardinal);
		white-space: nowrap;
	}

	/* 17px at every width (Rhea: one size); a long one wraps, its materials on its first line. */
	.name {
		grid-column: name;
		grid-row: 1;
		font-size: 1.0625rem;
		line-height: 1.25;
	}
	/* Every line of a lecture's head trimmed to its capitals and baseline, at every width (above). */
	.date,
	.num,
	.name {
		text-box: trim-both cap alphabetic;
	}
	/* An open list runs under the title and the materials, on the title's left edge, and takes the width
	   they give it: its long lines never widen their columns. */
	.list {
		grid-column: name / arrow;
		contain: inline-size;
	}

	/* A lecture's materials, each in its kind's column on the title's line: quiet words in the label font,
	   grey ink, a chevron on those that open a list. Red only on hover, like every link. */
	.mats {
		display: contents;
	}
	.mat.sl {
		grid-column: sl;
	}
	.mat.nb {
		grid-column: nb;
	}
	.mat.watch {
		grid-column: watch;
	}
	.mat.rd {
		grid-column: rd;
	}
	/* Nothing in this column for this lecture: a short dash in the rules' grey, at the column's center and
	   on the title's first line as the words beside it are (Rhea: a two-line title had it drop to the
	   row's middle). It is set as a label with no word, its box trimmed to the labels' capitals and on their
	   baseline, and the dash drawn across its middle. */
	.none {
		grid-row: 1;
		align-self: baseline;
		justify-self: center;
		display: inline-flex;
		width: 0.75rem;
		font-family: var(--font-label);
		font-size: 0.75rem;
		line-height: 1;
		background: linear-gradient(var(--outline), var(--outline)) center / 100% 1px no-repeat;
	}
	.none::before {
		content: '\200b';
		text-box: trim-both cap alphabetic;
	}
	.none.sl {
		grid-column: sl;
	}
	.none.nb {
		grid-column: nb;
	}
	.none.watch {
		grid-column: watch;
	}
	.none.rd {
		grid-column: rd;
	}

	/* A guest week's project description, across the material columns. */
	.mat.doc {
		grid-column: sl / arrow;
	}
	/* Each on its column's left edge, as everything else in the schedule; only the dash of an empty one is
	   centered in it (above). */
	.mat.sl,
	.mat.nb,
	.mat.watch,
	.mat.rd,
	.mat.doc {
		grid-row: 1;
		justify-self: start;
		z-index: 1;
	}
	/* These and a guest lecture's Slides (its outbound icon makes it longer than every other Slides) are
	   left out of their columns' widths: they show only in the archive, where the materials sit under the
	   titles, and every column is as wide as its longest word ("Notebooks" and its chevron included), so
	   the gap after each is the same. */
	.mat.doc,
	.mat.guest {
		contain: inline-size;
		/* Its box is its column, as its own width no longer counts; its word starts on the column's edge and
		   runs on into the gap after it. */
		justify-self: stretch;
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
	/* The tail, out of the word's width: in the gap after it (2rem, the tail about 1.3rem), still part of
	   the button, so a tap or click on it opens the list. */
	.tail {
		position: absolute;
		left: 100%;
		top: 0;
		bottom: 0;
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		/* The chevron the word's gap away; a plural's "s" right against the word. */
		padding-left: 0.2rem;
	}
	.tail:has(.word) {
		padding-left: 0;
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

	/* An open list, under its lecture, on the title's edge: the titles' size, in the body's lighter weight,
		so the schedule's text is one size and the titles stand out by weight. Readings and notebooks alike. */
	/* A block's space under the lecture's head, and the same between two open lists (notebooks, then
	   readings), so each reads as its own. */
	.list {
		list-style: none;
		margin: var(--s-block) 0 0;
		padding: 0;
		font-family: var(--font-body);
		font-weight: var(--body-weight);
		/* A step under the lecture titles (15px to their 17px), so a list of wrapped readings never reads as
		   more type than the title it opens from. */
		font-size: 0.9375rem;
		line-height: 1.45;
		position: relative;
		z-index: 1;
	}
	/* About 7px between the lines of one reading, 1rem between readings. Each reading is trimmed to its first
	   line's capitals and its last line's baseline, so the margin is the gap itself. A wrapped reading's
	   later lines hang 1em in, under its author, so each entry's start is plain. */
	.list li {
		margin: 0 0 var(--s-item);
		padding-left: 1em;
		text-indent: -1em;
		text-box: trim-both cap alphabetic;
	}
	.list li:last-child {
		margin-bottom: 0;
	}
	/* Notebook names are titles, not citations, so a wrapped one starts its next line at the margin. */
	.list.notebooks li {
		padding-left: 0;
		text-indent: 0;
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
		/* As tall as the title's capitals (the head is trimmed to them), the arrow centered on them. */
		font-size: 1.0625rem;
		height: 1cap;
		justify-self: end;
		/* The quieter ink at rest, as every small icon; red on hover, as the materials. */
		color: var(--ink-soft);
		transition: color 160ms ease;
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
	}

	/* Too narrow for the materials' own columns beside the longest title on one line (about 76rem with
	   Watch lecture included): the materials go under each title, on its left edge, as one row. */
	@container schedule (max-width: 76rem) {
		.weeks {
			grid-template-columns: [week] 7.5rem [num] max-content [name] minmax(0, 1fr) [arrow] 1.5rem [end];
			column-gap: 2rem;
		}
		.weeks.dated {
			grid-template-columns:
				[week] 7.5rem [date] max-content [num] max-content [name] minmax(0, 1fr) [arrow] 1.5rem [end];
		}
		.name,
		.list {
			padding-inline: 0;
		}
		.mats {
			grid-column: name;
			grid-row: 2;
			display: flex;
			flex-wrap: wrap;
			column-gap: 1.25rem;
			row-gap: var(--step);
			margin-top: var(--step);
		}
		/* In a row under the title the gaps are smaller: the tail back in the word's width (taking back the
		   button's own gap, so a plural's "s" stays against its word). */
		.tail {
			position: static;
			margin-left: -0.2rem;
		}
		.mat.sl,
		.mat.nb,
		.mat.watch,
		.mat.rd,
		.mat.doc {
			grid-column: auto;
			grid-row: auto;
			contain: none;
			justify-self: auto;
		}
		.list {
			grid-column: name;
		}		.none {
			display: none;
		}
	}

	/* With dates (the archive) an extra column leaves the title too little room beside the materials (it
	   wraps): materials under each title, as above, until the schedule is wider than any screen gives it. */
	@container schedule (max-width: 82rem) {
		.weeks.dated {
			grid-template-columns:
				[week] 7.5rem [date] max-content [num] max-content [name] minmax(0, 1fr) [arrow] 1.5rem [end];
			column-gap: 2rem;
		}
		.weeks.dated :is(.name, .list) {
			padding-inline: 0;
		}
		.weeks.dated .mats {
			grid-column: name;
			grid-row: 2;
			display: flex;
			flex-wrap: wrap;
			column-gap: 1.25rem;
			row-gap: var(--step);
			margin-top: var(--step);
		}
		.weeks.dated .tail {
			position: static;
			margin-left: -0.2rem;
		}
		.weeks.dated .mat {
			grid-column: auto;
			grid-row: auto;
			contain: none;
			justify-self: auto;
		}
		.weeks.dated .list {
			grid-column: name;
		}		.weeks.dated .none {
			display: none;
		}
	}

	/* Phones and narrow windows: the week's name above its lectures, and each lecture stacked on one left
	   edge: a kicker (the date in the archive, then the label), the title, then its materials. On the
	   schedule's own width, below the room for week, label and a title of about 20rem side by side. */
	@container schedule (max-width: 44rem) {
		.weeks,
		.weeks.dated {
			grid-template-columns: 1fr 1.25rem;
		}
		.row {
			--row-pad: 0.5rem;
			row-gap: var(--s-block);
		}
		.week {
			grid-column: 1;
		}
		.items {
			grid-column: 1;
			grid-row: 2;
			display: flex;
			flex-direction: column;
			gap: var(--s-lecture);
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
		/* Date and label on one line, then the title and materials, one step apart, letter to letter. */
		.name {
			margin-top: var(--step);
			padding-inline: 0;
		}
		.list {
			padding-left: 0;
		}
		/* Under the title, in a row, as before: no room for columns. */
		.mats {
			display: flex;
			flex-wrap: wrap;
			column-gap: 1.25rem;
			row-gap: var(--step);
			margin-top: var(--step);
			position: relative;
			z-index: 1;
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
