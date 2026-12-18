import type { Lecture } from './course';

export const mediaRoot = 'https://zollicoff.github.io/cs221m-course/';
export const release = 'https://github.com/Zollicoff/cs221m-course/releases/download/companion-series-v1/';

export function videoId(lecture: Lecture): string | undefined {
	if (lecture.num >= 1 && lecture.num <= 10) return String(lecture.num).padStart(2, '0');
	switch (lecture.notebooks[0]?.file) {
		case 'extra_rsa_pragmatics.ipynb': return 'A';
		case 'extra_sparse_autoencoders.ipynb': return 'B';
	}
}

export function lessonPath(id: string) {
	if (id === '00') return '/#video-00';
	if (id === 'A' || id === 'B') return '/extras#video-' + id;
	if (!/^(0[1-9]|10)$/.test(id)) throw new Error('Invalid lesson ID');
	return '/week/' + Math.ceil(Number(id) / 2) + '/materials#video-' + id;
}

export type Cue = [start: number, label: string];
export function parseTranscript(srt: string): Cue[] {
	return srt.trim().split(/\r?\n\r?\n/).map((block) => {
		const [, range, ...lines] = block.split(/\r?\n/);
		const [hours, minutes, seconds] = range.split(' --> ')[0].replace(',', '.').split(':').map(Number);
		return [hours * 3600 + minutes * 60 + seconds, lines.join(' ')];
	});
}

export function clock(seconds: number) {
	return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}
