import { extras, lectureLabel, weeks, type Lecture, type Notebook } from './course';

/** A notebook's page on the site: where it sits in the course, and what the page is called. */
export interface NotebookPage {
	/** From the file name: 04_probes.ipynb → probes, extra_sparse_autoencoders.ipynb → sparse-autoencoders. */
	slug: string;
	file: string;
	href: string;
	/** Its week, or undefined for an Extras topic. */
	week?: number;
	lecture: Lecture;
	notebook: Notebook;
	/** Page title: the notebook's own name where a lecture has more than one, else the lecture's title. */
	title: string;
	/** The navigator's name for the page, in the site's "Scope: Page" pattern ("Lecture 4: Notebook"). */
	label: string;
}

export function notebookSlug(file: string): string {
	return file
		.replace(/\.ipynb$/, '')
		.replace(/^(\d+|extra)_/, '')
		.replaceAll('_', '-');
}

function pagesFor(lecture: Lecture, week?: number): NotebookPage[] {
	const many = lecture.notebooks.length > 1;
	return lecture.notebooks.map((notebook, i) => {
		const slug = notebookSlug(notebook.file);
		return {
			slug,
			file: notebook.file,
			href: `/notebooks/${slug}`,
			week,
			lecture,
			notebook,
			title: many && notebook.title ? notebook.title : lecture.title,
			label: `${lectureLabel(lecture)}: Notebook${many ? ` ${i + 1}` : ''}`
		};
	});
}

/** Every notebook page, in course order: each week's lectures, then the Extras topics. */
export const notebookPages: NotebookPage[] = [
	...weeks.flatMap((w) => w.lectures.flatMap((l) => pagesFor(l, w.n))),
	...extras.flatMap((l) => pagesFor(l))
];

export function notebookPage(slug: string): NotebookPage | undefined {
	return notebookPages.find((p) => p.slug === slug);
}
