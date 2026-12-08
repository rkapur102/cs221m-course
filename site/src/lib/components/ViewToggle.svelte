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
	<span class="divider" aria-hidden="true"></span>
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
	/* A squared two-part switch, so it never reads as one of the (pill) buttons. */
	.toggle {
		display: inline-flex;
		align-items: stretch;
		overflow: hidden;
		border: 1px solid rgba(26, 26, 26, 0.25);
		border-radius: 0.5rem;
		background: rgba(255, 255, 255, 0.85);
	}

	.divider {
		width: 1px;
		background: rgba(26, 26, 26, 0.25);
	}

	button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.45rem;
		height: 2.25rem;
		padding: 0 0.85rem;
		font-family: var(--font-body);
		font-size: 0.86rem;
		font-weight: 400;
		white-space: nowrap;
		line-height: 1;
		border: 0;
		border-radius: 0;
		background: transparent;
		/* Chris: the side that is not chosen is greyed out; the chosen side is red text on white. */
		color: rgba(26, 26, 26, 0.45);
		cursor: pointer;
		transition:
			color 150ms ease,
			background-color 150ms ease;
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

	button:hover {
		color: var(--cardinal);
	}

	button.active {
		color: var(--cardinal);
	}

	button:focus-visible {
		outline: 2px solid var(--cardinal);
		outline-offset: -3px;
	}

	@media (prefers-reduced-motion: reduce) {
		button {
			transition: none;
		}
	}
</style>
