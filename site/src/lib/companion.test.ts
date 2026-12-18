import { describe, expect, it } from 'vitest';
import { clock, lessonPath, parseTranscript, videoId } from './companion';
import { extras, weeks } from './course';

describe('video companion', () => {
	it('keeps every published lesson on its matching course page', () => {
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

	it('preserves precise seek points for multiline subtitle cues', () => {
		const text = '1\r\n00:01:15,307 --> 00:01:20,000\r\nLine one\r\ncontinued\r\n\r\n2\r\n00:01:20,000 --> 00:01:25,000\r\nNext';
		expect(parseTranscript(text)).toEqual([[75.307, 'Line one continued'], [80, 'Next']]);
		expect(clock(75.307)).toBe('1:15');
	});
});
