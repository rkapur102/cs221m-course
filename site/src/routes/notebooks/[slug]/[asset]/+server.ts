import { error } from '@sveltejs/kit';
import { notebookPage, notebookPages } from '../../../../lib/notebooks';
import { notebookAsset, notebookAssetNames } from '../../../../lib/server/notebook';
import type { EntryGenerator, RequestHandler } from './$types';

// A notebook's figures and chart data, each a file of its own (written out at build time).
export const prerender = true;

export const entries: EntryGenerator = () =>
	notebookPages.flatMap((p) => notebookAssetNames(p.file).map((asset) => ({ slug: p.slug, asset })));

export const GET: RequestHandler = ({ params }) => {
	const page = notebookPage(params.slug);
	const asset = page && notebookAsset(page.file, params.asset);
	if (!asset) error(404, 'Not found');
	return new Response(asset.body as BodyInit, { headers: { 'content-type': asset.type } });
};
