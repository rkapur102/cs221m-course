export function easeInOutCubic(t: number): number {
	return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** The plots' slow idle turn: one full turn every 150 seconds. */
export const IDLE_TURNS_PER_SECOND = 1 / 150;

/** A CSS-style cubic-bezier easing (x1, y1, x2, y2), solved for y at each t. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
	const at = (a: number, b: number, u: number) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
	const slope = (a: number, b: number, u: number) => 3 * a * (1 - u) ** 2 + 6 * (b - a) * u * (1 - u) + 3 * (1 - b) * u * u;
	return (t) => {
		if (t <= 0) return 0;
		if (t >= 1) return 1;
		let u = t;
		for (let i = 0; i < 8; i++) {
			const d = slope(x1, x2, u);
			if (Math.abs(d) < 1e-6) break;
			u -= (at(x1, x2, u) - t) / d;
		}
		// Bisection if Newton strayed.
		if (!(u >= 0 && u <= 1) || Math.abs(at(x1, x2, u) - t) > 1e-4) {
			let lo = 0;
			let hi = 1;
			for (let i = 0; i < 30; i++) {
				u = (lo + hi) / 2;
				if (at(x1, x2, u) < t) lo = u;
				else hi = u;
			}
		}
		return at(y1, y2, u);
	};
}

export function prefersReducedMotion(): boolean {
	return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Calls `onFrame` with eased progress from 0 to 1 over `durationMs`.
 * Under reduced motion, or when aborted, it calls `onFrame(1)` once and resolves.
 */
export function animate(
	durationMs: number,
	onFrame: (t: number) => void,
	opts: { ease?: (t: number) => number; signal?: AbortSignal } = {}
): Promise<void> {
	const { ease = easeInOutCubic, signal } = opts;
	if (prefersReducedMotion() || signal?.aborted || durationMs <= 0) {
		onFrame(1);
		return Promise.resolve();
	}
	return new Promise((resolve) => {
		let raf = 0;
		let done = false;
		const start = performance.now();
		const finish = () => {
			if (done) return;
			done = true;
			cancelAnimationFrame(raf);
			signal?.removeEventListener('abort', finish);
			onFrame(1);
			resolve();
		};
		const tick = (now: number) => {
			if (done) return;
			const t = Math.min(1, (now - start) / durationMs);
			if (t >= 1) return finish();
			onFrame(ease(t));
			raf = requestAnimationFrame(tick);
		};
		signal?.addEventListener('abort', finish);
		raf = requestAnimationFrame(tick);
	});
}
