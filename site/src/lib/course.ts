import type { View } from './view.svelte.ts';


export interface Reading {
	authors: string;
	year: string;
	title: string;
	url: string;
}

export interface Notebook {
	label?: string;
	/** Its name in the schedule's Notebooks list, where a lecture has more than one. */
	title?: string;
	file: string;
}

export interface Lecture {
	num: number;
	/** Shown instead of "Lecture N", e.g. "Notebook". */
	label?: string;
	title: string;
	date: string;
	notebooks: Notebook[];
	slides: boolean;
	readings: Reading[];
}

export interface Week {
	n: 1 | 2 | 3 | 4 | 5;
	/** filename in bridging/ */
	bridging: string;
	storyId: string;
	lectures: Lecture[];
}

export interface ScheduleRow {
	week: number;
	date: string;
	title: string;
	link?: { label: string; url: string };
	readings?: Reading[];
}

const REPO = 'rkapur102/cs221m-course';

export function colabUrl(file: string): string {
	return `https://colab.research.google.com/github/${REPO}/blob/main/${file}`;
}

export function lectureLabel(lec: Lecture): string {
	return lec.label ?? `Lecture ${lec.num}`;
}

/** Where a lecture sits on its materials page (or the Extras page), for the navigator's contents. */
export function lectureAnchor(lec: Lecture): string {
	return lec.label ? lec.label.toLowerCase().replace(/\s+/g, '-') : `lecture-${lec.num}`;
}

/** The period that closes a citation, unless its title already ends in . ? or ! */
export function citeEnd(title: string): string {
	return /[.?!]$/.test(title.trim()) ? '' : '.';
}

/** Split a guest-week row into the schedule's label column and the text beside it. */
export function guestParts(title: string): { label: string; name: string } {
	const guest = /^Guest lecture:\s*(.+)$/.exec(title);
	if (guest) return { label: 'Guest lecture', name: guest[1] };
	if (title === 'Mid-project check-in') return { label: 'Project', name: 'Midpoint check-in' };
	if (title === 'Project presentations') return { label: 'Project', name: 'Presentations' };
	return { label: '', name: title };
}

/** Anchor id for a guest week's row on the homepage schedule, e.g. "schedule-week-6". */
export function scheduleWeekAnchor(n: number): string {
	return `schedule-week-${n}`;
}

/** Slides PDFs are served by the site itself (site/static/materials links to the repo's materials/). */
export function slidesUrl(n: number): string {
	return `/materials/${String(n).padStart(2, '0')}_slides.pdf`;
}

