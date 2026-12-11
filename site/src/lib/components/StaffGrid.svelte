<script lang="ts">
	// The Stanford S with a white tree, as in the tab icon.
	import stanfordBadge from '../../../../images/stanford_s_white_tree.png';
	import goodfireBadge from '../../../../images/goodfire_logo.PNG';
	// Anthropic's symbol, from Simple Icons (simple-icons 16.40.0, its brand color #191919).
	import anthropicBadge from '../../../../images/anthropic_logo.svg';
	import icard from '../../../../images/thomas_icard.png';
	import geiger from '../../../../images/atticus_geiger.jpg';
	import zur from '../../../../images/amir_zur.jpg';
	import huang from '../../../../images/jing_huang.jpg';
	import tao from '../../../../images/junyi_tao.jpg';
	import yamakoshi from '../../../../images/taka_yamakoshi.jpg';
	import vatsavaya from '../../../../images/siri_vatsavaya.jpg';
	import kapur from '../../../../images/rhea_kapur.jpg';
	import ExternalLink from '@lucide/svelte/icons/external-link';

	type Org = 'Stanford' | 'Goodfire' | 'Anthropic';
	interface Member {
		name: string;
		role: string;
		org: Org;
		photo: string;
		/** Where the circle crops a portrait photo (square photos fill it as they are). */
		position?: string;
		/** Personal website; the name links to it when set. */
		url?: string;
	}

	const staff: Member[] = [
		{ name: 'Thomas Icard', role: 'Instructor', org: 'Stanford', photo: icard, url: 'https://web.stanford.edu/~icard/' },
		{ name: 'Atticus Geiger', role: 'Instructor', org: 'Goodfire', photo: geiger, position: 'center 25%', url: 'https://atticusg.github.io/' },
		{ name: 'Amir Zur', role: 'Instructor', org: 'Stanford', photo: zur, url: 'https://amirzur.github.io/' },
		{ name: 'Jing Huang', role: 'Instructor', org: 'Stanford', photo: huang, url: 'https://explanare.github.io/' },
		{ name: 'Junyi Tao', role: 'Teaching Assistant', org: 'Stanford', photo: tao, position: 'center 25%', url: 'https://www.junyitao.com/' },
		{ name: 'Taka Yamakoshi', role: 'Teaching Assistant', org: 'Stanford', photo: yamakoshi, position: 'center 25%', url: 'https://taka-yamakoshi.github.io/' },
		{
			name: 'Rhea Kapur',
			// Two lines at every width: the badge's line short, the second "Teaching Assistant" as for the TAs.
			role: 'Designer &\nTeaching Assistant',
			org: 'Stanford',
			photo: kapur,
			url: 'https://www.rheakapur.info/'
		},
		{
			name: 'Siri Vatsavaya',
			role: 'Course Manager',
			// Now at Anthropic.
			org: 'Anthropic',
			photo: vatsavaya,
			position: 'center 30%',
			url: 'https://www.linkedin.com/in/srihita-vatsavaya-40a53579/'
		}
	];

	const badges: Record<Org, string> = { Stanford: stanfordBadge, Goodfire: goodfireBadge, Anthropic: anthropicBadge };

	/** A name's words before its last, and its last, which keeps the link icon beside it when the name wraps. */
	function nameParts(name: string): [string, string] {
		const i = name.lastIndexOf(' ');
		return i < 0 ? ['', name] : [name.slice(0, i + 1), name.slice(i + 1)];
	}

	/**
	 * Every row the same height (the grid lines behind fall evenly between rows): as tall as the tallest
	 * person (photo, name and role, however many lines each takes), plus the cell's padding. In each row the
	 * tallest person is centered in their cell and the others' photos line up with theirs, so photos stay
	 * level across a row and every block of text reads as centered in its box. Measured, since only the
	 * page knows where a name or role breaks; without it (before the script runs) the CSS fallback holds.
	 */
	function centerRows(ul: HTMLUListElement) {
		const items = [...ul.children] as HTMLElement[];
		const height = (li: HTMLElement) => {
			const first = li.firstElementChild as HTMLElement;
			const last = li.lastElementChild as HTMLElement;
			return last.offsetTop + last.offsetHeight - first.offsetTop;
		};
		const layout = () => {
			const heights = items.map(height);
			const tallest = Math.max(...heights);
			const pad = parseFloat(getComputedStyle(ul).getPropertyValue('--cell-pad')) * parseFloat(getComputedStyle(document.documentElement).fontSize);
			const row = tallest + 2 * pad;
			ul.style.setProperty('--row', `${row}px`);
			// Group by grid row (the same top), then center each row's tallest.
			const rows = new Map<number, number[]>();
			items.forEach((li, i) => rows.set(li.offsetTop, [...(rows.get(li.offsetTop) ?? []), i]));
			for (const members of rows.values()) {
				const top = (row - Math.max(...members.map((i) => heights[i]))) / 2;
				for (const i of members) items[i].style.paddingTop = `${top}px`;
			}
		};
		layout();
		const observer = new ResizeObserver(layout);
		observer.observe(ul);
		document.fonts?.ready.then(layout);
		return { destroy: () => observer.disconnect() };
	}
