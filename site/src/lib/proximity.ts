/**
 * After Chris's cursor-proximity note for the week list (items near the cursor darken, to add contrast
 * where the list reads too light), in Rhea's simpler form: while a mouse or pen is over `node`, the one
 * item matching `items` nearest the pointer stays at full strength and every other item lightens to
 * `FLOOR`, no falloff, switching at once (no fade). When the pointer leaves, everything returns to full
 * strength. Touch never triggers it, so phones always show the list at full strength.
 */
const FLOOR = 0.45;

export function proximity(node: HTMLElement, items: string) {
	let selector = items;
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
			const d = Math.max(0, box.top - y, y - box.bottom);
			if (d < bestD) {
				bestD = d;
				best = el;
			}
		}
		for (const el of els) el.style.opacity = el === best ? '' : String(FLOOR);
	};

	const move = (e: PointerEvent) => {
		if (e.pointerType === 'touch') return;
		active = true;
		y = e.clientY;
		if (!raf) raf = requestAnimationFrame(update);
	};

	const reset = () => {
		active = false;
		if (raf) cancelAnimationFrame(raf);
		raf = 0;
		for (const el of targets()) el.style.opacity = '';
	};

	node.addEventListener('pointermove', move);
	node.addEventListener('pointerleave', reset);
	// The list moves under a still pointer when the page scrolls: follow it.
	const onScroll = () => {
		if (active && !raf) raf = requestAnimationFrame(update);
	};
	window.addEventListener('scroll', onScroll, { passive: true, capture: true });

	return {
		update(next: string) {
			selector = next;
		},
		destroy() {
			reset();
			node.removeEventListener('pointermove', move);
			node.removeEventListener('pointerleave', reset);
			window.removeEventListener('scroll', onScroll, { capture: true });
		}
	};
}
