import { describe, expect, it } from 'vitest';
import {
	clock,
	lessonPath,
	parseGuide,
	parseTranscript,
	safeGuideHref,
	videoAsset,
	videoId
} from './companion';
import { extras, weeks } from './course';

describe('video companion', () => {
	it('maps every course lecture and extra to its matching page anchor', () => {
		const ids = new Set<string>();
		for (const week of weeks) {
			for (const lecture of week.lectures) {
				const id = videoId(lecture)!;
				expect(lessonPath(id)).toBe(`/week/${week.n}/materials#video-${id}`);
				ids.add(id);
			}
		}
		expect(ids.size).toBe(10);
		expect(extras.map(videoId)).toEqual(['A', 'B']);
		expect(lessonPath('A')).toBe('/extras#video-A');
		expect(lessonPath('B')).toBe('/extras#video-B');
		expect(lessonPath('00')).toBe('/#video-00');
		expect(() => lessonPath('11')).toThrow();
	});

	it('resolves self-hosted, subpath, full URL, and protocol-relative video bases', () => {
		expect(videoAsset('02.mp4')).toBe('/materials/videos/02.mp4');
		expect(videoAsset('02.mp4', '', '/cs221m-course')).toBe('/cs221m-course/materials/videos/02.mp4');
		expect(videoAsset('lessons.json', '   ', '/cs221m-course')).toBe(
			'/cs221m-course/materials/videos/lessons.json'
		);
		expect(videoAsset('02.mp4', '/custom-videos/', '/cs221m-course')).toBe(
			'/cs221m-course/custom-videos/02.mp4'
		);
		expect(videoAsset('02.mp4', '//cdn.example.org/videos/', '/cs221m-course')).toBe(
			'//cdn.example.org/videos/02.mp4'
		);
		expect(videoAsset('02.mp4', 'https://cdn.example.edu/cs221m/', '/cs221m-course')).toBe(
			'https://cdn.example.edu/cs221m/02.mp4'
		);
	});

	it('preserves start and end seek bounds for multiline subtitle cues', () => {
		const text =
			'1\r\n00:01:15,307 --> 00:01:18,500\r\nLine one\r\ncontinued\r\n\r\n2\r\n00:01:20,000 --> 00:01:25,000\r\nNext';
		expect(parseTranscript(text)).toEqual([
			[75.307, 'Line one continued', 78.5],
			[80, 'Next', 85]
		]);
		expect(clock(75.307)).toBe('1:15');
		expect(parseTranscript('')).toEqual([]);
	});

	it('validates guide links and rewrites repository material URLs locally', () => {
		expect(
			safeGuideHref(
				'https://github.com/rkapur102/cs221m-course/blob/7411dc5/materials/01_slides.pdf',
				'/cs221m-course'
			)
		).toBe('/cs221m-course/materials/01_slides.pdf');
		expect(safeGuideHref('https://arxiv.org/abs/2001.08361')).toBe('https://arxiv.org/abs/2001.08361');
		expect(safeGuideHref('/materials/02_slides.pdf')).toBe('/materials/02_slides.pdf');
		expect(safeGuideHref('/materials/02_slides.pdf', '/cs221m-course')).toBe(
			'/cs221m-course/materials/02_slides.pdf'
		);
		expect(safeGuideHref('javascript:alert(1)')).toBeNull();
		expect(safeGuideHref('data:text/html,<script>alert(1)</script>')).toBeNull();
		expect(safeGuideHref('//evil.example/payload')).toBeNull();
		expect(safeGuideHref('/\\evil.example/payload')).toBeNull();
	});

	it('parses lesson guides into safe blocks while dropping raw HTML and unsafe links', () => {
		const md = [
			'# Lecture 1',
			'',
			'Based on [slides](https://github.com/rkapur102/cs221m-course/blob/7411dc5/materials/01_slides.pdf) and [bad](javascript:alert(1)).',
			'',
			'<script>alert(1)</script>',
			'<img src=x onerror=alert(1)>',
			'',
			'- 00:00 · Intro <a href="#" onclick="alert(1)">x</a>'
		].join('\n');
		const blocks = parseGuide(md, '/cs221m-course');
		expect(blocks).toEqual([
			{ type: 'heading', depth: 1, children: [{ type: 'text', text: 'Lecture 1' }] },
			{
				type: 'paragraph',
				children: [
					{ type: 'text', text: 'Based on ' },
					{
						type: 'link',
						href: '/cs221m-course/materials/01_slides.pdf',
						children: [{ type: 'text', text: 'slides' }]
					},
					{ type: 'text', text: ' and ' },
					{ type: 'text', text: 'bad' },
					{ type: 'text', text: '.' }
				]
			},
			{
				type: 'list',
				ordered: false,
				start: 1,
				items: [[{ type: 'inline', children: [{ type: 'text', text: '00:00 · Intro ' }, { type: 'text', text: 'x' }] }]]
			}
		]);
	});
});
