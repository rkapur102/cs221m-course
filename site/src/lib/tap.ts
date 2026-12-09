/**
 * Touch feedback for the controls that light up on hover with a mouse (the soft orange fill behind the
 * logo and the navigator's arrows, the tint on schedule rows). Phones cannot hover, and iOS Safari does
 * not apply :active by default, so a tap marks the control with `.tapped` while the finger is down and
 * for a moment after (TAP_HOLD_MS), then lets it fade out the way a hover ends. Mice and pens keep :hover.
 */
const SELECTOR = '[data-tap]';
const TAP_HOLD_MS = 300;

export function installTapFeedback(): () => void {
	let current: Element | null = null;
	let timer = 0;

	const clear = () => {
		current?.classList.remove('tapped');
		current = null;
	};
	const down = (e: PointerEvent) => {
		if (e.pointerType !== 'touch') return;
		const el = (e.target as Element | null)?.closest?.(SELECTOR) ?? null;
		if (!el) return;
		clearTimeout(timer);
		clear();
		current = el;
		el.classList.add('tapped');
	};
	const up = () => {
		if (!current) return;
		clearTimeout(timer);
		timer = window.setTimeout(clear, TAP_HOLD_MS);
	};

	document.addEventListener('pointerdown', down, { passive: true });
	document.addEventListener('pointerup', up, { passive: true });
	document.addEventListener('pointercancel', up, { passive: true });
	return () => {
		clearTimeout(timer);
		clear();
		document.removeEventListener('pointerdown', down);
		document.removeEventListener('pointerup', up);
		document.removeEventListener('pointercancel', up);
	};
}
