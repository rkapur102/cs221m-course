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
		/* At least two columns on the narrowest phones; the gaps, photos and role text scale smoothly. */
		grid-template-columns: repeat(auto-fill, minmax(min(9.5rem, calc(50% - 0.75rem)), 1fr));
		gap: clamp(1.75rem, 1.5rem + 1vw, 2rem) clamp(0.75rem, 3vw, 1.25rem);
	}

	li {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
	}

	.headshot {
		width: clamp(6rem, 4.4rem + 6vw, 7rem);
		height: clamp(6rem, 4.4rem + 6vw, 7rem);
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
		/* Eases to 0.74rem on the narrowest phones, so "Designer & Teaching" plus its badge still fits. */
		font-size: clamp(0.74rem, 0.64rem + 0.5vw, 0.82rem);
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
