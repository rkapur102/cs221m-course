<script lang="ts">
	import TrajectoryLogo from './TrajectoryLogo.svelte';
	import { logo } from '../logo.svelte';

	let { storyId }: { storyId: string } = $props();

	// The navigator's home mark draws this same trajectory (PageNav).
	$effect.pre(() => {
		logo.storyId = storyId;
	});
</script>

<nav class="topbar" aria-label="Site">
	<TrajectoryLogo {storyId} />
</nav>

<style>
	/* On arrival at the homepage, hidden until its intro ends; then it drops in from above the screen. */
	/* Landing mid-page on a reload: already in place, no entrance. */
	:global(html[data-landed]) .topbar {
		transition: none;
	}
	:global(html[data-entering]) .topbar {
		opacity: 0;
		visibility: hidden;
		transform: translateY(-100%);
	}

	.topbar {
		/* Quick, as the reference's header (about a third of a second, most of it at the start). */
		transition:
			opacity 350ms ease-out,
			transform 350ms cubic-bezier(0.33, 1, 0.68, 1);
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		z-index: 5;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 1.25rem var(--gutter);
	}
	/* Phones: less above the logo (the status bar already sits above them). */
	@media (max-width: 640px) {
		.topbar {
			padding-top: 0.75rem;
		}
	}
</style>
