import { dev } from '$app/environment';
import type { Handle } from '@sveltejs/kit';

/** Dev server only: skip the hide-until-ready guard in app.html (see the note there). Prerendering is not dev, so the built site keeps it. */
export const handle: Handle = ({ event, resolve }) =>
	dev
		? resolve(event, {
				transformPageChunk: ({ html }) => html.replace('var hideUntilReady = true;', 'var hideUntilReady = false;')
			})
		: resolve(event);
