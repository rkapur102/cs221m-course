import { describe, it, expect } from 'vitest';
import { contentsFor, pageOf } from './contents';

describe('contentsFor', () => {
	it('lists homepage sections by view', () => {
		expect(contentsFor('self')[0].items.map((i) => i.label)).toEqual(['Course description', 'Schedule', 'Staff']);
		expect(contentsFor('enrolled')[0].items.map((i) => i.href)).toEqual([
			'/#about', '/#schedule', '/#staff', '/#logistics', '/#faq'
		]);
	});
	it('week headings open the lead-in, then list Materials and the real lectures', () => {
		const week2 = contentsFor('self').find((g) => g.heading === 'Week 2: Lead-In')!;
		expect(week2.href).toBe('/week/2');
		expect(week2.items).toEqual([
			{ href: '/week/2/materials', label: 'Materials' },
			{ href: '/week/2/materials#lecture-3', label: 'Behavioral analysis and input attribution', tag: 'Lecture 3' },
			{ href: '/notebooks/behavioral-analysis', label: 'Notebook' },
			{ href: '/week/2/materials#lecture-4', label: 'Probes for decoding activations', tag: 'Lecture 4' },
			{ href: '/notebooks/probes', label: 'Notebook' }
		]);
		// A lecture with two notebooks names each.
		const week5 = contentsFor('self').find((g) => g.heading === 'Week 5: Lead-In')!;
		expect(week5.items.filter((i) => i.href.startsWith('/notebooks/')).map((i) => i.label)).toEqual([
			'Notebook', 'Notebook 1', 'Notebook 2'
		]);
	});
	it('never uses made-up section numbers or repeated generic labels', () => {
		const items = contentsFor('enrolled').flatMap((g) => g.items);
		const labels = items.map((i) => i.label);
		expect(labels).not.toContain('Lead-In');
		// Only each week's Materials row and the notebook rows under their lectures share a name.
		const named = labels.filter((l) => l !== 'Notebook' && l !== 'Materials');
		expect(new Set(named).size).toBe(named.length);
	});
	it('continues the weeks with the guest and project sessions in the Course archive view only', () => {
		expect(contentsFor('self').map((g) => g.heading)).toEqual(['Home', 'Week 1: Lead-In', 'Week 2: Lead-In', 'Week 3: Lead-In', 'Week 4: Lead-In', 'Week 5: Lead-In', 'Closing', 'Extras']);
		const groups = contentsFor('enrolled');
		expect(groups.map((g) => g.heading)).toEqual([
			'Home', 'Week 1: Lead-In', 'Week 2: Lead-In', 'Week 3: Lead-In', 'Week 4: Lead-In', 'Week 5: Lead-In', 'Week 6', 'Week 7', 'Week 8', 'Week 9', 'Week 10', 'Closing', 'Extras'
		]);
		const week7 = groups.find((g) => g.heading === 'Week 7')!;
		expect(week7.href).toBe('/#schedule-week-7');
		expect(week7.items).toEqual([
			{ href: '/#schedule-week-7', label: 'David Bau', tag: 'Guest' },
			{ href: '/#schedule-week-7', label: 'Midpoint check-in', tag: 'Project' }
		]);
		const week9 = groups.find((g) => g.heading === 'Week 9')!;
		expect(week9.items.map((i) => i.label)).toEqual(['Jack Lindsey']);
		expect(groups.find((g) => g.heading === 'Week 10')!.items.at(-1)).toEqual({
			href: '/#schedule-week-10', label: 'Presentations', tag: 'Project'
		});
	});
	it('ends with the wrap-up pages, Extras listing its notebooks', () => {
		const groups = contentsFor('self');
		expect(groups.slice(-2).map((g) => g.href)).toEqual(['/closing', '/extras']);
		expect(groups.at(-1)!.items).toEqual([
			{ href: '/extras#topic-1', label: 'Pragmatic inference and Rational Speech Acts', tag: 'Topic 1' },
			{ href: '/notebooks/rsa-pragmatics', label: 'Notebook' },
			{ href: '/extras#topic-2', label: 'Sparse autoencoders', tag: 'Topic 2' },
			{ href: '/notebooks/sparse-autoencoders', label: 'Notebook' }
		]);
	});
	it('gives Logistics and the FAQ their parts in the Course archive view', () => {
		const home = contentsFor('enrolled')[0].items;
		expect(home.find((i) => i.label === 'Logistics')!.children!.map((c) => c.href)).toEqual([
			'/#logistics-office-hours', '/#logistics-coursework', '/#logistics-syllabus'
		]);
		expect(home.find((i) => i.href === '/#faq')!.children!.map((c) => c.href)).toEqual([
			'/#faq-enrolling', '/#faq-auditing', '/#faq-missing-lectures', '/#faq-recordings'
		]);
		expect(contentsFor('self')[0].items.some((i) => i.children)).toBe(false);
	});
	it('pageOf drops the section', () => {
		expect(pageOf('/week/2/materials#lecture-3')).toBe('/week/2/materials');
		expect(pageOf('/#faq')).toBe('/');
	});
});
