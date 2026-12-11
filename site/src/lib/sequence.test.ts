import { describe, it, expect } from 'vitest';
import { readingOrder, neighbors } from './sequence';

describe('sequence', () => {
	it('orders the pages', () => {
		expect(readingOrder().map((p) => p.href)).toEqual([
			'/week/1', '/week/1/materials', '/notebooks/review-of-lms',
			'/week/2', '/week/2/materials', '/notebooks/behavioral-analysis', '/notebooks/probes',
			'/week/3', '/week/3/materials', '/notebooks/interventions',
			'/week/4', '/week/4/materials', '/notebooks/causal-mediation-analysis', '/notebooks/causal-abstraction-i',
			'/week/5', '/week/5/materials', '/notebooks/counterfactual-design', '/notebooks/causal-abstraction-ii',
			'/notebooks/automated-causal-interpretability',
			'/closing', '/extras', '/notebooks/rsa-pragmatics', '/notebooks/sparse-autoencoders'
		]);
	});
	it('steps through each week\'s notebooks after its materials', () => {
		expect(neighbors('/week/2/materials').next).toMatchObject({ href: '/notebooks/behavioral-analysis', label: 'Lecture 3: Notebook' });
		expect(neighbors('/notebooks/probes').next).toMatchObject({ href: '/week/3', label: 'Week 3: Lead-In' });
		expect(neighbors('/notebooks/causal-abstraction-ii').back?.label).toBe('Lecture 9: Notebook');
		expect(neighbors('/notebooks/causal-abstraction-ii').next?.label).toBe('Lecture 10: Notebook 2');
		expect(neighbors('/extras').next).toMatchObject({ href: '/notebooks/rsa-pragmatics', label: 'Topic 1: Notebook' });
		expect(neighbors('/notebooks/sparse-autoencoders').next).toMatchObject({ href: '/', label: 'Home' });
	});
	it('finds neighbors', () => {
		expect(neighbors('/week/1')).toEqual({
			back: { href: '/', label: 'Home' },
			next: expect.objectContaining({ href: '/week/1/materials' })
		});
		expect(neighbors('/')).toMatchObject({ back: null, next: { href: '/week/1' } });
		expect(neighbors('/week/3/materials')).toMatchObject({ back: { href: '/week/3' }, next: { href: '/notebooks/interventions' } });
		expect(neighbors('/week/2').next?.label).toBe('Week 2: Materials');
		expect(neighbors('/week/1').back?.label).toBe('Home');
		expect(neighbors('/week/2/materials').back?.label).toBe('Week 2: Lead-In');
		expect(neighbors('/closing').next?.label).toBe('Extras');
		expect(neighbors('/extras').back?.label).toBe('Closing');
		expect(neighbors('/week/3/materials/')).toMatchObject({ back: { href: '/week/3' } });
	});
});