export const weeks: Week[] = [
	{
		n: 1,
		bridging: '00_into_week_1.md',
		storyId: '2023196',
		lectures: [
		{
			num: 1,
			title: 'Introduction',
			date: 'Mon. March 30',
			notebooks: [],
			slides: true,
			readings: [
			]
		},
		{
			num: 2,
			title: 'Review of language models',
			date: 'Wed. April 1',
			notebooks: [{ file: '02_review_of_lms.ipynb' }],
			slides: true,
			readings: [
				{ authors: 'Rush et al.', year: '2018', title: 'The Annotated Transformer', url: 'https://nlp.seas.harvard.edu/annotated-transformer/' },
				{ authors: 'Elhage et al.', year: '2021', title: 'A Mathematical Framework for Transformer Circuits', url: 'https://transformer-circuits.pub/2021/framework/index.html' },
			]
		}
		]
	},
	{
		n: 2,
		bridging: '01_week_1_to_week_2.md',
		storyId: '942571',
		lectures: [
		{
			num: 3,
			title: 'Behavioral analysis and input attribution',
			date: 'Mon. April 6',
			notebooks: [{ file: '03_behavioral_analysis.ipynb' }],
			slides: true,
			readings: [
				{ authors: 'McCoy et al.', year: '2019', title: 'Right for the Wrong Reasons: Diagnosing Syntactic Heuristics in Natural Language Inference', url: '/materials/papers/mccoy2019-right-for-wrong-reasons.pdf' },
				{ authors: 'Jia & Liang', year: '2017', title: 'Adversarial Examples for Evaluating Reading Comprehension Systems', url: '/materials/papers/jia2017-adversarial-reading-comprehension.pdf' },
				{ authors: 'Zheng et al.', year: '2024', title: 'Large Language Models Are Not Robust Multiple Choice Selectors', url: '/materials/papers/zheng2024-multiple-choice-selectors.pdf' },
				{ authors: 'Mirzadeh et al.', year: '2025', title: 'GSM-Symbolic: Understanding the Limitations of Mathematical Reasoning in Large Language Models', url: '/materials/papers/mirzadeh2025-gsm-symbolic.pdf' },
				{ authors: 'Sundararajan et al.', year: '2017', title: 'Axiomatic Attribution for Deep Networks', url: '/materials/papers/sundararajan2017-integrated-gradients.pdf' },
			]
		},
		{
			num: 4,
			title: 'Probes for decoding activations',
			date: 'Wed. April 8',
			notebooks: [{ file: '04_probes.ipynb' }],
			slides: true,
			readings: [
				{ authors: 'Wendler et al.', year: '2024', title: 'Do Llamas Work in English? On the Latent Language of Multilingual Transformers', url: '/materials/papers/wendler2024-llamas-english.pdf' },
				{ authors: 'Tenney et al.', year: '2019', title: 'BERT Rediscovers the Classical NLP Pipeline', url: '/materials/papers/tenney2019-bert-pipeline.pdf' },
				{ authors: 'Marks & Tegmark', year: '2024', title: 'The Geometry of Truth: Emergent Linear Structure in Large Language Model Representations of True/False Datasets', url: '/materials/papers/marks2024-geometry-of-truth.pdf' },
			]
		}
		]
	},
	{
		n: 3,
		bridging: '02_week_2_to_week_3.md',
		storyId: '1670970',
		lectures: [
		{
			num: 5,
			title: 'Causal methods for interpretability',
			date: 'Mon. April 13',
			notebooks: [],
			slides: true,
			readings: [
				{ authors: 'Vig et al.', year: '2020', title: 'Investigating Gender Bias in Language Models Using Causal Mediation Analysis', url: '/materials/papers/vig2020-gender-bias.pdf' },
				{ authors: 'Geiger et al.', year: '2021', title: 'Causal Abstractions of Neural Networks', url: '/materials/papers/geiger2021-causal-abstractions.pdf' },
			]
		},
		{
			num: 6,
			title: 'Interventions for steering activations',
			date: 'Wed. April 15',
			notebooks: [{ file: '06_interventions.ipynb' }],
			slides: true,
			readings: [
				{ authors: 'Ravfogel et al.', year: '2020', title: 'Null It Out: Guarding Protected Attributes by Iterative Nullspace Projection', url: '/materials/papers/ravfogel2020-null-it-out.pdf' },
				{ authors: 'Geva et al.', year: '2023', title: 'Dissecting Recall of Factual Associations in Auto-Regressive Language Models', url: '/materials/papers/geva2023-dissecting-recall.pdf' },
				{ authors: 'Meng et al.', year: '2022', title: 'Locating and Editing Factual Associations in GPT', url: '/materials/papers/meng2022-locating-editing.pdf' },
				{ authors: 'Wu et al.', year: '2024', title: 'ReFT: Representation Finetuning for Language Models', url: '/materials/papers/wu2024-reft.pdf' },
			]
		}
		]
	},
	{
		n: 4,
		bridging: '03_week_3_to_week_4.md',
		storyId: '1692290',
		lectures: [
		{
			num: 7,
			title: 'Causal mediation analysis',
			date: 'Mon. April 20',
			notebooks: [{ file: '07_causal_mediation_analysis.ipynb' }],
			slides: true,
			readings: [
				{ authors: 'Vig et al.', year: '2020', title: 'Investigating Gender Bias in Language Models Using Causal Mediation Analysis', url: '/materials/papers/vig2020-gender-bias.pdf' },
				{ authors: 'Wang et al.', year: '2023', title: 'Interpretability in the Wild: a Circuit for Indirect Object Identification in GPT-2 Small', url: '/materials/papers/wang2023-ioi-circuit.pdf' },
				{ authors: 'Mueller et al.', year: '2026', title: 'The Quest for the Right Mediator: Surveying Mechanistic Interpretability for NLP Through the Lens of Causal Mediation Analysis', url: '/materials/papers/mueller2026-quest-right-mediator.pdf' },
				{ authors: 'Finlayson et al.', year: '2021', title: 'Causal Analysis of Syntactic Agreement Mechanisms in Neural Language Models', url: '/materials/papers/finlayson2021-syntactic-agreement.pdf' },
				{ authors: 'Yamakoshi et al.', year: '2023', title: 'Causal interventions expose implicit situation models for commonsense language understanding', url: '/materials/papers/yamakoshi2023-situation-models.pdf' },
				{ authors: 'Li et al.', year: '2025', title: '(How) Do Language Models Track State?', url: '/materials/papers/li2025-track-state.pdf' },
				{ authors: 'Boguraev et al.', year: '2025', title: 'Causal Interventions Reveal Shared Structure Across English Filler-Gap Constructions', url: '/materials/papers/boguraev2025-filler-gap.pdf' },
			]
		},
		{
			num: 8,
			title: 'Theory of causal abstraction',
			date: 'Wed. April 22',
			notebooks: [{ file: '08_causal_abstraction_i.ipynb' }],
			slides: false,
			readings: [
				{ authors: 'Rubenstein et al.', year: '2017', title: 'Causal Consistency of Structural Equation Models', url: '/materials/papers/rubenstein2017-causal-consistency.pdf' },
				{ authors: 'Beckers et al.', year: '2019', title: 'Approximate Causal Abstraction', url: '/materials/papers/beckers2019-approximate-abstraction.pdf' },
				{ authors: 'Geiger et al.', year: '2021', title: 'Causal Abstractions of Neural Networks', url: '/materials/papers/geiger2021-causal-abstractions.pdf' },
				{ authors: 'Geiger et al.', year: '2025', title: 'Causal Abstraction: A Theoretical Foundation for Mechanistic Interpretability', url: '/materials/papers/geiger2025-causal-abstraction-foundation.pdf' },
				{ authors: 'Geiger et al.', year: '2020', title: 'Relational Reasoning and Generalization Using Non-Symbolic Neural Networks', url: '/materials/papers/geiger2020-relational-reasoning.pdf' },
				{ authors: 'Geiger et al.', year: '2026', title: 'How Causal Abstraction Underpins Computational Explanation', url: '/materials/papers/geiger2026-computational-explanation.pdf' },
			]
		}
		]
	},
	{
		n: 5,
		bridging: '04_week_4_to_week_5.md',
		storyId: '1808033',
		lectures: [
		{
			num: 9,
			title: 'Designing counterfactuals',
			date: 'Mon. April 27',
			notebooks: [{ file: '09_counterfactual_design.ipynb' }],
			slides: true,
			readings: [
				{ authors: 'Mueller et al.', year: '2025', title: 'MIB: A Mechanistic Interpretability Benchmark', url: '/materials/papers/mueller2025-mib.pdf' },
				{ authors: 'Prakash et al.', year: '2026', title: 'Language Models Use Lookbacks to Track Beliefs', url: '/materials/papers/prakash2026-lookbacks.pdf' },
				{ authors: 'Gur-Arieh et al.', year: '2026', title: 'Mixing Mechanisms: How Language Models Retrieve Bound Entities In-Context', url: '/materials/papers/gurarieh2026-mixing-mechanisms.pdf' },
			]
		},
		{
			num: 10,
			title: 'Automated causal interpretability',
			date: 'Wed. April 29',
			notebooks: [{ label: 'i', title: 'Causal abstraction II', file: '10_causal_abstraction_ii.ipynb' },{ label: 'ii', title: 'Automated causal interpretability', file: '10_automated_causal_interpretability.ipynb' }],
			slides: false,
			readings: [
				{ authors: 'Davies et al.', year: '2023', title: 'Discovering Variable Binding Circuitry with Desiderata', url: '/materials/papers/davies2023-variable-binding.pdf' },
				{ authors: 'De Cao et al.', year: '2020', title: 'How do Decisions Emerge across Layers in Neural Models? Interpretation with Differentiable Masking', url: '/materials/papers/decao2020-differentiable-masking.pdf' },
				{ authors: 'De Cao et al.', year: '2022', title: 'Sparse Interventions in Language Models with Differentiable Masking', url: '/materials/papers/decao2022-sparse-interventions.pdf' },
				{ authors: 'Geiger et al.', year: '2024', title: 'Finding Alignments Between Interpretable Causal Variables and Distributed Neural Representations', url: '/materials/papers/geiger2024-das.pdf' },
				{ authors: 'Wu et al.', year: '2023', title: 'Interpretability at Scale: Identifying Causal Mechanisms in Alpaca', url: '/materials/papers/wu2023-boundless-das.pdf' },
				{ authors: 'Huang et al.', year: '2024', title: 'RAVEL: Evaluating Interpretability Methods on Disentangling Language Model Representations', url: '/materials/papers/huang2024-ravel.pdf' },
			]
		}
		]
	}
];

