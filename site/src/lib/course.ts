import type { View } from './view.svelte.ts';

export type Tag = 'inside' | 'outside' | null;

export interface Reading {
	authors: string;
	year: string;
	title: string;
	url: string;
}

export interface Notebook {
	label?: string;
	file: string;
}

export interface Lecture {
	num: number;
	/** Shown instead of "Lecture N", e.g. "Notebook". */
	label?: string;
	title: string;
	date: string;
	tag: Tag;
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
			tag: null,
			notebooks: [],
			slides: true,
			readings: [
			]
		},
		{
			num: 2,
			title: 'Review of language models',
			date: 'Wed. April 1',
			tag: 'inside',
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
			tag: 'outside',
			notebooks: [{ file: '03_behavioral_analysis.ipynb' }],
			slides: true,
			readings: [
				{ authors: 'McCoy et al.', year: '2019', title: 'Right for the Wrong Reasons: Diagnosing Syntactic Heuristics in Natural Language Inference', url: 'https://aclanthology.org/P19-1334/' },
				{ authors: 'Jia & Liang', year: '2017', title: 'Adversarial Examples for Evaluating Reading Comprehension Systems', url: 'https://aclanthology.org/D17-1215/' },
				{ authors: 'Zheng et al.', year: '2024', title: 'Large Language Models Are Not Robust Multiple Choice Selectors', url: 'https://openreview.net/forum?id=shr9PXz7T0' },
				{ authors: 'Mirzadeh et al.', year: '2024', title: 'GSM-Symbolic: Understanding the Limitations of Mathematical Reasoning in Large Language Models', url: 'https://openreview.net/forum?id=AjXkRZIvjB' },
				{ authors: 'Sundararajan et al.', year: '2017', title: 'Axiomatic Attribution for Deep Networks', url: 'https://proceedings.mlr.press/v70/sundararajan17a.html' },
			]
		},
		{
			num: 4,
			title: 'Probes for decoding activations',
			date: 'Wed. April 8',
			tag: 'inside',
			notebooks: [{ file: '04_probes.ipynb' }],
			slides: true,
			readings: [
				{ authors: 'Wendler et al.', year: '2024', title: 'Do Llamas Work in English? On the Latent Language of Multilingual Transformers', url: 'https://aclanthology.org/2024.acl-long.820/' },
				{ authors: 'Tenney et al.', year: '2019', title: 'BERT Rediscovers the Classical NLP Pipeline', url: 'https://aclanthology.org/P19-1452/' },
				{ authors: 'Marks & Tegmark', year: '2023', title: 'The Geometry of Truth: Emergent Linear Structure in Large Language Model Representations of True/False Datasets', url: 'https://openreview.net/forum?id=aajyHYjjsk' },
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
			tag: 'inside',
			notebooks: [],
			slides: true,
			readings: [
				{ authors: 'Vig et al.', year: '2020', title: 'Causal Mediation Analysis for Interpreting Neural NLP: The Case of Gender Bias', url: 'https://arxiv.org/abs/2004.12265' },
				{ authors: 'Geiger et al.', year: '2021', title: 'Causal Abstractions of Neural Networks', url: 'https://proceedings.neurips.cc/paper/2021/hash/4f5c422f4d49a5a807eda27434231040-Abstract.html' },
			]
		},
		{
			num: 6,
			title: 'Interventions for steering activations',
			date: 'Wed. April 15',
			tag: 'inside',
			notebooks: [{ file: '06_interventions.ipynb' }],
			slides: true,
			readings: [
				{ authors: 'Ravfogel et al.', year: '2020', title: 'Null It Out: Guarding Protected Attributes by Iterative Nullspace Projection', url: 'https://aclanthology.org/2020.acl-main.647/' },
				{ authors: 'Geva et al.', year: '2023', title: 'Dissecting Recall of Factual Associations in Auto-Regressive Language Models', url: 'https://aclanthology.org/2023.emnlp-main.751/' },
				{ authors: 'Meng et al.', year: '2022', title: 'Locating and Editing Factual Associations in GPT', url: 'https://proceedings.neurips.cc/paper_files/paper/2022/hash/6f1d43d5a82a37e89b0665b33bf3a182-Abstract-Conference.html' },
				{ authors: 'Wu et al.', year: '2024', title: 'ReFT: Representation Finetuning for Language Models', url: 'https://proceedings.neurips.cc/paper_files/paper/2024/hash/75008a0fba53bf13b0bb3b7bff986e0e-Abstract-Conference.html' },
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
			tag: 'inside',
			notebooks: [{ file: '07_causal_mediation_analysis.ipynb' }],
			slides: true,
			readings: [
				{ authors: 'Vig et al.', year: '2020', title: 'Causal Mediation Analysis for Interpreting Neural NLP: The Case of Gender Bias', url: 'https://arxiv.org/abs/2004.12265' },
				{ authors: 'Wang et al.', year: '2023', title: 'Interpretability in the Wild: a Circuit for Indirect Object Identification in GPT-2 small', url: 'https://openreview.net/forum?id=NpsVSN6o4ul' },
				{ authors: 'Mueller et al.', year: '2025', title: 'The Quest for the Right Mediator: Surveying Mechanistic Interpretability Through the Lens of Causal Mediation Analysis', url: 'https://aclanthology.org/2026.cl-1.10/' },
				{ authors: 'Finlayson et al.', year: '2021', title: 'Causal Analysis of Syntactic Agreement Mechanisms in Neural Language Models', url: 'https://aclanthology.org/2021.acl-long.144/' },
				{ authors: 'Yamakoshi et al.', year: '2023', title: 'Causal interventions expose implicit situation models for commonsense language understanding', url: 'https://aclanthology.org/2023.findings-acl.839/' },
				{ authors: 'Li et al.', year: '2025', title: '(How) Do Language Models Track State?', url: 'https://proceedings.mlr.press/v267/li25r.html' },
				{ authors: 'Boguraev et al.', year: '2025', title: 'Causal Interventions Reveal Shared Structure Across English Filler-Gap Constructions', url: 'https://aclanthology.org/2025.emnlp-main.1271/' },
			]
		},
		{
			num: 8,
			title: 'Theory of causal abstraction',
			date: 'Wed. April 22',
			tag: 'inside',
			notebooks: [{ file: '08_causal_abstraction_i.ipynb' }],
			slides: false,
			readings: [
				{ authors: 'Rubenstein et al.', year: '2017', title: 'Causal Consistency of Structural Equation Models', url: 'https://proceedings.mlr.press/r15/rubenstein-17a.html' },
				{ authors: 'Beckers et al.', year: '2019', title: 'Approximate Causal Abstraction', url: 'https://proceedings.mlr.press/v115/beckers20a.html' },
				{ authors: 'Geiger et al.', year: '2021', title: 'Causal Abstractions of Neural Networks', url: 'https://proceedings.neurips.cc/paper/2021/hash/4f5c422f4d49a5a807eda27434231040-Abstract.html' },
				{ authors: 'Geiger et al.', year: '2025', title: 'Causal Abstraction: A Theoretical Foundation for Mechanistic Interpretability', url: 'https://www.jmlr.org/papers/v26/23-0058.html' },
				{ authors: 'Geiger et al.', year: '2020', title: 'Relational Reasoning and Generalization Using Non-Symbolic Neural Networks', url: 'https://escholarship.org/uc/item/07g9963b' },
				{ authors: 'Geiger et al.', year: '2026', title: 'How Causal Abstraction Underpins Computational Explanation', url: 'https://arxiv.org/abs/2508.11214' },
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
			tag: 'inside',
			notebooks: [{ file: '09_counterfactual_design.ipynb' }],
			slides: true,
			readings: [
				{ authors: 'Mueller et al.', year: '2025', title: 'MIB: A Mechanistic Interpretability Benchmark', url: 'https://proceedings.mlr.press/v267/mueller25a.html' },
				{ authors: 'Prakash et al.', year: '2025', title: 'Language Models use Lookbacks to Track Beliefs', url: 'https://openreview.net/forum?id=6gO6KTRMpG' },
				{ authors: 'Gur-Arieh et al.', year: '2025', title: 'Mixing Mechanisms: How Language Models Retrieve Bound Entities In-Context', url: 'https://openreview.net/forum?id=UJ2UUjT2ko' },
			]
		},
		{
			num: 10,
			title: 'Automated causal interpretability',
			date: 'Wed. April 29',
			tag: 'inside',
			notebooks: [{ label: 'i', file: '10_causal_abstraction_ii.ipynb' },{ label: 'ii', file: '10_automated_causal_interpretability.ipynb' }],
			slides: false,
			readings: [
				{ authors: 'Davies et al.', year: '2023', title: 'Discovering Variable Binding Circuitry with Desiderata', url: 'https://arxiv.org/abs/2307.03637' },
				{ authors: 'De Cao et al.', year: '2020', title: 'How do Decisions Emerge across Layers in Neural Models? Interpretation with Differentiable Masking', url: 'https://aclanthology.org/2020.emnlp-main.262/' },
				{ authors: 'De Cao et al.', year: '2022', title: 'Sparse Interventions in Language Models with Differentiable Masking', url: 'https://aclanthology.org/2022.blackboxnlp-1.2/' },
				{ authors: 'Geiger et al.', year: '2023', title: 'Finding Alignments Between Interpretable Causal Variables and Distributed Neural Representations', url: 'https://proceedings.mlr.press/v236/geiger24a.html' },
				{ authors: 'Wu et al.', year: '2023', title: 'Interpretability at Scale: Identifying Causal Mechanisms in Alpaca', url: 'https://proceedings.neurips.cc/paper_files/paper/2023/hash/f6a8b109d4d4fd64c75e94aaf85d9697-Abstract-Conference.html' },
				{ authors: 'Huang et al.', year: '2024', title: 'RAVEL: Evaluating Interpretability Methods on Disentangling Language Model Representations', url: 'https://aclanthology.org/2024.acl-long.470/' },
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
			{ authors: 'Huang et al.', year: '2024', title: 'Demystifying Verbatim Memorization in Large Language Models', url: 'https://aclanthology.org/2024.emnlp-main.598/' },
			{ authors: 'Zhang et al.', year: '2021', title: 'Counterfactual Memorization in Neural Language Models', url: 'https://proceedings.neurips.cc/paper_files/paper/2023/hash/7bc4f74e35bcfe8cfe43b0a860786d6a-Abstract-Conference.html' },
			{ authors: 'Carlini et al.', year: '2021', title: 'Extracting Training Data from Large Language Models', url: 'https://www.usenix.org/conference/usenixsecurity21/presentation/carlini-extracting' },
			{ authors: 'Carlini et al.', year: '2023', title: 'Quantifying Memorization Across Neural Language Models', url: 'https://openreview.net/forum?id=TatRHT_1cK' },
			{ authors: 'Kuditipudi et al.', year: '2025', title: 'Blackbox Model Provenance via Palimpsestic Membership Inference', url: 'https://openreview.net/forum?id=VRhVS59yhP' },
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
			label: 'Notebook',
			title: 'Pragmatic inference and Rational Speech Acts',
			date: 'Extra',
			tag: 'inside',
			notebooks: [{ file: 'extra_rsa_pragmatics.ipynb' }],
			slides: false,
			readings: [
				{ authors: 'Frank & Goodman', year: '2012', title: 'Predicting Pragmatic Reasoning in Language Games', url: 'https://doi.org/10.1126/science.1218633' },
				{ authors: 'Goodman & Frank', year: '2016', title: 'Pragmatic Language Interpretation as Probabilistic Inference', url: 'https://doi.org/10.1016/j.tics.2016.08.005' },
				{ authors: 'Scontras et al.', year: '2021', title: 'A Practical Introduction to the Rational Speech Act Modeling Framework', url: 'https://arxiv.org/abs/2105.09867' },
				{ authors: 'Geiger et al.', year: '2021', title: 'Causal Abstractions of Neural Networks', url: 'https://proceedings.neurips.cc/paper/2021/hash/4f5c422f4d49a5a807eda27434231040-Abstract.html' },
			]
		},
		{
			num: 0,
			label: 'Notebook',
			title: 'Sparse autoencoders',
			date: 'Extra',
			tag: 'inside',
			notebooks: [{ file: 'extra_sparse_autoencoders.ipynb' }],
			slides: false,
			readings: [
				{ authors: 'Gurnee et al.', year: '2023', title: 'Finding Neurons in a Haystack: Case Studies with Sparse Probing', url: 'https://openreview.net/forum?id=JYs1R9IMJr' },
				{ authors: 'Bricken et al.', year: '2023', title: 'Towards Monosemanticity: Decomposing Language Models With Dictionary Learning', url: 'https://transformer-circuits.pub/2023/monosemantic-features' },
				{ authors: 'Cunningham et al.', year: '2023', title: 'Sparse Autoencoders Find Highly Interpretable Features in Language Models', url: 'https://openreview.net/forum?id=F76bwRSLeK' },
				{ authors: 'Templeton et al.', year: '2024', title: 'Scaling Monosemanticity: Extracting Interpretable Features from Claude 3 Sonnet', url: 'https://transformer-circuits.pub/2024/scaling-monosemanticity/' },
			]
		}
];

/** The one path every lead-in and the closing page trace, so progress reads as a single journey. */
export const courseStoryId = '748017';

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
