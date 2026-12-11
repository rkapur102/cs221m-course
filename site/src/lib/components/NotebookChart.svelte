<script lang="ts">
	/**
	 * A notebook's Plotly chart. Its saved image shows at once; when the chart nears the screen, plotly.js (what
	 * Colab draws these with) loads, once per page, and the live chart takes the image's place, so its points
	 * answer the pointer as they do in Colab. Set in the site's type, on the page's own background.
	 *
	 * Only where there is a pointer to hover with: on touch screens the live chart adds nothing, and these
	 * charts, drawn for a wide notebook, crush their plot into a phone's column, so the saved image (scaled
	 * as a whole) stays. By the device, not the window's width.
	 */
	let { data, src, width, height }: { data: string; src?: string; width?: number; height?: number } = $props();

	let box: HTMLDivElement;

	/** The chart's own proportions (as the notebook sized it, else as its saved image is) at the width the page
	    gives it, so a chart drawn 1200 by 800 in Colab keeps its shape in a phone's column. */
	function chartHeight(layout: { width?: number; height?: number }): number {
		const w = box.clientWidth;
		if (layout.width && layout.height) return Math.round((w * layout.height) / layout.width);
		if (layout.height) return layout.height;
		if (width && height) return Math.round((w * height) / width);
		return 450;
	}
	let live = $state(false);

	$effect(() => {
		if (!matchMedia('(hover: hover) and (pointer: fine)').matches && src) return;
		let gone = false;
		const io = new IntersectionObserver(
			async (entries) => {
				if (!entries.some((e) => e.isIntersecting)) return;
				io.disconnect();
				const [{ default: Plotly }, fig] = await Promise.all([
					import('plotly.js-dist-min'),
					fetch(data).then((r) => r.json())
				]);
				if (gone) return;
				const font = getComputedStyle(document.documentElement).getPropertyValue('--font-body');
				const layout = {
					...fig.layout,
					width: undefined,
					autosize: true,
					height: chartHeight(fig.layout ?? {}),
					font: { ...fig.layout?.font, family: font, color: '#1a1a1a' },
					paper_bgcolor: 'rgba(0,0,0,0)',
					plot_bgcolor: fig.layout?.plot_bgcolor ?? 'rgba(0,0,0,0)'
				};
				await Plotly.newPlot(box, fig.data, layout, { displayModeBar: false, responsive: true, scrollZoom: false });
				live = true;
			},
			{ rootMargin: '400px 0px' }
		);
		io.observe(box);
		return () => {
			gone = true;
			io.disconnect();
		};
	});
</script>

<figure class="chart" class:live>
	{#if src && !live}
		<img {src} {width} {height} alt="" loading="lazy" decoding="async" />
	{/if}
	<div class="plot" bind:this={box}></div>
</figure>

<style>
	.chart {
		margin: 0;
	}

	img {
		display: block;
		max-width: 100%;
		height: auto;
		margin: 0 auto;
	}
</style>
