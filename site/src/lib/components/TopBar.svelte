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
	/* Hidden while the homepage intro plays; fades in once with the page, the navigator and the hero buttons. */
	:global(html[data-intro='playing']) .topbar {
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