</script>

<ul class="staff" use:centerRows>
	{#each staff as m (m.name)}
		{@const [first, ...more] = m.role.split('\n')}
		<li>
			{#snippet photo()}
				<img
					class="headshot"
					src={m.photo}
					alt={m.name}
					width="112"
					height="112"
					loading="lazy"
					decoding="async"
					style:object-position={m.position}
				/>
			{/snippet}
			{#if m.url}
				<!-- The photo opens the same link; keyboard and screen-reader users get it once, from the name. -->
				<a class="photo" href={m.url} target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">{@render photo()}</a>
			{:else}
				{@render photo()}
			{/if}
			<span class="name"
				>{#if m.url}{@const [lead, last] = nameParts(m.name)}<a href={m.url} target="_blank" rel="noopener"
						>{lead}<span class="keep">{last}<ExternalLink class="link-icon" size="0.78em" strokeWidth={2} aria-hidden="true" /></span></a
					>{:else}{m.name}{/if}</span
			>
			<span class="role">
				<span class="line first"><img class="badge" src={badges[m.org]} alt={m.org} width="14" height="14" />{first}</span>{#each more as line}<span class="line">{line}</span>{/each}
			</span>
		</li>
	{/each}
</ul>

<style>
	.staff {
		list-style: none;
		/* Text under a heading carries room above its letters (its line height); photos carry none. This
		   matches the space under "Staff" to the space under the other section headings. */
		margin: 0;
		/* Padding, not margin: a margin would collapse into the heading's. */
		padding: 0.5rem 0 0;
		display: grid;
		/* Fixed columns and gaps (app.css --staff-col, --staff-gap): as many as fit, at most four (the section
		   is four wide), so it steps 4, 3, 2 as the window narrows; nothing stretches. Only on phones do the two
		   columns share the width (below). */
		--col: var(--staff-col);
		--gap: var(--staff-gap);
		/* Every row the same height, so the grid behind (below) falls evenly between the rows. Tall enough
		   for photo, name and a two-line role (12.4rem) with room to spare; entries are centered in it (li). */
		--cell-pad: 0.85rem;
		--row: calc(12.4rem + 2 * var(--cell-pad));
		--row-gap: 0.85rem;
		grid-template-columns: repeat(auto-fill, var(--col));
		grid-auto-rows: var(--row);
		justify-content: start;
		gap: var(--row-gap) var(--gap);
		position: relative;
		isolation: isolate;
	}

	/* The trajectory plots' floor grid behind the people (Chris: bring the grid motif to the staff): faint
	   1px lines (10% ink at the center, as on the plots) between the columns and between the rows, so each
	   person sits in a cell. It runs a cell past the outer people and fades out into the margins, so it never
	   reads as a box. Built from the same column, gap and row sizes, it follows the 4, 3, 2 steps. */
	.staff::before {
		content: '';
		position: absolute;
		z-index: -1;
		--px: calc(var(--col) + var(--gap));
		--py: calc(var(--row) + var(--row-gap));
		/* Lines half a gap outside the people, running a cell further out to the sides and half a cell up
		   and down, where they fade. */
		--ext-y: calc(0.5 * var(--py));
		left: calc(-0.5 * var(--gap) - var(--px));
		right: calc(-0.5 * var(--gap) - var(--px) - 1px);
		top: calc(0.5rem - 0.5 * var(--row-gap) - var(--ext-y));
		bottom: calc(-0.5 * var(--row-gap) - var(--ext-y) - 1px);
		background-position: 0 var(--ext-y);
		background-image:
			linear-gradient(to right, rgba(26, 26, 26, 0.1) 1px, transparent 1px),
			linear-gradient(to bottom, rgba(26, 26, 26, 0.1) 1px, transparent 1px);
		background-size: var(--px) var(--py);
		/* Full strength over the people; across the extra cell on each side it fades to nothing, sideways
		   into the margins, and over half a cell up and down past the first and last rows. */
		mask-image:
			linear-gradient(to right, transparent, #000 var(--px), #000 calc(100% - var(--px)), transparent),
			linear-gradient(to bottom, transparent, #000 var(--ext-y), #000 calc(100% - var(--ext-y)), transparent);
		-webkit-mask-composite: source-in;
		mask-composite: intersect;
		pointer-events: none;
	}

	/* Phones: two fixed, slightly narrower columns with a narrower gap, so two people fit side by side (on
	   the very narrowest screens, under about 350px, they share what width there is). */
	@media (max-width: 30rem) {
		.staff {
			--col: 8.5rem;
			--gap: 2rem;
			grid-template-columns: repeat(2, min(var(--col), (100% - var(--gap)) / 2));
		}
		/* The sides are cut off by the screen's edge here, so the lines reach further up and down instead
		   (most of a cell), fading toward the heading above and the contact line below. */
		.staff::before {
			--ext-y: calc(0.8 * var(--py));
		}
	}


	/* Each person centered in their cell, up and down as well as across (Chris): a one-line entry (photo,
	   name, role) has equal space above and below. The offset is worked out from the entry's own sizes,
	   the same for every cell, so all photos in a row stay level; a role's second line (Rhea's) or a name
	   that wraps on the narrowest phones runs on below. */
	li {
		--name-gap: 1.25rem;
		--name-size: 0.98rem;
		--name-lh: 1.3;
		--role-size: 0.8125rem;
		--role-lh: 1.5;
		--entry: calc(var(--staff-photo) + var(--name-gap) + var(--name-size) * var(--name-lh) + 0.2rem + var(--role-size) * var(--role-lh));
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-start;
		padding-top: calc((var(--row) - var(--entry)) / 2);
		text-align: center;
	}

	.headshot {
		/* A block, so no text line box adds room under it (the space to the name is all --name-gap). */
		display: block;
		width: var(--staff-photo);
		height: var(--staff-photo);
		border-radius: 50%;
		object-fit: cover;
		background: #f3efec;
		box-shadow: 0 0 0 1px rgba(26, 26, 26, 0.06);
		/* Greyscale at rest, color on hover, switching at once with the ring (Chris: a lightweight effect).
		   Phones, which cannot hover, stay greyscale. */
		filter: grayscale(1);
	}

	li:has(a:focus-visible) .headshot {
		filter: none;
	}
	@media (hover: hover) {
		li:has(a:hover) .headshot {
			filter: none;
		}
	}

	.name {
		margin-top: var(--name-gap);
		font-family: var(--font-body);
		font-weight: var(--ui-weight);
		font-size: var(--name-size);
		line-height: var(--name-lh);
	}

	/* Linked names keep their usual look plus a faint external-link icon (a hint that also works on phones,
	   which cannot hover). Hovering the name or the photo lights up both at once, with no fade: the name
	   turns cardinal with the site's light link underline, and the photo gets a ring of the same color. */
	.name a {
		color: inherit;
		text-decoration: none;
	}
	/* The name and its icon centered together under the photo (Rhea). A long name may wrap on narrow
	   phones (the row grows to fit, centerRows); its icon stays with the last word. */
	.keep {
		white-space: nowrap;
	}
	.name :global(.link-icon) {
		margin-left: 0.3em;
		vertical-align: -0.05em;
		/* The quieter ink at rest, as every small icon; red with the name on hover. */
		color: var(--ink-soft);
	}
	.photo {
		display: block;
		border-radius: 50%;
	}
	.headshot {
		outline: 1px solid transparent;
		outline-offset: 3px;
	}
	li:has(a:focus-visible) .name a {
		color: var(--cardinal);
		text-decoration: underline;
		text-decoration-color: var(--link-underline);
		/* A hairline: semibold names would otherwise get a heavy automatic underline. */
		text-decoration-thickness: 1px;
		text-underline-offset: var(--link-offset);
	}
	li:has(a:focus-visible) .name :global(.link-icon) {
		color: var(--cardinal);
	}
	li:has(a:focus-visible) .headshot {
		outline-color: var(--link-underline);
	}
	/* The same on hover, only with a mouse (a phone would keep it lit after a tap). */
	@media (hover: hover) {
		li:has(a:hover) .name a {
			color: var(--cardinal);
			text-decoration: underline;
			text-decoration-color: var(--link-underline);
			text-decoration-thickness: 1px;
			text-underline-offset: var(--link-offset);
		}
		li:has(a:hover) .name :global(.link-icon) {
			color: var(--cardinal);
		}
		li:has(a:hover) .headshot {
			outline-color: var(--link-underline);
		}
	}
	.name a:focus-visible {
		outline: 2px solid var(--cardinal);
		outline-offset: 2px;
	}

	.role {
		margin-top: 0.2rem;
		display: block;
		line-height: var(--role-lh);
		font-family: var(--font-body);
		font-size: var(--role-size);
		color: var(--muted);
	}

	/* Phones: roles one step smaller, so "Teaching Assistant" and its badge fit the narrower columns. Names
	   keep their size, a step above the roles, and may wrap (the rows grow to fit). */
	@media (max-width: 30rem) {
		li {
			--role-size: 0.75rem;
		}
	}

	/* Each written line of a role stays whole; only the newline in the data breaks it. */
	.line {
		white-space: nowrap;
	}

	/* Each line of a role on its own line, centered. */
	.line {
		display: block;
	}

	/* The badge and the role's first line centered together as one line under the photo (Rhea). */
	.first {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.3rem;
	}
	.badge {
		flex: none;
		width: auto;
		height: 1em;
		object-fit: contain;
	}

</style>
