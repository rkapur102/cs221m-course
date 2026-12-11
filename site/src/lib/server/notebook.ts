/**
 * Renders a course notebook (.ipynb at the repo root) for its page on the site, at build time: the notebook's
 * own text, code and saved outputs, as the nnsight tutorials show theirs (Amir's example). Nothing here runs
 * code; the page sends readers to Colab for that.
 *
 * Markdown goes through marked (what Jupyter itself uses) and math through MathJax (what Colab and Jupyter use),
 * rendered here to SVG so the page needs no math script. Figures and chart data become files of their own
 * (the [asset] route) instead of being inlined into the page.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { marked } from 'marked';
import { mathjax } from 'mathjax-full/js/mathjax.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';

export type Output =
	/** Printed text. `more` is what folds away behind "Show N more lines". */
	| { t: 'text'; head: string; more?: string; tone?: 'quiet' }
	/** A warning or error: folded, with its last line (the message) left showing. */
	| { t: 'fold'; label: string; body: string; last?: string }
	| { t: 'img'; src: string; width: number; height: number }
	/** A Plotly chart: its saved image first, then the live chart from `data`. */
	| { t: 'chart'; data: string; src?: string; width?: number; height?: number }
	| { t: 'html'; html: string };

export type Block = { t: 'md'; html: string } | { t: 'code'; html: string; outputs: Output[] };

export interface Section {
	id: string;
	label: string;
}

export interface RenderedNotebook {
	/** The notebook's own name: its title heading, without a "Lecture N:" in front. */
	title?: string;
	blocks: Block[];
	sections: Section[];
	hasCharts: boolean;
}

interface Asset {
	type: string;
	body: Buffer | string;
}

// ---- Math ------------------------------------------------------------------------------------------------

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const mathDoc = mathjax.document('', {
	InputJax: new TeX({ packages: AllPackages }),
	OutputJax: new SVG({ fontCache: 'none' })
});

function tex(src: string, display: boolean): string {
	const node = mathDoc.convert(src, { display });
	return adaptor.outerHTML(node);
}

// ---- Markdown --------------------------------------------------------------------------------------------

const PH = (i: number) => `MATHPH${i}X`;

