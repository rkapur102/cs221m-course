<script lang="ts">
	import { viewState } from '../view.svelte.ts';
	import { lectureLabel, type Lecture } from '../course';

	let { lectures }: { lectures: Lecture[] } = $props();
</script>

<ul class="lectures" class:dated={viewState.current === 'enrolled'}>
	{#each lectures as lec (lec.title)}
		<li>
			<!-- No space inside the label (its margins set the gaps); one space before the title, where it can wrap. -->
			<span class="meta"><span class="num">{lectureLabel(lec)}</span>{#if viewState.current === 'enrolled' && lec.num > 0}<span class="date">{lec.date}</span>{/if}</span> <span class="title">{lec.title}</span>
		</li>
	{/each}
</ul>

<style>
	/* Each lecture reads as one line of text: its label (the cardinal "Lecture N", as in the homepage
	   schedule), then its title. Where it does not fit it wraps like a sentence, so the label stays on the
	   line with the start of its title and each lecture stays one group, on any width. */
	.lectures {
		margin: 1rem 0 0;
		padding: 0;
		list-style: none;
		font-family: var(--font-body);
		font-size: 1.1rem;
		line-height: 1.4;
	}

	li {
		text-wrap: balance;
	}

	li + li {
		margin-top: 0.7rem;
	}

	/* Trimmed to the baseline of the last line, so the space below the header is measured from the
	   letters (LeadIn); in the Course archive view the title is its own block, so it is trimmed too. */
	li:last-child,
	.dated li:last-child .title {
		text-box: trim-end cap alphabetic;
	}

	/* With dates (Course archive view) the title is one unit: it shares the line with the label and date when it
	   fits, and otherwise moves to its own line as a whole, so the date never runs into the title's words. */
	.dated .title {
		display: inline-block;
	}

	/* The label and date never split from each other. */
	.meta {
		white-space: nowrap;
		/* With the space before the title, about 0.6em. */
		margin-right: 0.35em;
	}

	/* As in the homepage schedule: the label bold, the title a step heavier than body text (Chris: "the
	   lectures are a little light"). */
	.num {
		color: var(--cardinal);
		font-weight: 500;
	}

	.date {
		margin-left: 0.5em;
		font-style: italic;
		/* The quieter ink, as the schedule's dates. */
		color: var(--ink-soft);
	}

	.title {
		color: var(--ink);
		font-weight: 400;
	}
</style>
