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
	let live = $state(false);

	/** The chart at the size the notebook drew it in Colab (its layout's width and height, else its saved image's
	    proportions), narrowed with its shape kept only where the column is narrower. */
	function chartSize(layout: { width?: number; height?: number }): { w: number; h: number } {
		const room = box.parentElement!.clientWidth;
		if (layout.width && layout.height) {
			const w = Math.min(room, layout.width);
			return { w, h: Math.round((w * layout.height) / layout.width) };
		}
		if (width && height) return { w: room, h: Math.round((room * height) / width) };
		return { w: room, h: layout.height ?? 450 };
	}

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
				const size = chartSize(fig.layout ?? {});
				box.style.maxWidth = `${size.w}px`;
				const layout = {
					...fig.layout,
					width: undefined,
					autosize: true,
					height: size.h,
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

	.plot {
		margin: 0 auto;
	}

	img {
		display: block;
		max-width: 100%;
		height: auto;
		margin: 0 auto;
	}
</style>
