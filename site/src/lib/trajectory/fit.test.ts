import { describe, expect, it } from 'vitest';

// No DOM here: a stand-in canvas whose label metrics are about Geologica's at 100px.
(globalThis as any).document ??= {
	createElement: () => ({
		getContext: () => ({ font: '', textBaseline: '', measureText: () => ({ actualBoundingBoxAscent: 72, actualBoundingBoxDescent: 2, actualBoundingBoxRight: 240 }) })
	}),
	fonts: { check: () => false }
};
import { project } from './projection';
import { BASE_YAW, PITCH, PERSP, cloudPoints, fitTurn, frameFor, scaleFor, storyPoints } from './scene';
import { homeStoryIds } from '../course';

/** The lowest y (topmost edge) any cloud dot reaches on screen over a full turn, after the fit's shift. */
function cloudTop(w: number, h: number) {
	const stories = homeStoryIds.map((id) => storyPoints(id));
	const { zoom, shift } = fitTurn(w, h, stories);
	const { radius } = frameFor(true, stories);
	const opts = { pitch: PITCH, persp: PERSP, scale: scaleFor(true, zoom, radius) };
	let top = Infinity;
	let bottom = -Infinity;
	let worstYaw = 0;
	for (let k = 0; k < 720; k++) {
		const yaw = BASE_YAW + (k / 720) * 2 * Math.PI;
		for (const p of cloudPoints) {
			const q = project(p, yaw, { w, h }, opts);
			const r = 1.7 * (1 + 0.12 * q.depth);
			if (q.y + shift - r < top) {
				top = q.y + shift - r;
				worstYaw = k;
			}
			bottom = Math.max(bottom, q.y + shift + r);
		}
	}
	return { top, bottom, worstYaw };
}

describe('homepage plots fit their box over a whole turn', () => {
	for (const [w, h] of [
		[445, 430],
		[445, 323],
		[361, 347]
	]) {
		it(`${w}x${h}`, () => {
			const { top, bottom } = cloudTop(w, h);
			expect(top).toBeGreaterThanOrEqual(-0.5);
			expect(bottom).toBeLessThanOrEqual(h + 0.5);
		});
	}
});
