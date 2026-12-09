<script lang="ts">
	import type { Component } from 'svelte';
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';

	/**
	 * The site's one call-to-action button (Chris's pills): Begin and Details in the hero, and the button at
	 * the end of every page. Primary is the main way on; secondary, an alternative. The label is followed by
	 * an arrow sized to the text (1em less a little), so every button reads the same.
	 */
	let {
		variant = 'primary',
		icon: Icon = ArrowRight,
		iconStart: IconStart,
		el = $bindable(),
		class: cls = '',
		children,
		...rest
	}: HTMLAnchorAttributes & {
		variant?: 'primary' | 'secondary';
		/** The icon after the label; null for none. */
		icon?: Component<{ size?: string; strokeWidth?: number; 'aria-hidden'?: 'true' }> | null;
		/** An icon before the label instead (a way back: the arrow points where it goes). */
		iconStart?: Component<{ size?: string; strokeWidth?: number; 'aria-hidden'?: 'true' }>;
		el?: HTMLAnchorElement;
	} = $props();
</script>

<a bind:this={el} class="btn-{variant} {cls}" {...rest}>
	{#if IconStart}<IconStart size="0.9em" strokeWidth={2} aria-hidden="true" />{/if}
	{@render children?.()}
	{#if Icon}<Icon size="0.9em" strokeWidth={2} aria-hidden="true" />{/if}
</a>
