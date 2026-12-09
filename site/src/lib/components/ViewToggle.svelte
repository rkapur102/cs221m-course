<script lang="ts">
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Archive from '@lucide/svelte/icons/archive';
	import { setView, viewState } from '../view.svelte.ts';
</script>

<!-- data-keeps-menu: switching views updates the open contents menu instead of closing it. -->
<div class="toggle" role="group" aria-label="Course view" data-keeps-menu>
	<button
		type="button"
		title="Self-paced view"
		aria-label="Self-paced view"
		aria-pressed={viewState.current === 'self'}
		class:active={viewState.current === 'self'}
		onclick={() => setView('self')}
	>
		<BookOpen size={16} strokeWidth={1.75} aria-hidden="true" />
		<span>Self-paced</span>
	</button>
	<button
		type="button"
		title="Course archive: the Spring 2026 offering"
		aria-label="Course archive"
		aria-pressed={viewState.current === 'enrolled'}
		class:active={viewState.current === 'enrolled'}
		onclick={() => setView('enrolled')}
	>
		<Archive size={16} strokeWidth={1.75} aria-hidden="true" />
		<!-- Phones: the short label, so the toggle fits beside the logo. -->
		<span class="long">Course archive</span><span class="short">Archive</span>
	</button>
</div>

<style>
	/* A segmented switch, as on Chris's canvas: a light grey track with the chosen side raised as a white
	   tab. A different shape and job from the outlined pill buttons, so the two never read alike. */
	.toggle {
		display: inline-flex;
		align-items: stretch;
		gap: 2px;
		padding: 4px;
		border-radius: 14px;
		background: #f3f3f4;
	}

	button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.45rem;
		height: 2rem;
		padding: 0 0.95rem;
		font-family: var(--font-body);
		font-size: 0.875rem; /* the interface size, as the navigator */
		font-weight: var(--ui-weight);
		white-space: nowrap;
		line-height: 1;
		border: 0;
		border-radius: 10px;
		background: transparent;
		/* Chris: the side that is not chosen is greyed out; the chosen side is red text on white. */
		color: #8e8e93;
		cursor: pointer;
		transition:
			color 150ms ease,
			background-color 150ms ease,
			box-shadow 150ms ease;
	}

	button :global(svg) {
		color: currentColor;
		flex: none;
	}

	button span {
		display: block;
	}

	button span.short {
		display: none;
	}

	@media (max-width: 26rem) {
		button span.long {
			display: none;
		}

		button span.short {
			display: block;
		}
	}

	/* Hovering the other side darkens it (grey); red stays for the chosen side. */
	button:hover {
		color: #5c5c61;
	}

	button.active {
		color: var(--cardinal);
		background: #fff;
		box-shadow:
			0 1px 3px rgba(0, 0, 0, 0.1),
			0 0 0 1px rgba(0, 0, 0, 0.04);
	}

	button:focus-visible {
		outline: 2px solid var(--cardinal);
		outline-offset: 1px;
	}

	@media (prefers-reduced-motion: reduce) {
		button {
			transition: none;
		}
	}
</style>
