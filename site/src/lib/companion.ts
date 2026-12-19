import { Lexer, type Token, type Tokens } from 'marked';
import type { Lecture } from './course';

/**
 * Resolve a video asset URL against `configuredBase` (VITE_VIDEO_BASE) and `siteBase` (BASE_PATH).
 * Preserves protocol-relative (`//...`) and full external URLs without prefixing `siteBase`.
 */
export function videoAsset(file: string, configuredBase = '', siteBase = ''): string {
	const trimmed = configuredBase.trim();
	const base = siteBase.replace(/\/$/, '');
	if (!trimmed) return `${base}/materials/videos/${file}`;
	const root = trimmed.replace(/\/+$/, '');
	if (trimmed.startsWith('//')) return `${root}/${file}`;
	if (trimmed.startsWith('/')) return `${base}${root}/${file}`;
	return `${root}/${file}`;
}

export function videoId(lecture: Lecture): string | undefined {
	if (lecture.num >= 1 && lecture.num <= 10) return String(lecture.num).padStart(2, '0');
	switch (lecture.notebooks[0]?.file) {
		case 'extra_rsa_pragmatics.ipynb':
			return 'A';
		case 'extra_sparse_autoencoders.ipynb':
			return 'B';
	}
}

export function lessonPath(id: string): string {
	if (id === '00') return '/#video-00';
	if (id === 'A' || id === 'B') return `/extras#video-${id}`;
	if (!/^(0[1-9]|10)$/.test(id)) throw new Error(`Invalid lesson ID: ${id}`);
	return `/week/${Math.ceil(Number(id) / 2)}/materials#video-${id}`;
}

export type Cue = [start: number, label: string, end?: number];

function parseSrtTime(stamp: string): number {
	const parts = stamp.trim().replace(',', '.').split(':').map(Number);
	if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return NaN;
	return parts[0] * 3600 + parts[1] * 60 + parts[2];
}

export function parseTranscript(srt: string): Cue[] {
	const trimmed = srt.trim();
	if (!trimmed) return [];
	return trimmed.split(/\r?\n\r?\n/).flatMap((block) => {
		const [, range, ...lines] = block.split(/\r?\n/);
		if (!range || !range.includes(' --> ')) return [];
		const [startRaw, endRaw] = range.split(' --> ');
		const start = parseSrtTime(startRaw);
		const end = parseSrtTime(endRaw);
		if (!Number.isFinite(start) || !Number.isFinite(end)) return [];
		return [[start, lines.join(' '), end] as Cue];
	});
}