/** Set math aside before marked sees it (so _ and * inside it stay TeX), leaving code spans and blocks alone. */
function protectMath(src: string): { text: string; math: { tex: string; display: boolean }[] } {
	const math: { tex: string; display: boolean }[] = [];
	const parts = src.split(/(```[\s\S]*?```|`[^`\n]*`)/);
	const text = parts
		.map((part, i) => {
			if (i % 2 === 1) return part;
			return part
				.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => (math.push({ tex: t, display: true }), PH(math.length - 1)))
				.replace(/(^|[^\\$])\$([^$\n]+?)\$/g, (_, pre, t) => (math.push({ tex: t, display: false }), pre + PH(math.length - 1)));
		})
		.join('');
	return { text, math };
}

function slugify(s: string): string {
	return s
		.toLowerCase()
		.replace(/<[^>]+>/g, '')
		.replace(/&[a-z]+;/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

/** A heading's leading emoji (0️⃣, ✍) is dropped: the site's headings carry none. */
const LEAD_EMOJI = /^(?:\s*(?:[0-9#*]️?⃣|\p{Extended_Pictographic}️?))+\s*/u;

interface Ctx {
	sections: Section[];
	ids: Set<string>;
	/** Still looking for the title: in the first text cell. */
	first: boolean;
	title?: string;
}

function renderMarkdown(src: string, ctx: Ctx): string {
	const { text, math } = protectMath(src);
	let html = marked.parse(text, { async: false });
	// The page header names the notebook, so its title (the first cell's first heading) is taken out of the text.
	if (ctx.first) {
		ctx.first = false;
		html = html.replace(/^\s*<h[1-6]>([\s\S]*?)<\/h[1-6]>\n?/, (_, inner: string) => {
			ctx.title = inner
				.replace(/<[^>]+>/g, '')
				.replace(LEAD_EMOJI, '')
				.replace(/^Lecture \d+:\s*/, '')
				.trim();
			return '';
		});
	}
	html = html.replace(/<h([1-6])>([\s\S]*?)<\/h\1>/g, (_, level: string, inner: string) => {
		const label = inner.replace(LEAD_EMOJI, '');
		// Notebook H1s after the title and H2s are the page's sections; H3 and below sit under them.
		const lvl = Math.max(2, Number(level));
		let id = slugify(label) || 'section';
		while (ctx.ids.has(id)) id += '-';
		ctx.ids.add(id);
		if (lvl === 2) ctx.sections.push({ id, label: label.replace(/<[^>]+>/g, '') });
		return `<h${Math.min(lvl, 4)} id="${id}">${label}</h${Math.min(lvl, 4)}>`;
	});
	// Links that leave the site open in a new tab, as everywhere else on it.
	html = html.replace(/<a href="(https?:\/\/[^"]*)"/g, '<a href="$1" target="_blank" rel="noopener"');
	// Display math on a line of its own becomes a block; the rest goes back inline.
	html = html.replace(/<p>(MATHPH\d+X)<\/p>/g, '<div class="math-display">$1</div>');
	html = html.replace(/MATHPH(\d+)X/g, (_, i) => {
		const m = math[Number(i)];
		try {
			return tex(m.tex, m.display);
		} catch {
			return m.display ? `$$${m.tex}$$` : `$${m.tex}$`;
		}
	});
	return html;
}

// ---- Code ------------------------------------------------------------------------------------------------

const esc = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** Python, in one ink: only comments are set apart (quieter), so the code reads as text, not color. */
function highlight(src: string): string {
	let out = '';
	let i = 0;
	while (i < src.length) {
		const c = src[i];
		if (c === '#') {
			const end = src.indexOf('\n', i);
			const stop = end < 0 ? src.length : end;
			out += `<span class="c">${esc(src.slice(i, stop))}</span>`;
			i = stop;
		} else if (c === '"' || c === "'") {
			const triple = src.startsWith(c.repeat(3), i);
			const q = triple ? c.repeat(3) : c;
			let j = i + q.length;
			while (j < src.length && !src.startsWith(q, j)) {
				if (src[j] === '\\') j++;
				else if (!triple && src[j] === '\n') break;
				j++;
			}
			j = Math.min(src.length, j + q.length);
			out += esc(src.slice(i, j));
			i = j;
		} else {
			out += esc(c);
			i++;
		}
	}
	return out;
}

// ---- Outputs ---------------------------------------------------------------------------------------------

const ANSI = /\x1b\[[0-9;]*[A-Za-z]/g;

/** Terminal text as it last stood: colors removed, and a progress bar's \r updates collapsed to the final one. */
function cleanText(raw: string): string {
	return raw
		.replace(ANSI, '')
		.split('\n')
		.map((line) => {
			const parts = line.split('\r').filter((p) => p !== '');
			return parts.length ? parts[parts.length - 1] : '';
		})
		.join('\n')
		.replace(/\n+$/, '');
}

/** Install and download chatter from the setup cells, which says nothing about the lesson. */
const NOISE = [
	/^\s*(Requirement already satisfied|Collecting |Downloading |Installing collected|Successfully (installed|built|uninstalled)|Attempting uninstall|Found existing installation|Uninstalling |Using cached |Building wheel|Created wheel|Stored in directory|Preparing metadata|Getting requirements|Obtaining |Cloning into|Looking in indexes)/,
	/^\s*━/,
	/^\s*\|?[█▉▊▋▌▍▎▏ ]+\|/,
	/^\s*remote: /,
	/^\s*(Receiving|Resolving|Updating) (objects|deltas|files)/,
	/^\s*ERROR: pip's dependency resolver/,
	/^\s*\/content\//
];

const SHOW = 12; // lines shown before the rest folds away (only past twice that, so a fold never hides a few lines)

function textOutput(raw: string, tone?: 'quiet'): Output | null {
	const lines = cleanText(raw)
		.split('\n')
		.filter((l) => !NOISE.some((re) => re.test(l)));
	while (lines.length && lines[0].trim() === '') lines.shift();
	if (!lines.length || lines.every((l) => l.trim() === '')) return null;
	if (lines.length <= 2 * SHOW) return { t: 'text', head: lines.join('\n'), tone };
	return { t: 'text', head: lines.slice(0, SHOW).join('\n'), more: lines.slice(SHOW).join('\n'), tone };
}

const join = (v: string | string[] | undefined) => (Array.isArray(v) ? v.join('') : (v ?? ''));

/** Width and height from a PNG's header, so the page keeps the figure's space before it loads. */
function pngSize(buf: Buffer): { width: number; height: number } {
	return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

/** pandas' table HTML, without the <style> it carries (the page styles tables itself). */
function cleanHtml(html: string): string {
	return html.replace(/<style[\s\S]*?<\/style>/g, '');
}

// ---- The notebook ----------------------------------------------------------------------------------------

interface Cell {
	cell_type: 'markdown' | 'code' | 'raw';
	source: string | string[];
	outputs?: {
		output_type: string;
		name?: string;
		text?: string | string[];
		data?: Record<string, unknown>;
		ename?: string;
		evalue?: string;
		traceback?: string[];
	}[];
}

const cache = new Map<string, { nb: RenderedNotebook; assets: Map<string, Asset> }>();

/** The repo root: the site is built from site/, and the notebooks sit one level up. */
const ROOT = resolve(process.cwd(), '..');

function build(file: string): { nb: RenderedNotebook; assets: Map<string, Asset> } {
	const cells: Cell[] = JSON.parse(readFileSync(resolve(ROOT, file), 'utf8')).cells;
	const assets = new Map<string, Asset>();
	const blocks: Block[] = [];
	const ctx: Ctx = { sections: [], ids: new Set<string>(), first: true };
	let hasCharts = false;

	cells.forEach((cell, ci) => {
		const src = join(cell.source);
		if (cell.cell_type === 'markdown') {
			if (src.trim()) blocks.push({ t: 'md', html: renderMarkdown(src, ctx) });
			return;
		}
		if (cell.cell_type !== 'code' || !src.trim()) return;
		const outputs: Output[] = [];
		(cell.outputs ?? []).forEach((o, oi) => {
			const name = `${ci}-${oi}`;
			if (o.output_type === 'stream') {
				const text = join(o.text);
				if (o.name === 'stderr' && /warn/i.test(text)) {
					const body = cleanText(text);
					outputs.push({ t: 'fold', label: 'Warning', body });
				} else {
					const out = textOutput(text, o.name === 'stderr' ? 'quiet' : undefined);
					if (out) outputs.push(out);
				}
				return;
			}
			if (o.output_type === 'error') {
				const body = cleanText((o.traceback ?? []).join('\n'));
				outputs.push({ t: 'fold', label: 'Error', body, last: `${o.ename}: ${o.evalue}` });
				return;
			}
			const data = o.data ?? {};
			const png = data['image/png'] as string | string[] | undefined;
			let pngFile: { src: string; width: number; height: number } | undefined;
			if (png) {
				const buf = Buffer.from(join(png).replace(/\s/g, ''), 'base64');
				assets.set(`${name}.png`, { type: 'image/png', body: buf });
				pngFile = { src: `${name}.png`, ...pngSize(buf) };
			}
			const plotly = data['application/vnd.plotly.v1+json'];
			if (plotly) {
				hasCharts = true;
				assets.set(`${name}.json`, { type: 'application/json', body: JSON.stringify(plotly) });
				outputs.push({ t: 'chart', data: `${name}.json`, ...pngFile });
			} else if (pngFile) {
				outputs.push({ t: 'img', ...pngFile });
			} else if (data['text/html']) {
				outputs.push({ t: 'html', html: cleanHtml(join(data['text/html'] as string[])) });
			} else if (data['text/plain']) {
				const out = textOutput(join(data['text/plain'] as string[]));
				if (out) outputs.push(out);
			}
		});
		blocks.push({ t: 'code', html: highlight(src.replace(/\n+$/, '')), outputs });
	});

	return { nb: { title: ctx.title, blocks, sections: ctx.sections, hasCharts }, assets };
}

function load(file: string) {
	let hit = cache.get(file);
	if (!hit) cache.set(file, (hit = build(file)));
	return hit;
}

export function renderNotebook(file: string): RenderedNotebook {
	return load(file).nb;
}

export function notebookAsset(file: string, name: string): Asset | undefined {
	return load(file).assets.get(name);
}

export function notebookAssetNames(file: string): string[] {
	return [...load(file).assets.keys()];
}