export const guestRows: ScheduleRow[] = [
	{ week: 6, date: 'Mon. May 4', title: 'Guest lecture: Chris Potts', link: { label: 'Slides', url: 'https://docs.google.com/presentation/d/1BOVhpBoGD-At0hrsHruK78ZYSFU0dEKW1ztY03IwDrk/edit?usp=sharing' } },
	{ week: 6, date: 'Wed. May 6', title: 'Guest lecture: Jack Merullo' },
	{ week: 7, date: 'Mon. May 11', title: 'Guest lecture: David Bau' },
	{ week: 7, date: 'Wed. May 13', title: 'Mid-project check-in', link: { label: 'Final project description', url: '/materials/final-project.pdf' } },
	{ week: 8, date: 'Mon. May 18', title: 'Guest lecture: Neel Nanda' },
	{
		week: 8,
		date: 'Wed. May 20',
		title: 'Guest lecture: Jing Huang',
		readings: [
			{ authors: 'Huang et al.', year: '2024', title: 'Demystifying Verbatim Memorization in Large Language Models', url: '/materials/papers/huang2024-verbatim-memorization.pdf' },
			{ authors: 'Zhang et al.', year: '2023', title: 'Counterfactual Memorization in Neural Language Models', url: '/materials/papers/zhang2023-counterfactual-memorization.pdf' },
			{ authors: 'Carlini et al.', year: '2021', title: 'Extracting Training Data from Large Language Models', url: '/materials/papers/carlini2021-extracting-training-data.pdf' },
			{ authors: 'Carlini et al.', year: '2023', title: 'Quantifying Memorization Across Neural Language Models', url: '/materials/papers/carlini2023-quantifying-memorization.pdf' },
			{ authors: 'Kuditipudi et al.', year: '2025', title: 'Blackbox Model Provenance via Palimpsestic Membership Inference', url: '/materials/papers/kuditipudi2025-palimpsestic-provenance.pdf' },
		]
	},
	{ week: 9, date: 'Mon. May 25', title: 'No lecture (Memorial Day)' },
	{ week: 9, date: 'Wed. May 27', title: 'Guest lecture: Jack Lindsey' },
	{ week: 10, date: 'Mon. June 1', title: 'Guest lecture: Naomi Saphra' },
	{ week: 10, date: 'Wed. June 3', title: 'Project presentations', link: { label: 'Final project description', url: '/materials/final-project.pdf' } },
];

