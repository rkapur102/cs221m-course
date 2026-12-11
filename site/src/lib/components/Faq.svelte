<script lang="ts">
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';

	/** Opening a link to one question (e.g. from the navigator's contents) opens that question. */
	function openTarget() {
		const id = decodeURIComponent(location.hash.slice(1));
		const el = id ? document.getElementById(id) : null;
		if (el instanceof HTMLDetailsElement) el.open = true;
	}
	onMount(() => {
		openTarget();
		window.addEventListener('hashchange', openTarget);
		return () => window.removeEventListener('hashchange', openTarget);
	});
	afterNavigate(openTarget);
</script>

<div class="faq">
	<details id="faq-enrolling">
		<summary><span class="q">I have submitted an application but have not heard back by Mar 27th, is it still possible to enroll in the course?</span><span class="mark" aria-hidden="true"><ChevronDown size="1em" strokeWidth={1.75} /></span></summary>
		<p>
			We have received more than 200 applications, far more than what we initially
			expected. It is truly exciting to see so many students interested in
			interpretability! We have increased the course capacity to accommodate
			as many students as we can, however, we are constrained by resources,
			e.g., course staff, project mentors, compute, etc. At this point, we
			do not plan to further increase the class size. We will likely have
			another iteration of the course next year, so if you are still around,
			check it out next spring!
		</p>
	</details>
	<details id="faq-auditing">
		<summary><span class="q">Can I audit this course without enrollment?</span><span class="mark" aria-hidden="true"><ChevronDown size="1em" strokeWidth={1.75} /></span></summary>
		<p>
			We generally do not allow auditing. However, you are more than welcome to attend the guest
			lectures, which will be in the second half of the course. We will also
			try to make most of the course materials public.
		</p>
	</details>
	<details id="faq-missing-lectures">
		<summary><span class="q">I have enrolled in the class, but cannot attend some lectures in person.</span><span class="mark" aria-hidden="true"><ChevronDown size="1em" strokeWidth={1.75} /></span></summary>
		<p>
			We value participation. Students are expected to attend all
			lectures and engage with the course materials. If you are unable to
			attend a lecture due to travel or other unforeseen circumstances, you
			must notify us by email in advance, i.e., before the lecture. Please
			include the date of the anticipated absence and the reason for your
			absence. We will follow up with you as necessary.
		</p>
	</details>
	<details id="faq-recordings">
		<summary><span class="q">Will the lecture be recorded? Will the recordings be available online?</span><span class="mark" aria-hidden="true"><ChevronDown size="1em" strokeWidth={1.75} /></span></summary>
		<p>
			As this is the first offering of the course, lectures during the first half of the course will not be recorded.
			Guest lectures may be recorded and shared publicly at the discretion of the speakers.
		</p>
	</details>
</div>

<style>
	.faq {
		line-height: var(--prose-leading);
	}

	.faq details {
		/* A jump lands the question 1rem from the top, like the section headings: less this row's top padding
		   and the room its line height leaves above the capitals (half the leading, plus Geologica's 0.28em
		   between ascent and capitals: (line height - 0.69em) / 2). */
		scroll-margin-top: calc(1rem - 0.9rem - (var(--prose-leading) - 0.69) * 0.5em);
		padding: 0.9rem 0;
	}

	/* Dividers only between questions, none above the first or below the last. */
	.faq details + details {
		border-top: 1px solid rgba(26, 26, 26, 0.1);
	}

	.faq details:first-child {
		padding-top: 0;
		scroll-margin-top: calc(1rem - (var(--prose-leading) - 0.69) * 0.5em);
	}

	.faq details:last-child {
		padding-bottom: 0;
	}

	summary {
		cursor: pointer;
		/* The same size as the answers and the Logistics text, and the site's one bold weight. */
		font-size: var(--prose-size);
		font-weight: 500;
		list-style: none;
		/* The question flush with the column's left edge, as the Logistics text above; the chevron at the
		   right edge, on the first line. */
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1.5rem;
		transition: color 150ms ease;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	/* The schedule's disclosure chevron (Readings, Notebooks): a thin line in the quiet ink, red on hover and
	   while open, turning over when it opens. */
	.mark {
		flex: none;
		display: flex;
		align-items: center;
		height: 1lh;
		color: rgba(26, 26, 26, 0.6);
		transition: color 150ms ease;
	}
	.mark :global(svg) {
		transition: transform 160ms ease;
	}
	details[open] > summary .mark :global(svg) {
		transform: rotate(180deg);
	}
	@media (hover: hover) {
		summary:hover,
		summary:hover .mark {
			color: var(--cardinal);
		}
	}
	details[open] > summary .mark {
		color: var(--cardinal);
	}

	@media (prefers-reduced-motion: reduce) {
		summary,
		.mark,
		.mark :global(svg) {
			transition: none;
		}
	}

	summary:focus-visible {
		outline: 2px solid var(--cardinal);
		outline-offset: 3px;
	}

	/* Answers are long-form text. */
	details p {
		margin: 0.75rem 0 0;
		font-size: var(--prose-size);
		line-height: var(--prose-leading);
	}
</style>
