<script lang="ts">
	import stanfordBadge from '../../../../images/stanford_s_transparent.png';
	import goodfireBadge from '../../../../images/goodfire_logo.PNG';
	import icard from '../../../../images/thomas_icard.png';
	import geiger from '../../../../images/atticus_geiger.jpg';
	import zur from '../../../../images/amir_zur.jpg';
	import huang from '../../../../images/jing_huang.jpg';
	import tao from '../../../../images/junyi_tao.jpg';
	import yamakoshi from '../../../../images/taka_yamakoshi.jpg';
	import vatsavaya from '../../../../images/siri_vatsavaya.jpg';
	import kapur from '../../../../images/rhea_kapur.jpg';
	import ExternalLink from '@lucide/svelte/icons/external-link';

	type Org = 'Stanford' | 'Goodfire';
	interface Member {
		name: string;
		role: string;
		org: Org;
		photo: string;
		position?: string;
		/** Personal website; the name links to it when set. */
		url?: string;
	}

	const staff: Member[] = [
		{ name: 'Thomas Icard', role: 'Instructor', org: 'Stanford', photo: icard, url: 'https://web.stanford.edu/~icard/' },
		{ name: 'Atticus Geiger', role: 'Instructor', org: 'Goodfire', photo: geiger, url: 'https://atticusg.github.io/' },
		{ name: 'Amir Zur', role: 'Instructor', org: 'Stanford', photo: zur, url: 'https://amirzur.github.io/' },
		{ name: 'Jing Huang', role: 'Instructor', org: 'Stanford', photo: huang, url: 'https://explanare.github.io/' },
		{ name: 'Junyi Tao', role: 'Teaching Assistant', org: 'Stanford', photo: tao, url: 'https://www.junyitao.com/' },
		{ name: 'Taka Yamakoshi', role: 'Teaching Assistant', org: 'Stanford', photo: yamakoshi, url: 'https://taka-yamakoshi.github.io/' },
		{
			name: 'Rhea Kapur',
			// The newline puts "Assistant" on its own line at every width.
			role: 'Designer & Teaching\nAssistant',
			org: 'Stanford',
			photo: kapur,
			position: 'center 25%',
			url: 'https://www.rheakapur.info/'
		},
		{
			name: 'Siri Vatsavaya',
			role: 'Course Manager',
			org: 'Goodfire',
			photo: vatsavaya,
			position: 'center 30%',
			url: 'https://www.linkedin.com/in/srihita-vatsavaya-40a53579/'
		}
	];

	const badges: Record<Org, string> = { Stanford: stanfordBadge, Goodfire: goodfireBadge };
</script>

<ul class="staff">
	{#each staff as m (m.name)}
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
				>{#if m.url}<a href={m.url} target="_blank" rel="noopener"
						>{m.name}<ExternalLink class="link-icon" size="0.78em" strokeWidth={2} aria-hidden="true" /></a
					>{:else}{m.name}{/if}</span
			>
			<span class="role">
				<img class="badge" src={badges[m.org]} alt={m.org} width="14" height="14" />{#each m.role.split('\n') as line, i}{#if i > 0}<br />{/if}<span class="line">{line}</span>{/each}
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
		grid-template-columns: repeat(auto-fill, var(--staff-col));
		justify-content: start;
		gap: 2rem var(--staff-gap);
	}

	/* Phones: two fixed, slightly narrower columns with a narrower gap, so two people fit side by side (on
	   the very narrowest screens, under about 350px, they share what width there is). */
	@media (max-width: 30rem) {
		.staff {
			grid-template-columns: repeat(2, min(8.5rem, (100% - 2rem) / 2));
			column-gap: 2rem;
		}
	}


	li {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
	}

	.headshot {
		width: var(--staff-photo);
		height: var(--staff-photo);
		border-radius: 50%;
		object-fit: cover;
		background: #f3efec;
		box-shadow: 0 0 0 1px rgba(26, 26, 26, 0.06);
	}

	.name {
		margin-top: 0.85rem;
		font-family: var(--font-body);
		font-weight: 400;
		font-size: 0.98rem;
		line-height: 1.3;
	}

	/* Linked names keep their usual look plus a faint external-link icon (a hint that also works on phones,
	   which cannot hover). Hovering the name or the photo lights up both at once, with no fade: the name
	   turns cardinal with the site's light link underline, and the photo gets a ring of the same color. */
	.name a {
		color: inherit;
		text-decoration: none;
	}
	/* In the flow, so the photo is centered over the name and its icon together. */
	.name :global(.link-icon) {
		display: inline-block;
		margin-left: 0.3em;
		vertical-align: -0.06em;
		color: var(--cardinal);
		opacity: 0.45;
	}
	.photo {
		display: block;
		border-radius: 50%;
	}
	.headshot {
		outline: 1px solid transparent;
		outline-offset: 3px;
	}
	li:has(a:hover) .name a,
	li:has(a:focus-visible) .name a {
		color: var(--cardinal);
		text-decoration: underline;
		text-decoration-color: var(--link-underline);
		/* A hairline: semibold names would otherwise get a heavy automatic underline. */
		text-decoration-thickness: 1px;
		text-underline-offset: var(--link-offset);
	}
	li:has(a:hover) .name :global(.link-icon),
	li:has(a:focus-visible) .name :global(.link-icon) {
		opacity: 0.85;
	}
	li:has(a:hover) .headshot,
	li:has(a:focus-visible) .headshot {
		outline-color: var(--link-underline);
	}
	.name a:focus-visible {
		outline: 2px solid var(--cardinal);
		outline-offset: 2px;
	}

	/* Inline so a long role wraps with its badge still at the start of the text. */
	.role {
		margin-top: 0.2rem;
		display: inline;
		font-family: var(--font-body);
		font-size: 0.8125rem;
		color: var(--muted);
	}

	/* Each written line of a role stays whole; only the newline in the data breaks it. */
	.line {
		white-space: nowrap;
	}

	.badge {
		display: inline;
		width: auto;
		height: 1em;
		margin-right: 0.3rem;
		vertical-align: -0.12em;
		object-fit: contain;
	}

</style>
