/**
 * Renders a course notebook (.ipynb at the repo root) for its page on the site, at build time: the notebook's
 * own text, code and saved outputs, as the nnsight tutorials show theirs (Amir's example). Nothing here runs
 * code; the page sends readers to Colab for that.
 *
 * Markdown goes through marked (what Jupyter itself uses) and math through MathJax (what Colab and Jupyter use),
 * rendered here to SVG so the page needs no math script. Figures and chart data become files of their own
 * (the [asset] route) instead of being inlined into the page.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { marked } from 'marked';
import { mathjax } from 'mathjax-full/js/mathjax.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';

/**
 * How wide a figure or output runs, centered on the text's line (as Anthropic's, Notion's and Thinking
 * Machines' articles step a few things out): the reading column (700px), a step out (840px), or the
 * schedule's width (960px).
 */
export type Tier = 'text' | 'wide' | 'content';

/** The tier for something the notebook shows at `w` pixels wide. */
export function tierFor(w: number | undefined): Tier {
	if (!w || w <= 700) return 'text';
	return w <= 840 ? 'wide' : 'content';
}

export type Output =
	/** Printed text. `more` is what folds away behind "Show N more lines". */
	| { t: 'text'; head: string; more?: string; tone?: 'quiet'; wrap?: boolean; tier: Tier }
	/** A warning or error: folded, with its last line (the message) left showing. */
	| { t: 'fold'; label: string; body: string; last?: string }
	| { t: 'img'; src: string; width: number; height: number; tier: Tier }
	/** A Plotly chart: its saved image first, then the live chart from `data`. */
	| { t: 'chart'; data: string; src?: string; width?: number; height?: number; tier: Tier }
	| { t: 'html'; html: string; tier: Tier };