export const extras: Lecture[] = [
		{
			num: 0,
			label: 'Topic 1',
			title: 'Pragmatic inference and Rational Speech Acts',
			date: 'Extra',
			notebooks: [{ file: 'extra_rsa_pragmatics.ipynb' }],
			slides: false,
			readings: [
				{ authors: 'Frank & Goodman', year: '2012', title: 'Predicting Pragmatic Reasoning in Language Games', url: '/materials/papers/frank2012-pragmatic-reasoning.pdf' },
				{ authors: 'Goodman & Frank', year: '2016', title: 'Pragmatic Language Interpretation as Probabilistic Inference', url: '/materials/papers/goodman2016-pragmatic-interpretation.pdf' },
				{ authors: 'Scontras et al.', year: '2021', title: 'A Practical Introduction to the Rational Speech Act Modeling Framework', url: '/materials/papers/scontras2021-rsa-introduction.pdf' },
				{ authors: 'Geiger et al.', year: '2021', title: 'Causal Abstractions of Neural Networks', url: '/materials/papers/geiger2021-causal-abstractions.pdf' },
			]
		},
		{
			num: 0,
			label: 'Topic 2',
			title: 'Sparse autoencoders',
			date: 'Extra',
			notebooks: [{ file: 'extra_sparse_autoencoders.ipynb' }],
			slides: false,
			readings: [
				{ authors: 'Gurnee et al.', year: '2023', title: 'Finding Neurons in a Haystack: Case Studies with Sparse Probing', url: '/materials/papers/gurnee2023-neurons-haystack.pdf' },
				{ authors: 'Bricken et al.', year: '2023', title: 'Towards Monosemanticity: Decomposing Language Models With Dictionary Learning', url: 'https://transformer-circuits.pub/2023/monosemantic-features' },
				{ authors: 'Cunningham et al.', year: '2024', title: 'Sparse Autoencoders Find Highly Interpretable Features in Language Models', url: '/materials/papers/cunningham2024-sparse-autoencoders.pdf' },
				{ authors: 'Templeton et al.', year: '2024', title: 'Scaling Monosemanticity: Extracting Interpretable Features from Claude 3 Sonnet', url: 'https://transformer-circuits.pub/2024/scaling-monosemanticity/' },
			]
		}
];

