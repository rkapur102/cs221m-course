<script lang="ts">
	import { colabUrl, extras, guestParts, lectureLabel, scheduleFor, scheduleWeekAnchor, slidesUrl, weeks, type Lecture, type Reading, type ScheduleRow } from '../course';
	import { viewState } from '../view.svelte.ts';
	import { href, linkHref } from '../paths';
	import { proximity } from '../proximity';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';

	const shown = $derived(scheduleFor(viewState.current));
	/** Which lectures and guest rows have their readings open, keyed by title or date. */
	let openReadings = $state<Record<string, boolean>>({});

	const guestWeeks = $derived.by(() => {
		const byWeek = new Map<number, ScheduleRow[]>();
		for (const row of shown.guestRows) byWeek.set(row.week, [...(byWeek.get(row.week) ?? []), row]);
		return [...byWeek.entries()].map(([n, rows]) => ({ n, rows }));
	});

	const count = (n: number) => `${n} reading${n === 1 ? '' : 's'}`;
</script>

<!-- A lecture's readings, toggled from its materials line: one button in the same quiet type. -->
{#snippet readingsToggle(key: string, readings: Reading[], what: string)}
	<button
		type="button"
		class="mat"
		aria-expanded={openReadings[key] ?? false}
		aria-label={`${count(readings.length)} for ${what}`}
		onclick={() => (openReadings[key] = !openReadings[key])}>{count(readings.length)}</button
	>
{/snippet}

{#snippet readingsList(key: string, readings: Reading[])}
	{#if openReadings[key]}
		<ul class="readings">
			{#each readings as r (r.url)}
				<li><a href={linkHref(r.url)} target="_blank" rel="noopener"><span class="by">{r.authors}</span> ({r.year}), <em>{r.title}</em>.</a></li>
			{/each}
		</ul>
	{/if}
{/snippet}

<!-- A week of the course (or Extras): the row links to its first page (the link covers the row, ::after).
     Each lecture's materials stand beside it in their own column, always visible (Michael: materials in
     zero clicks): text links in the label font, above the row's link. Only the readings open, in place. -->
{#snippet linkedWeek(name: string, to: string, lectures: Lecture[], dated: boolean)}
	<div class="row linked">
		<a class="week row-link" data-tap href={to}>{name}</a>
		<ul class="items">
			{#each lectures as lec (lec.title)}
				<li>
					{#if shown.showDates}<span class="date" aria-hidden={!dated}>{dated ? lec.date : ''}</span>{/if}
					<div class="title numbered">
						<span class="num">{lectureLabel(lec)}</span>
						<span class="name">{lec.title}</span>
						{#if lec.notebooks.length || lec.slides || lec.readings.length}
							<span class="mats">
								{#if lec.notebooks.length > 1}
									<span class="mat-group"
										><span class="mat-word">Notebooks</span>{#each lec.notebooks as nb (nb.file)}<a
												class="mat"
												href={colabUrl(nb.file)}
												target="_blank"
												rel="noopener"
												aria-label={`Notebook ${nb.label}`}>{nb.label}</a
											>{/each}</span
									>
								{:else if lec.notebooks.length}
									<a class="mat" href={colabUrl(lec.notebooks[0].file)} target="_blank" rel="noopener">Notebook</a>
								{/if}
								{#if lec.slides}
									<a class="mat" href={href(slidesUrl(lec.num))} target="_blank" rel="noopener">Slides</a>
								{/if}
								{#if lec.readings.length}{@render readingsToggle(lec.title, lec.readings, lec.title)}{/if}
							</span>
						{/if}
						{@render readingsList(lec.title, lec.readings)}
					</div>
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
							<li>
								{#if shown.showDates}<span class="date">{row.date}</span>{/if}
								<div class="title numbered">
									<span class="num">{parts.label}</span>
									<span class="name">{parts.name}</span>
									{#if row.link || row.readings}
										<span class="mats">
											{#if row.link}<a class="mat" href={linkHref(row.link.url)} target="_blank" rel="noopener">{row.link.label}</a>{/if}
											{#if row.readings}{@render readingsToggle(row.date, row.readings, parts.name)}{/if}
										</span>
									{/if}
									{#if row.readings}{@render readingsList(row.date, row.readings)}{/if}
								</div>
							</li>
						{/each}
					</ul>
				</div>
			</li>
		{/each}

		<li>{@render linkedWeek('Extras', href('/extras'), extras, false)}</li>
	</ol>
</div>

<style>
	.schedule {
		/* The rows read their own width, so the materials move under the titles where the row is narrow. */
		container: schedule / inline-size;
	}

	.weeks,
	.items {
		list-style: none;
		margin: 0;
		padding: 0;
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
		display: grid;
		grid-template-columns: 9.75rem 1fr 1.5rem;
		gap: 0.5rem 1.25rem;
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
		font-family: var(--font-title);
		letter-spacing: -0.01em;
		/* One size on every screen: the lecture titles beside it do not shrink, so it never drops below them. */
		font-size: 1.35rem;
		line-height: 1.3;
	}

	.items {
		grid-column: 2;
		display: grid;
		gap: 0.55rem;
	}

	.items li {
		display: grid;
		grid-template-columns: 1fr;
		gap: 0 1rem;
		align-items: baseline;
		/* Lecture titles a step heavier than body text (Chris: "the lectures are a little light"). */
		font-weight: var(--ui-weight);
	}

	/* Archive view: the dates' column, with clear room between the longest date and the title. */
	.dated .items li {
		grid-template-columns: 8.25rem 1fr;
	}

	/* Dates and the cardinal labels: the same light Geologica as the rest of the row, a step smaller than the
	   titles (0.9rem, the size of the footer text). */
	.date {
		font-family: var(--font-body);
		font-size: 0.9rem;
		color: var(--muted);
		white-space: nowrap;
	}

	/* Label, title and materials, each in its own column: a wrapped title stays indented past "Lecture 10",
	   and the materials line up down the whole schedule. */
	.title.numbered {
		display: grid;
		grid-template-columns: 6.25rem 1fr 14.5rem;
		column-gap: 0.4rem;
		align-items: baseline;
	}

	/* Heavier than the titles beside them (Chris: the lectures read too light). */
	.num {
		font-weight: 500;
		font-family: var(--font-body);
		font-size: 0.9rem;
		color: var(--cardinal);
		white-space: nowrap;
	}

	/* A lecture's materials: quiet text links in the label font, grey ink, no outlines or icons; the column
	   says what they are. Red only on hover, like every link. */
	.mats {
		display: flex;
		flex-wrap: wrap;
		column-gap: 1rem;
		row-gap: 0.25rem;
		position: relative;
		z-index: 1;
	}

	.mat-group {
		display: inline-flex;
		column-gap: 0.6rem;
	}

	.mat,
	.mat-word {
		font-family: var(--font-label);
		font-size: 0.6875rem;
		font-weight: var(--label-regular);
		text-transform: uppercase;
		letter-spacing: var(--label-tracking);
		line-height: 1;
		color: rgba(26, 26, 26, 0.6);
		white-space: nowrap;
	}

	.mat {
		position: relative;
		padding: 0;
		border: 0;
		background: none;
		text-decoration: none;
		cursor: pointer;
		transition: color 150ms ease;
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
	/* Fingers: each link takes at least 44px square around its letters, reaching into the empty space
	   around it (the room between lectures grows to match on phones, below). */
	@media (pointer: coarse) {
		.mat::after {
			content: '';
			position: absolute;
			left: 50%;
			top: 50%;
			width: max(100%, 44px);
			height: 44px;
			transform: translate(-50%, -50%);
		}
	}

	/* A lecture's readings, opened in place under its title (and the materials column), in ink. */
	.readings {
		grid-column: 2 / -1;
		list-style: none;
		margin: 0.5rem 0 0.2rem;
		padding: 0;
		font-family: var(--font-body);
		font-weight: var(--body-weight);
		font-size: 0.95rem;
		line-height: var(--prose-leading);
		position: relative;
		z-index: 1;
	}
	.readings li {
		display: block;
		margin: 0 0 0.45rem;
	}
	.readings li:last-child {
		margin-bottom: 0;
	}
	.readings a {
		color: var(--ink);
		text-decoration: underline;
		text-decoration-color: rgba(26, 26, 26, 0.25);
		text-decoration-thickness: 1px;
		text-underline-offset: var(--link-offset);
		transition: color 150ms ease;
	}
	.readings a:hover {
		color: var(--cardinal);
		text-decoration-color: currentColor;
	}

	.arrow {
		grid-column: 3;
		grid-row: 1;
		display: inline-flex;
		align-self: center;
		justify-self: end;
		color: var(--gf-orange);
		opacity: 0.45;
		transition:
			transform 160ms ease,
			opacity 160ms ease;
	}

	.linked:has(.row-link:hover) .arrow,
	.linked:has(.row-link:focus-visible) .arrow {
		opacity: 1;
		transform: translateX(3px);
	}

	/* Where the longest title would wrap beside the materials (and always in the archive's dated rows), the
	   materials move to a line of their own under the title, on its left edge. */
	@container schedule (max-width: 58rem) {
		.title.numbered {
			grid-template-columns: 6.25rem 1fr;
		}
		.mats {
			grid-column: 2;
			margin-top: 0.45rem;
		}
	}
	.dated .title.numbered {
		grid-template-columns: 6.25rem 1fr;
	}
	.dated .mats {
		grid-column: 2;
		margin-top: 0.45rem;
	}

	@media (max-width: 640px) {
		.row {
			grid-template-columns: 1fr 1.25rem;
			--row-pad: 0.5rem;
		}

		.week {
			grid-column: 1;
			grid-row: 1;
		}

		.items {
			grid-column: 1;
			grid-row: 2;
			/* Room for the materials' 44px tap areas between lectures. */
			gap: 0.9rem;
		}

		/* Span the week heading and its items, so the arrow sits centered on the whole row. */
		.arrow {
			grid-column: 2;
			grid-row: 1 / span 2;
		}

		.dated .items li {
			grid-template-columns: 1fr;
		}

		/* The title column is too narrow for the longest materials line: it starts at the "Lecture N" edge. */
		.mats,
		.dated .mats,
		.readings {
			grid-column: 1 / -1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.linked,
		.arrow,
		.mat,
		.readings a {
			transition: none;
		}
	}
</style>