/** A code cell: its source (a long one folds after its first lines, in `more`) and what it printed or drew. */
export type Block = { t: 'md'; html: string } | { t: 'code'; html: string; more?: string; outputs: Output[] };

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
	// \llbracket and \rrbracket (stmaryrd, which MathJax lacks): the semantic brackets of the RSA notebook.
	InputJax: new TeX({ packages: AllPackages, macros: { llbracket: '[\\![', rrbracket: ']\\!]' } }),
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
	const put = (tex: string, display: boolean) => (math.push({ tex, display }), PH(math.length - 1));
	// Fenced code is left alone; then display math (its TeX quotes, ``like this'', would read as code spans),
	// on a line of its own so it becomes a block; then inline code spans are left alone, and inline math taken.
	const text = src
		.split(/(```[\s\S]*?```)/)
		.map((part, i) => {
			if (i % 2 === 1) return part;
			return part
				.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => `\n\n${put(t, true)}\n\n`)
				.split(/(`[^`\n]+`)/)
				.map((bit, j) => (j % 2 === 1 ? bit : bit.replace(/(^|[^\\$])\$([^$\n]+?)\$/g, (_, pre, t) => pre + put(t, false))))
				.join('');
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
	/** Levels to lift every heading by, where the notebook set its sections one level down (### under a ## title). */
	shift: number;
	file: string;
	assets: Map<string, Asset>;
}

/** A heading's math as plain text for the navigator (\mathcal{M} → M). */
function texText(t: string): string {
	return t
		.replace(/\\[a-zA-Z]+\{([^{}]*)\}/g, '$1')
		.replace(/\\[a-zA-Z]+/g, '')
		.replace(/[{}^_]/g, '')
		.trim();
}

// ---- Figures ---------------------------------------------------------------------------------------------

const REPO_FILE = /^https:\/\/raw\.githubusercontent\.com\/rkapur102\/cs221m-course\/(?:refs\/heads\/)?main\/(figures\/[^"?#]+)$/;
const MIME: Record<string, string> = { png: 'image/png', gif: 'image/gif', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml' };

/** A PNG's or GIF's pixel size, read from its header. */
function imageSize(buf: Buffer): { width: number; height: number } | undefined {
	if (buf.subarray(1, 4).toString() === 'PNG') return pngSize(buf);
	if (buf.subarray(0, 3).toString() === 'GIF') return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
	return undefined;
}

/**
 * The notebook's own figures: served from the repo's figures/ folder (they are not all on main yet, and the
 * site then needs nothing from GitHub), at the width the notebook gives them, and stepping out of the text by
 * that width (as tierFor). A width in percent is a share of the reading column.
 */
function figures(html: string, ctx: Ctx): string {
	html = html.replace(/<img\b([^>]*?)\/?>/g, (tag, attrs: string) => {
		const src = attrs.match(/src="([^"]+)"/)?.[1] ?? '';
		const alt = attrs.match(/alt="([^"]*)"/)?.[1] ?? '';
		const wAttr = attrs.match(/width="?(\d+%?)"?/)?.[1];
		let url = src;
		let size: { width: number; height: number } | undefined;
		const local = REPO_FILE.exec(src);
		if (local) {
			const path = resolve(ROOT, local[1]);
			if (existsSync(path)) {
				const buf = readFileSync(path);
				const base = local[1].split('/').pop()!;
				ctx.assets.set(`f-${base}`, { type: MIME[base.split('.').pop()!.toLowerCase()] ?? 'application/octet-stream', body: buf });
				url = `NBASSET/f-${base}`;
				size = imageSize(buf);
			}
		}
		let w: number | undefined;
		let style = '';
		if (wAttr?.endsWith('%')) style = `width: min(${(43.75 * parseFloat(wAttr)) / 100}rem, 100%)`;
		else if (wAttr) w = Number(wAttr);
		else w = size?.width ?? 840;
		const tier = style ? 'text' : tierFor(w);
		const h = w && size ? Math.round((w * size.height) / size.width) : undefined;
		const dims = w ? ` width="${w}"${h ? ` height="${h}"` : ''}` : '';
		return `<img data-tier="${tier}" src="${url}" alt="${alt}"${dims}${style ? ` style="${style}"` : ''} loading="lazy" decoding="async">`;
	});
	// A figure on its own line is a block at its tier; one inside a sentence stays where it is.
	// (Written as HTML, an image on its own line is a block already, with no paragraph around it.)
	return html
		.replace(/<p>\s*(<img data-tier="(\w+)"[^>]*>)\s*<\/p>/g, '<div class="fig $2">$1</div>')
		.replace(/(^|\n|<\/(?:p|div|ul|ol|blockquote)>)[ \t]*(<img data-tier="(\w+)"[^>]*>)[ \t]*(?=\n|$|<(?:p|div|h\d|ul|ol)\b)/g, '$1<div class="fig $3">$2</div>');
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
		const lvl = Math.max(2, Number(level) - ctx.shift);
		const plain = label
			.replace(/MATHPH(\d+)X/g, (_m, i) => texText(math[Number(i)].tex))
			.replace(/<[^>]+>/g, '')
			.replace(/\s+/g, ' ')
			.trim();
		let id = slugify(plain) || 'section';
		while (ctx.ids.has(id)) id += '-';
		ctx.ids.add(id);
		if (lvl === 2) ctx.sections.push({ id, label: plain });
		// Each section opens on a hairline across the schedule's width (Notion's section rules, in the site's line).
		const rule = lvl === 2 ? '<hr class="section">' : '';
		return `${rule}<h${Math.min(lvl, 4)} id="${id}">${label}</h${Math.min(lvl, 4)}>`;
	});
	html = figures(html, ctx);
	// Tables scroll inside their own box; one whose content needs more than the text's width steps out a little.
	html = html.replace(/<table>[\s\S]*?<\/table>/g, (t) => `<div class="table ${tableTier(t) === 'text' ? 'text' : 'wide'}">${t}</div>`);
	// Keycap digits in running text ("section 2️⃣") read as plain numbers, as the site sets them.
	html = html.replace(/([0-9#*])\uFE0F?\u20E3/g, '$1');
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
	/^\s*\/content\//,
	// tqdm progress bars: a record of waiting, which a page that runs nothing has no use for.
	/(\d+(\.\d+)?(it\/s|s\/it)\]|\|[█▉▊▋▌▍▎▏ ]*\|\s*\d+\/\d+)/
];

const SHOW = 12; // lines shown before the rest folds away (only past twice that, so a fold never hides a few lines)

function textOutput(raw: string, tone?: 'quiet'): Output | null {
	let lines = cleanText(raw)
		.split('\n')
		.filter((l) => !NOISE.some((re) => re.test(l)));
	while (lines.length && lines[0].trim() === '') lines.shift();
	if (!lines.length || lines.every((l) => l.trim() === '')) return null;
	// Printed source indented as it sat in its class: shifted left by the indent every line shares.
	const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length));
	if (indent > 0) lines = lines.map((l) => l.slice(indent));
	// Sentences (generated text) wrap like text; anything laid out with runs of spaces keeps its columns.
	const wrap = !lines.some((l) => /\S {2,}\S|\t/.test(l)) || undefined;
	// Columns wider than the reading column (85 characters of code type) step out a little.
	const tier: Tier = !wrap && Math.max(...lines.map((l) => l.length)) > 85 ? 'wide' : 'text';
	if (lines.length <= 2 * SHOW) return { t: 'text', head: lines.join('\n'), tone, wrap, tier };
	return { t: 'text', head: lines.slice(0, SHOW).join('\n'), more: lines.slice(SHOW).join('\n'), tone, wrap, tier };
}

const join = (v: string | string[] | undefined) => (Array.isArray(v) ? v.join('') : (v ?? ''));

/** Width and height from a PNG's header, so the page keeps the figure's space before it loads. */
function pngSize(buf: Buffer): { width: number; height: number } {
	return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

/**
 * How far an HTML output steps out: a table by the width its widest row needs (about 7.5px a character at the
 * page's 14px table type, plus each cell's padding), so a small table stays on the text's edge and only a wide
 * one steps out; other HTML (examples laid out by the notebook's own helpers) stays under its code.
 */
function htmlTier(html: string): Tier {
	return /<table\b/.test(html) ? tableTier(html) : 'text';
}

/** A table's width from its longest cell in each column (math counts as its placeholder, a few characters). */
function tableTier(html: string): Tier {
	const strip = (c: string) => c.replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ').trim();
	const widths: number[] = [];
	for (const row of html.match(/<tr[\s\S]*?<\/tr>/g) ?? []) {
		(row.match(/<t[hd]\b[\s\S]*?<\/t[hd]>/g) ?? []).forEach((c, i) => (widths[i] = Math.max(widths[i] ?? 0, strip(c).length)));
	}
	return tierFor(widths.reduce((sum, n) => sum + n * 7.5 + 24, 0));
}

/** pandas' table HTML, without the <style> it carries (the page styles tables itself). */
function cleanHtml(html: string): string {
	return html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/(<table\b[^>]*?)\s+border="\d+"/g, '$1');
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
	// A notebook whose title is ## sets its sections at ###: lifted one level, so they are the page's sections.
	const md = cells.filter((c) => c.cell_type === 'markdown').map((c) => join(c.source)).join('\n');
	const h2 = (md.match(/^## /gm) ?? []).length;
	const h3 = (md.match(/^### /gm) ?? []).length;
	const shift = !/^# /m.test(md) && h2 <= 2 && h3 >= 2 ? 1 : 0;
	const ctx: Ctx = { sections: [], ids: new Set<string>(), first: true, shift, file, assets };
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
			const plotly = data['application/vnd.plotly.v1+json'] as { data?: unknown[] } | undefined;
			// An exercise's chart saved before it was filled in has no traces: nothing to show.
			if (plotly && !plotly.data?.length) return;
			if (plotly) {
				hasCharts = true;
				assets.set(`${name}.json`, { type: 'application/json', body: JSON.stringify(plotly) });
				const lw = (plotly as { layout?: { width?: number } }).layout?.width;
				outputs.push({ t: 'chart', data: `${name}.json`, ...pngFile, tier: lw ? tierFor(lw) : 'content' });
			} else if (pngFile) {
				outputs.push({ t: 'img', ...pngFile, tier: tierFor(pngFile.width) });
			} else if (data['text/html']) {
				const html = join(data['text/html'] as string[]);
				// NDIF's job-status lines ("✓ [id] COMPLETED (3.5s)"): a record of the run, not a result.
				if (/\[[0-9a-f]{32}\][\s\S]*(COMPLETED|RECEIVED|QUEUED|RUNNING|APPROVED)/.test(html)) return;
				outputs.push({ t: 'html', html: cleanHtml(html), tier: htmlTier(html) });
			} else if (data['text/plain']) {
				const out = textOutput(join(data['text/plain'] as string[]));
				if (out) outputs.push(out);
			}
		});
		// Long cells (data and helper code) fold after their first lines, as long printouts do.
		const code = highlight(src.replace(/\n+$/, '')).split('\n');
		const fold = code.length > 40;
		blocks.push({ t: 'code', html: (fold ? code.slice(0, 24) : code).join('\n'), more: fold ? code.slice(24).join('\n') : undefined, outputs });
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
