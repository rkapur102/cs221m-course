/**
 * After Chris's cursor-proximity note for the week list (items near the cursor darken, to add contrast
 * where the list reads too light), in Rhea's simpler form: while a mouse or pen is over `node`, the one
 * item matching `items` nearest the pointer stays at full strength and every other item is marked
 * `data-dim` (lightened in CSS: app.css, or the list's own colors), no falloff, switching at once (no fade). Nearest is measured across and down, so of two
 * items on one row (a section's label and its first part) the one under the pointer wins. `partner`
 * names an item that stays at full strength with the chosen one (a part's section label). When the
 * pointer leaves, everything returns to full strength. Touch never triggers it, so phones always show
 * the list at full strength.
 */
export function proximity(node: HTMLElement, items: string | { items: string; partner?: (el: HTMLElement) => HTMLElement | null }) {
	let selector = typeof items === 'string' ? items : items.items;
	let partner = typeof items === 'string' ? undefined : items.partner;
	let x = 0;
	let y = 0;
	let raf = 0;
	let active = false;

	const targets = () => [...node.querySelectorAll<HTMLElement>(selector)];

	const update = () => {
		raf = 0;
		if (!active) return;
		const els = targets();
		// The item under the pointer, or the nearest one while it crosses a gap between items.
		let best: HTMLElement | undefined;
		let bestD = Infinity;
		for (const el of els) {
			const box = el.getBoundingClientRect();
			const dy = Math.max(0, box.top - y, y - box.bottom);
			const dx = Math.max(0, box.left - x, x - box.right);
			const d = Math.hypot(dx, dy);
			if (d < bestD) {
				bestD = d;
				best = el;
			}
		}
		const pair = best && partner ? partner(best) : null;
		for (const el of els) el.toggleAttribute('data-dim', !(el === best || el === pair));
	};

	const move = (e: PointerEvent) => {
		if (e.pointerType === 'touch') return;
		active = true;
		x = e.clientX;
		y = e.clientY;
		if (!raf) raf = requestAnimationFrame(update);
	};

	const reset = () => {
		active = false;
		if (raf) cancelAnimationFrame(raf);
		raf = 0;
		for (const el of targets()) el.removeAttribute('data-dim');
	};

	node.addEventListener('pointermove', move);
	node.addEventListener('pointerleave', reset);
	// The list moves under a still pointer when the page scrolls: follow it.
	const onScroll = () => {
		if (active && !raf) raf = requestAnimationFrame(update);
	};
	window.addEventListener('scroll', onScroll, { passive: true, capture: true });

	return {
		update(next: typeof items) {
			selector = typeof next === 'string' ? next : next.items;
			partner = typeof next === 'string' ? undefined : next.partner;
		},
		destroy() {
			reset();
			node.removeEventListener('pointermove', move);
			node.removeEventListener('pointerleave', reset);
			window.removeEventListener('scroll', onScroll, { capture: true });
		}
	};
}
