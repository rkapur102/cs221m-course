import { error } from '@sveltejs/kit';
import { notebookPage, notebookPages } from '../../../lib/notebooks';
import { renderNotebook } from '../../../lib/server/notebook';
import { href } from '../../../lib/paths';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => notebookPages.map((p) => ({ slug: p.slug }));

export const load: PageServerLoad = ({ params }) => {
	const page = notebookPage(params.slug);
	if (!page) error(404, 'Not found');
	const nb = renderNotebook(page.file);
	// The notebook's own figures are served beside the page (the [asset] route), under the site's base path.
	const at = href(`/notebooks/${page.slug}/`);
	const blocks = nb.blocks.map((b) => (b.t === 'md' ? { ...b, html: b.html.replaceAll('NBASSET/', at) } : b));
	return { slug: page.slug, nb: { ...nb, blocks } };
};
