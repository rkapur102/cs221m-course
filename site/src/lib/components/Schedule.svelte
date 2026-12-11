<script lang="ts">
	import { colabUrl, extras, guestParts, lectureLabel, scheduleFor, scheduleWeekAnchor, slidesUrl, weeks, type Lecture, type ScheduleRow } from '../course';
	import { viewState } from '../view.svelte.ts';
	import { href, linkHref } from '../paths';
	import { proximity } from '../proximity';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import NotebookPen from '@lucide/svelte/icons/notebook-pen';
	import Presentation from '@lucide/svelte/icons/presentation';

	const shown = $derived(scheduleFor(viewState.current));
	/** Which guest rows have their suggested readings expanded, keyed by date. */
	let openReadings = $state<Record<string, boolean>>({});
	/** Which weeks (and Extras) have their lecture materials open, keyed by row. */
	let openMaterials = $state<Record<string, boolean>>({});

	const guestWeeks = $derived.by(() => {
		const byWeek = new Map<number, ScheduleRow[]>();
		for (const row of shown.guestRows) byWeek.set(row.week, [...(byWeek.get(row.week) ?? []), row]);
		return [...byWeek.entries()].map(([n, rows]) => ({ n, rows }));
	});

</script>

{#snippet titled(title: string)}
	<span class="name">{title}</span>
{/snippet}

<!-- A week of the course (or Extras): the row links to its first page, and its Materials pill, under the
     lectures, opens each lecture's notebook, slides and readings right here, without leaving the page
     (Michael: materials in one click). The link covers the row (::after); the pill and the materials sit
     above it. -->
{#snippet linkedWeek(key: string, name: string, to: string, lectures: Lecture[], dated: boolean)}
	{@const open = openMaterials[key] ?? false}
	<div class="row linked">
		<a class="week row-link" data-tap href={to}>{name}</a>
		<ul class="items">
			{#each lectures as lec (lec.title)}
				<li>
					{#if shown.showDates}<span class="date" aria-hidden={!dated}>{dated ? lec.date : ''}</span>{/if}
					<span class="title numbered">
						<span class="num">{lectureLabel(lec)}</span>
						{@render titled(lec.title)}
						{#if open}
							<div class="materials">
								{#if lec.notebooks.length || lec.slides}
									<div class="mat-buttons">
										{#each lec.notebooks as nb (nb.file)}
											<a class="tag" href={colabUrl(nb.file)} target="_blank" rel="noopener"
												><NotebookPen size="0.83rem" strokeWidth={2} aria-hidden="true" /><span class="label">Notebook{nb.label ? ` (${nb.label})` : ''}</span><ExternalLink size="0.83rem" strokeWidth={2} aria-hidden="true" /></a
											>
										{/each}
										{#if lec.slides}
											<a class="tag" href={href(slidesUrl(lec.num))} target="_blank" rel="noopener"
												><Presentation size="0.83rem" strokeWidth={2} aria-hidden="true" /><span class="label">Slides (PDF)</span></a
											>
										{/if}
									</div>
								{/if}
								{#if lec.readings.length}
									<ul class="mat-readings">
										{#each lec.readings as r (r.url)}
											<li><a href={linkHref(r.url)} target="_blank" rel="noopener"><strong>{r.authors}</strong> ({r.year}), <em>{r.title}</em>.</a></li>
										{/each}
									</ul>
								{/if}
							</div>
						{/if}
					</span>
				</li>
			{/each}
		</ul>
		<!-- Under the lectures it opens, on their left edge, at every width. -->
		<button
			type="button"
			class="tag materials-toggle"
			aria-expanded={open}
			aria-label={`${name} materials`}
			onclick={() => (openMaterials[key] = !open)}
			><span class="label">Materials</span><ChevronDown class="chev" size="0.83rem" strokeWidth={2} aria-hidden="true" /></button
		>
		<span class="arrow" aria-hidden="true"><ArrowRight size="1.1em" strokeWidth={1.75} /></span>
	</div>
{/snippet}

<div class="schedule">
	<ol class="weeks" class:dated={shown.showDates} use:proximity={'.weeks > li'}>
		{#each weeks as week (week.n)}
			<li>{@render linkedWeek(`week-${week.n}`, `Week ${week.n}`, href(`/week/${week.n}`), week.lectures, true)}</li>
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
								<span class="title numbered">
									<span class="num">{parts.label}</span>
									<span class="name"
										>{parts.name}{#if row.link}<a class="tag" href={linkHref(row.link.url)} target="_blank" rel="noopener"
												><span class="label">{row.link.label}</span><ExternalLink class="ext" size="0.83rem" strokeWidth={2} aria-hidden="true" /></a
											>{/if}{#if row.readings}<button
												type="button"
												class="tag"
												aria-expanded={openReadings[row.date] ?? false}
												onclick={() => (openReadings[row.date] = !openReadings[row.date])}
												><span class="label">Supplemental readings</span><ChevronDown class="chev" size="0.83rem" strokeWidth={2} aria-hidden="true" /></button
											>{/if}</span
									>
								</span>
								{#if row.readings && openReadings[row.date]}
									<ul class="readings">
										{#each row.readings as r (r.url)}
											<li><a href={linkHref(r.url)} target="_blank" rel="noopener"><strong>{r.authors}</strong> ({r.year}), <em>{r.title}</em>.</a></li>
										{/each}
									</ul>
								{/if}
							</li>
						{/each}
					</ul>
				</div>
			</li>
		{/each}

		<li>{@render linkedWeek('extras', 'Extras', href('/extras'), extras, false)}</li>
	</ol>
</div>

<style>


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

	/* The week's name is the link, stretched over the whole row; the Materials pill and the open materials
	   sit above it (z-index), so they work on their own and do not light the row. */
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

	/* The Materials pill: in the lectures' column, below them, on the "Lecture N" labels' left edge. */
	.materials-toggle {
		grid-column: 2;
		grid-row: 2;
		justify-self: start;
		margin-top: 0.25rem;
	}

	.materials-toggle,
	.materials {
		position: relative;
		z-index: 1;
	}

	/* Under the lecture's title, beside its label: the notebook and slides pills, then the readings. */
	.materials {
		grid-column: 2;
		margin: 0.6rem 0 0.35rem;
	}

	.mat-buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.mat-readings {
		list-style: none;
		margin: 0.7rem 0 0;
		padding: 0;
		/* Same as the guest weeks' readings and the materials pages. */
		font-family: var(--font-body);
		font-size: 0.95rem;
		line-height: var(--prose-leading);
	}
	.mat-readings li {
		display: block;
		margin: 0 0 0.45rem;
	}
	.mat-readings li:last-child {
		margin-bottom: 0;
	}
	.mat-readings a {
		color: var(--cardinal);
		text-decoration-color: var(--link-underline);
		text-underline-offset: var(--link-offset);
	}
	.mat-readings a:hover {
		text-decoration-color: currentColor;
	}

	.week {
		font-family: var(--font-title);
		letter-spacing: -0.01em;
		/* 1.35rem on wide screens, along the shared sub-heading scale (app.css). */
		/* One size on every screen: the lecture titles beside it do not shrink, so it never drops below them. */
		font-size: 1.35rem;
		line-height: 1.3;
	}

	.items {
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

	/* Label in its own column, so a wrapped title stays indented past "Lecture 10" / "Notebook". */
	.title.numbered {
		display: grid;
		grid-template-columns: 6.25rem 1fr;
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

	.name {
		margin-right: 0.35rem;
	}

	.items .readings {
		grid-column: 2;
		display: block;
		list-style: none;
		/* Indented past the label column, under the speaker's name. */
		margin: 0.45rem 0 0.2rem;
		padding: 0 0 0 6.65rem;
		/* Same as the readings on the materials pages. */
		font-family: var(--font-body);
		font-size: 0.95rem;
		line-height: var(--prose-leading);
	}

	.items .readings li {
		display: block;
		margin: 0 0 0.45rem;
	}

	.readings a {
		color: var(--cardinal);
		text-decoration-color: var(--link-underline);
		text-underline-offset: var(--link-offset);
	}

	.readings a:hover {
		text-decoration-color: currentColor;
	}

	.arrow {
		/* Centered on the whole row, its Materials pill included. */
		grid-column: 3;
		grid-row: 1 / span 2;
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

	@media (max-width: 640px) {
		.row {
			grid-template-columns: 1fr 1.25rem;
			--row-pad: 0.5rem;
		}

		.week {
			grid-column: 1;
			grid-row: 1;
		}

		/* Phones: the pill under the lectures, as on wide screens. */
		.materials-toggle {
			grid-column: 1;
			grid-row: 3;
		}

		/* The materials take the row's full width, under the label and title. */
		.materials {
			grid-column: 1 / -1;
		}

		.items {
			grid-column: 1;
			grid-row: 2;
		}

		/* Span the week heading, its items and the pill, so the arrow sits centered on the whole row. */
		.arrow {
			grid-column: 2;
			grid-row: 1 / span 3;
		}

		.dated .items li {
			grid-template-columns: 1fr;
		}

		.items .readings {
			grid-column: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.linked,
		.arrow {
			transition: none;
		}
	}

	/* Small pills beside a guest row ("Slides", "Supplemental readings"): the pill buttons' shape, label
	   font and hover (app.css .btn-secondary), a size smaller. */
	.tag {
		display: inline-flex;
		align-items: center;
		gap: 0.45em;
		margin-left: 0.6rem;
		padding: 0.45rem 0.75rem;
		/* Centered on the name's x-height, then lifted (top below) to its optical middle. */
		vertical-align: middle;
		position: relative;
		/* x-height middle is a hair low for a mixed-case name; lift to its optical middle. */
		top: -0.1em;
		border: 1px solid rgba(26, 26, 26, 0.25);
		border-radius: 999px;
		background: transparent;
		color: var(--ink);
		font-family: var(--font-label);
		font-size: 0.6875rem;
		font-weight: var(--label-bold);
		text-transform: uppercase;
		letter-spacing: var(--label-tracking);
		line-height: 1;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color 150ms ease,
			border-color 150ms ease,
			color 150ms ease;
	}

	.tag .label {
		display: block;
		/* Trimmed to the capitals, so the label sits mid-pill (as on the pill buttons). */
		text-box: trim-both cap alphabetic;
	}

	.tag :global(svg) {
		flex: none;
	}

	.tag:hover,
	.tag:focus-visible {
		color: var(--cardinal);
		background: #fdf4ee;
		border-color: var(--cardinal);
	}

	.tag:focus-visible {
		outline: 2px solid var(--cardinal);
		outline-offset: 2px;
	}

	.tag :global(.chev) {
		transition: transform 150ms ease;
	}

	.tag[aria-expanded='true'] :global(.chev) {
		transform: rotate(180deg);
	}

	@media (prefers-reduced-motion: reduce) {
		.tag,
		.tag :global(.chev) {
			transition: none;
		}
	}

	/* Phones: the tag gets its own line under the name, so Slides and Supplemental readings
	   sit the same way instead of one inline and one wrapped. (After the base .tag rule.) */
	@media (max-width: 640px) {
		.tag {
			display: flex;
			width: fit-content;
			max-width: 100%;
			margin: 0.4rem 0 0;
			top: 0;
			white-space: normal;
			text-align: left;
		}
		/* The name column, measured, so the pill can tell when its one-line label won't fit. */
		.title.numbered .name {
			container-type: inline-size;
		}
	}
	/* The Materials pill and the lecture pills stand on their own lines, not beside a name. */
	.materials-toggle,
	.mat-buttons .tag {
		margin: 0;
		top: 0;
	}
	.materials-toggle {
		margin-top: 0.25rem;
	}

	/* Too narrow for "Supplemental readings" on one line (most phones): the label takes two lines and the
	   pill hugs it, with no empty run before the arrow. 12.75rem is the one-line pill's own width. */
	@container (max-width: 12.75rem) {
		.tag .label {
			width: min-content;
		}
	}
</style>