export function clock(seconds: number): string {
	const total = Math.max(0, Math.floor(seconds));
	return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export type GuideInline =
	| { type: 'text'; text: string }
	| { type: 'strong'; children: GuideInline[] }
	| { type: 'em'; children: GuideInline[] }
	| { type: 'del'; children: GuideInline[] }
	| { type: 'code'; text: string }
	| { type: 'br' }
	| { type: 'link'; href: string; children: GuideInline[] };

export type GuideBlock =
	| { type: 'heading'; depth: 1 | 2 | 3; children: GuideInline[] }
	| { type: 'paragraph'; children: GuideInline[] }
	| { type: 'inline'; children: GuideInline[] }
	| { type: 'list'; ordered: boolean; start: number; items: GuideBlock[][] }
	| { type: 'blockquote'; blocks: GuideBlock[] }
	| { type: 'code'; text: string }
	| { type: 'hr' };

const MATERIALS_ON_GITHUB =
	/^https:\/\/github\.com\/rkapur102\/cs221m-course\/blob\/[^/]+\/materials\/(.+)$/;

/** Allow only http(s) URLs and safe single-slash site-relative paths; rewrite repo material links locally. */
export function safeGuideHref(rawHref: string, siteBase = ''): string | null {
	const trimmed = rawHref.trim();
	if (!trimmed) return null;
	const ghMatch = MATERIALS_ON_GITHUB.exec(trimmed);
	if (ghMatch) {
		const base = siteBase.replace(/\/$/, '');
		return `${base}/materials/${ghMatch[1]}`;
	}
	if (trimmed.startsWith('/')) {
		if (!(/^\/[^/\\]/.test(trimmed) || trimmed === '/')) return null;
		const base = siteBase.replace(/\/$/, '');
		return base && !trimmed.startsWith(`${base}/`) && trimmed !== base ? `${base}${trimmed}` : trimmed;
	}
	try {
		const parsed = new URL(trimmed);
		return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
	} catch {
		return null;
	}
}

function parseInlines(tokens: Token[] | undefined, siteBase: string): GuideInline[] {
	if (!tokens) return [];
	const out: GuideInline[] = [];
	for (const token of tokens) {
		switch (token.type) {
			case 'text': {
				const t = token as Tokens.Text;
				if (t.tokens) out.push(...parseInlines(t.tokens, siteBase));
				else if (t.text) out.push({ type: 'text', text: t.text });
				break;
			}
			case 'escape':
				out.push({ type: 'text', text: (token as Tokens.Escape).text });
				break;
			case 'codespan':
				out.push({ type: 'code', text: (token as Tokens.Codespan).text });
				break;
			case 'strong':
				out.push({ type: 'strong', children: parseInlines((token as Tokens.Strong).tokens, siteBase) });
				break;
			case 'em':
				out.push({ type: 'em', children: parseInlines((token as Tokens.Em).tokens, siteBase) });
				break;
			case 'del':
				out.push({ type: 'del', children: parseInlines((token as Tokens.Del).tokens, siteBase) });
				break;
			case 'br':
				out.push({ type: 'br' });
				break;
			case 'link': {
				const link = token as Tokens.Link;
				const children = parseInlines(link.tokens, siteBase);
				const href = safeGuideHref(link.href, siteBase);
				if (href) out.push({ type: 'link', href, children });
				else out.push(...children);
				break;
			}
			case 'image': {
				const img = token as Tokens.Image;
				if (img.text) out.push({ type: 'text', text: img.text });
				break;
			}
			// Drop raw HTML and unknown tokens so untrusted guides cannot inject executable markup.
			default:
				break;
		}
	}
	return out;
}

function parseBlocks(tokens: Token[] | undefined, siteBase: string): GuideBlock[] {
	if (!tokens) return [];
	const out: GuideBlock[] = [];
	for (const token of tokens) {
		switch (token.type) {
			case 'heading': {
				const h = token as Tokens.Heading;
				const children = parseInlines(h.tokens, siteBase);
				if (children.length) {
					const depth = (h.depth <= 1 ? 1 : h.depth === 2 ? 2 : 3) as 1 | 2 | 3;
					out.push({ type: 'heading', depth, children });
				}
				break;
			}
			case 'paragraph': {
				const children = parseInlines((token as Tokens.Paragraph).tokens, siteBase);
				if (children.length) out.push({ type: 'paragraph', children });
				break;
			}
			case 'text': {
				const t = token as Tokens.Text;
				const children = parseInlines(t.tokens ?? [t], siteBase);
				if (children.length) out.push({ type: 'inline', children });
				break;
			}
			case 'list': {
				const list = token as Tokens.List;
				const items = list.items
					.map((item) => parseBlocks(item.tokens, siteBase))
					.filter((item) => item.length > 0);
				if (items.length) {
					out.push({
						type: 'list',
						ordered: Boolean(list.ordered),
						start: typeof list.start === 'number' ? list.start : 1,
						items
					});
				}
				break;
			}
			case 'blockquote': {
				const blocks = parseBlocks((token as Tokens.Blockquote).tokens, siteBase);
				if (blocks.length) out.push({ type: 'blockquote', blocks });
				break;
			}
			case 'code':
				out.push({ type: 'code', text: (token as Tokens.Code).text });
				break;
			case 'hr':
				out.push({ type: 'hr' });
				break;
			// Ignore raw HTML blocks, whitespace, and unsupported tokens.
			default:
				break;
		}
	}
	return out;
}

/** Parse a lesson guide Markdown document into a safe, HTML-free block tree for native Svelte rendering. */
export function parseGuide(markdown: string, siteBase = ''): GuideBlock[] {
	return parseBlocks(Lexer.lex(markdown), siteBase);
}
