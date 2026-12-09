import { animate, cubicBezier } from './trajectory/animate';

/** The opening spin: a quick start and a long, gentle slow-down to nothing. The plots' slow turn runs
 *  underneath it the whole time, so as the spin fades out only the slow turn is left, with no hand-off. */
const spinEase = cubicBezier(0.45, 0, 0.1, 1);

export type IntroPhase = 'drawing' | 'spinning' | 'done';

interface ArrivalInfo {
	/** SvelteKit navigation type: 'enter' on load, 'link', 'goto', 'popstate', ... */
	type: string;
	/** Path navigated from, or null on first load. */
	fromPath: string | null;
	toPath: string;
	hash: string;
	reduced: boolean;
}

/**
 * Whether the homepage intro should play for this arrival: on load, or when coming from another route.
 * Never for reduced motion, a hash target, Back/Forward, or in-page navigation while already on the page.
 */
export function shouldPlayIntro({ type, fromPath, toPath, hash, reduced }: ArrivalInfo): boolean {
	if (reduced || hash !== '' || type === 'popstate') return false;
	return fromPath === null || fromPath !== toPath;
}

interface IntroOptions {
	drawMs?: number;
	spinMs?: number;
	onDone?: () => void;
	/** Called only when the intro runs to its end on its own, never after skip(). */
	onComplete?: () => void;
}

/**
 * Drives the homepage intro: a draw-in with one slow, synchronized spin running alongside it, then done.
 * `skip()` jumps straight to the finished state; repeated calls are harmless.
 */
export class IntroController {
	phase = $state<IntroPhase>('drawing');
	/** Linear draw-in progress, 0..1. Callers apply their own easing. */
	progress = $state(0);
	/** Eased spin progress, 0..1 (one full turn). Back to 0 once done. */
	spin = $state(0);

	#ctrl = new AbortController();
	#drawMs: number;
	#spinMs: number;
	#onDone?: () => void;
	#onComplete?: () => void;

	constructor({ drawMs = 2200, spinMs = 1800, onDone, onComplete }: IntroOptions = {}) {
		this.#onComplete = onComplete;
		this.#drawMs = drawMs;
		this.#spinMs = spinMs;
		this.#onDone = onDone;
	}

	async start(): Promise<void> {
		const { signal } = this.#ctrl;
		if (this.phase === 'done' || signal.aborted) return;
		const spinning = animate(this.#spinMs, (t) => (this.spin = t), {
			ease: spinEase,
			signal
		});
		await animate(this.#drawMs, (t) => (this.progress = t), { ease: (t) => t, signal });
		if (!signal.aborted) this.phase = 'spinning';
		await spinning;
		const natural = !signal.aborted;
		this.#finish();
		if (natural) this.#onComplete?.();
	}

	skip(): void {
		this.#ctrl.abort();
		this.#finish();
	}

	#finish() {
		if (this.phase === 'done') return;
		this.progress = 1;
		this.spin = 0;
		this.phase = 'done';
		this.#onDone?.();
	}
}
