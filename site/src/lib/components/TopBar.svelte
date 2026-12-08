<script lang="ts">
	import TrajectoryLogo from './TrajectoryLogo.svelte';
	import ViewToggle from './ViewToggle.svelte';

	let { storyId }: { storyId: string } = $props();
</script>

<nav class="topbar" aria-label="Site">
	<TrajectoryLogo {storyId} />
	<ViewToggle />
</nav>

<style>
	/* On arrival at the site, hidden until the homepage intro or a lead-in's drawing ends; then it fades in with the page. */
	:global(html[data-entering]) .topbar {
		opacity: 0;
		visibility: hidden;
	}

	.topbar {
		transition: opacity 700ms ease;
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
</style>
