import { error } from '@sveltejs/kit';
import { notebookPage, notebookPages } from '../../../lib/notebooks';
import { renderNotebook } from '../../../lib/server/notebook';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => notebookPages.map((p) => ({ slug: p.slug }));

export const load: PageServerLoad = ({ params }) => {
	const page = notebookPage(params.slug);
	if (!page) error(404, 'Not found');
	return { slug: page.slug, nb: renderNotebook(page.file) };
};
