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
	let frame: HTMLDivElement;
	let live = $state(false);
	/** The size the notebook drew the chart at, when it set one; the chart is drawn at that size and scaled. */
	let native = $state<{ w: number; h: number } | null>(null);
	let room = $state(0);
	const scale = $derived(native ? Math.min(1, room / native.w) : 1);

	$effect(() => {
		// On a touch screen a chart without a saved picture still draws, but as a still image, so a finger on it
		// scrolls the page.
		const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
		if (!fine && src) return;
		let gone = false;
		const ro = new ResizeObserver(() => (room = frame.parentElement!.clientWidth));
		ro.observe(frame.parentElement!);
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
				const own = fig.layout ?? {};
				const style = {
					font: { ...own.font, family: font, color: '#1a1a1a' },
					paper_bgcolor: 'rgba(0,0,0,0)',
					plot_bgcolor: own.plot_bgcolor ?? 'rgba(0,0,0,0)'
				};
				room = frame.parentElement!.clientWidth;
				if (own.width && own.height) {
					// As Colab draws it, at the notebook's size; where the column is narrower the whole chart,
					// type included, is scaled down together (as its saved image is), so the plot is never crushed.
					native = { w: own.width, h: own.height };
					await Plotly.newPlot(box, fig.data, { ...own, ...style, autosize: false }, { displayModeBar: false, scrollZoom: false, staticPlot: !fine });
				} else {
					// No size set: the column's width, at the saved image's proportions.
					const h = width && height ? Math.round((room * height) / width) : (own.height ?? 450);
					await Plotly.newPlot(box, fig.data, { ...own, ...style, width: undefined, autosize: true, height: h }, { displayModeBar: false, responsive: true, scrollZoom: false, staticPlot: !fine });
				}
				live = true;
			},
			{ rootMargin: '400px 0px' }
		);
		io.observe(frame);
		return () => {
			gone = true;
			io.disconnect();
			ro.disconnect();
		};
	});
</script>

<figure class="chart" class:live>
	{#if src && !live}
		<img {src} {width} {height} alt="" loading="lazy" decoding="async" />
	{/if}
	<div
		class="frame"
		bind:this={frame}
		style:width={native ? `${native.w * scale}px` : undefined}
		style:height={native ? `${native.h * scale}px` : undefined}
	>
		<div class="plot" bind:this={box} style:transform={native && scale < 1 ? `scale(${scale})` : undefined}></div>
	</div>
</figure>

<style>
	.chart {
		margin: 0;
	}

	.frame {
		margin: 0 auto;
	}

	.plot {
		transform-origin: 0 0;
	}

	img {
		display: block;
		max-width: 100%;
		height: auto;
		margin: 0 auto;
	}
</style>
