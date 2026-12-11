import { type Lecture, extras, guestParts, lectureAnchor, lectureLabel, scheduleFor, scheduleWeekAnchor, weeks } from './course';
import type { View } from './view.svelte.ts';
import { notebookPages } from './notebooks';

export interface ContentsItem {
	href: string;
	label: string;
	/** Tag before the label, in the site's own terms (e.g. "Lecture 3", "Guest"). */
	tag?: string;
	/** Parts of this section, each linking to its own spot (e.g. Logistics > Syllabus). */
	children?: ContentsItem[];
	/** Name in the contents' label column, when the section has parts and its full label is too long there. */
	short?: string;
}

export interface ContentsGroup {
	heading: string;
	/** When set, the heading itself links here (each week's heading opens its lead-in). */
	href?: string;
	items: ContentsItem[];
}

/** A lecture's notebook pages, as rows under it (no tag, so they sit under its title): "Notebook", or, where
    a lecture has two, "Notebook 1" and "Notebook 2". */
function notebookRows(lecture: Lecture): ContentsItem[] {
	const pages = notebookPages.filter((p) => p.lecture === lecture);
	return pages.map((p, i) => ({ href: p.href, label: pages.length > 1 ? `Notebook ${i + 1}` : 'Notebook' }));
}

/** The page an href points at, without its #section. */
export function pageOf(href: string): string {
	return href.split('#')[0] || '/';
}

/**
 * The floating navigator's table of contents. Weeks list their real lectures (linking into the
 * materials page); the homepage sections and guest lectures follow the view.
 */
export function contentsFor(view: View): ContentsGroup[] {
	const enrolled = view === 'enrolled';
	const groups: ContentsGroup[] = [
		{
			heading: 'Home',
			href: '/',
			items: [
				{ href: '/#about', label: 'Course description' },
				// One order for both views; the archive adds Logistics and the FAQ at the end.
				{ href: '/#schedule', label: 'Schedule' },
				{ href: '/#staff', label: 'Staff' },
				...(enrolled
					? [
							{
								href: '/#logistics',
								label: 'Logistics',
								children: [
									{ href: '/#logistics-office-hours', label: 'Office hours' },
									{ href: '/#logistics-coursework', label: 'Coursework' },
									{ href: '/#logistics-syllabus', label: 'Syllabus' }
								]
							}
						]
					: []),
				...(enrolled
					? [
							{
								href: '/#faq',
								label: 'Frequently asked questions',
								short: 'FAQ',
								children: [
									{ href: '/#faq-enrolling', label: 'Enrolling after applying' },
									{ href: '/#faq-auditing', label: 'Auditing' },
									{ href: '/#faq-missing-lectures', label: 'Missing lectures' },
									{ href: '/#faq-recordings', label: 'Recordings' }
								]
							}
						]
					: [])
			]
		}
	];
	for (const w of weeks) {
		groups.push({
			// Named for the page it opens, as the navigator's bar names it.
			heading: `Week ${w.n}: Lead-In`,
			href: `/week/${w.n}`,
			// In the course's order: the lead-in (the heading), its Materials page, then each lecture on that page
			// with its notebooks under it.
			items: [
				{ href: `/week/${w.n}/materials`, label: 'Materials' },
				...w.lectures.flatMap((l) => [
					{ href: `/week/${w.n}/materials#lecture-${l.num}`, label: l.title, tag: `Lecture ${l.num}` },
					...notebookRows(l)
				])
			]
		});
	}
	// Course archive view: the guest weeks continue the course's own week numbering, as on the schedule. Each week
	// heading and each session under it jump to the top of that week's row.
	const byWeek = new Map<number, ContentsItem[]>();
	for (const row of scheduleFor(view).guestRows) {
		const parts = guestParts(row.title);
		if (!parts.label) continue; // e.g. "No lecture (Memorial Day)"
		const items = byWeek.get(row.week) ?? [];
		items.push({
			href: `/#${scheduleWeekAnchor(row.week)}`,
			label: parts.name,
			tag: parts.label === 'Guest lecture' ? 'Guest' : parts.label
		});
		byWeek.set(row.week, items);
	}
	for (const [n, items] of byWeek) groups.push({ heading: `Week ${n}`, href: `/#${scheduleWeekAnchor(n)}`, items });
	// The wrap-up pages as headings, like the weeks' lead-ins; Extras lists its notebooks as a week lists lectures.
	groups.push({ heading: 'Closing', href: '/closing', items: [] });
	groups.push({
		heading: 'Extras',
		href: '/extras',
		items: extras.flatMap((x) => [
			{ href: `/extras#${lectureAnchor(x)}`, label: x.title, tag: lectureLabel(x) },
			...notebookRows(x)
		])
	});
	return groups;
}
