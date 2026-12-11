import { notebookPages } from './notebooks';

export interface PageRef {
	href: string;
	label: string;
}

const HOME: PageRef = { href: '/', label: 'Home' };

export function readingOrder(): PageRef[] {
	const pages: PageRef[] = [];
	for (let n = 1; n <= 5; n++) {
		pages.push({ href: `/week/${n}`, label: `Week ${n}: Lead-In` });
		pages.push({ href: `/week/${n}/materials`, label: `Week ${n}: Materials` });
		// The week's notebooks are steps of the course: each its own page, in lecture order.
		for (const nb of notebookPages.filter((p) => p.week === n)) pages.push({ href: nb.href, label: nb.label });
	}
	pages.push({ href: '/closing', label: 'Closing' });
	pages.push({ href: '/extras', label: 'Extras' });
	for (const nb of notebookPages.filter((p) => p.week === undefined)) pages.push({ href: nb.href, label: nb.label });
	return pages;
}

export function neighbors(href: string): { back: PageRef | null; next: PageRef | null } {
	const path = href.length > 1 ? href.replace(/\/+$/, '') : href;
	const order = readingOrder();
	// Home starts the course: Next is Week 1, so the navigator shows there too.
	if (path === '/') return { back: null, next: order[0] };
	const i = order.findIndex((p) => p.href === path);
	if (i < 0) return { back: null, next: null };
	// The ends loop back home: Back from Week 1, Next from Extras.
	return { back: i === 0 ? HOME : order[i - 1], next: order[i + 1] ?? HOME };
}