/** The one path every lead-in and the closing page trace, so progress reads as a single journey. */
export const courseStoryId = '748017';

/** Who to write to with questions, everywhere on the site: Rhea, Amir and Siri directly, in place of the
 *  Spring 2026 staff list (Amir's ask). */
export const staffEmails = ['rheak@stanford.edu', 'amirzur@stanford.edu', 'svatsavaya@anthropic.com'];

export const closing = { bridging: '05_out_of_week_5.md', storyId: courseStoryId };

/** How far along the course path a page sits: week n of 5 stops at n/6, the closing page reaches the end. */
export function progressFor(page: number | 'closing'): number {
	return page === 'closing' ? 1 : page / (weeks.length + 1);
}

export const homeStoryIds: [string, string, string] = ['2109652', '539105', '1596061'];

/** Stories the navigator's arrows are drawn from (their straightest stretch): Back, Next, and the phone menu's close handle (points down). */
export const arrowStoryIds = { back: '2023196', next: '2109652', down: '942571' } as const;

/** What the homepage schedule shows in each view. Final project links never appear. */
export function scheduleFor(view: View): { showDates: boolean; guestRows: ScheduleRow[] } {
	if (view === 'self') return { showDates: false, guestRows: [] };
	const guestRowsShown = guestRows.map((row) =>
		row.link?.label === 'Final project description' ? { ...row, link: undefined } : row
	);
	return { showDates: true, guestRows: guestRowsShown };
}
