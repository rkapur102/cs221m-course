<script lang="ts">
	import goodfire from '../../../../images/goodfire_name.svg';

	import { setView, viewState } from '../view.svelte.ts';
	import { href } from '../paths';

	// Questions go to Rhea, Amir and Siri directly, in place of the Spring 2026 staff list (Amir's ask).
	const contacts = ['rheak@stanford.edu', 'amirzur@stanford.edu', 'svatsavaya@anthropic.com'];
</script>

{#snippet questions()}
	<p>
		Questions? Please email
		{#each contacts as c, i}<a href="mailto:{c}">{c}</a>{i < contacts.length - 2 ? ', ' : i === contacts.length - 2 ? ', and ' : ''}{/each}.
	</p>
{/snippet}

<footer class="site-footer">
	<div class="inner">
		<div class="text">
			<!-- Order: what this is and where the materials are, who to ask, then how the site was made. -->
			{#if viewState.current === 'enrolled'}
				<p>
					This is the archive of the Spring 2026 course offering.
					<!-- Back to the self-paced course, at the top of its schedule. -->
					<a href={href('/#schedule')} onclick={() => setView('self')}>Return to the self-paced course</a>.
				</p>
				<p>You can access the <a href="https://github.com/rkapur102/cs221m-course" target="_blank" rel="noopener">course materials on GitHub</a>.</p>
				{@render questions()}
			{:else}
				<p>
					Based on the
					<!-- Switches to the archive view and lands at the top of its schedule (from any page). -->
					<a href={href('/#schedule')} onclick={() => setView('enrolled')}>Spring 2026 course offering</a>.
					You can access the <a href="https://github.com/rkapur102/cs221m-course" target="_blank" rel="noopener">course materials on GitHub</a>.
				</p>
				{@render questions()}
			{/if}
			<p class="credit">
				Story trajectory visual theme adapted from Goodfire’s
				“<a href="https://www.goodfire.com/research/stories-in-space" target="_blank" rel="noopener">Meandering on Manifolds</a>”
				(<a href="https://arxiv.org/abs/2605.12412" target="_blank" rel="noopener">Bigelow et al., 2026</a>). Navigation style inspired by
				Notion’s “<a href="https://www.notion.com/a-new-shape-for-work#why-factories-matter" target="_blank" rel="noopener">A new shape for work</a>.”
			</p>
			<p class="credit">Special thanks to <a href="https://x.com/reathchris" target="_blank" rel="noopener">Chris Reath</a> for design feedback.</p>
		</div>
		<div class="sponsor">
			<span class="label caps">Sponsored by</span>
			<a href="https://www.goodfire.com/" class="sponsor-logo" target="_blank" rel="noopener">
				<img src={goodfire} alt="Goodfire" width="163" height="35" />
			</a>
		</div>
	</div>
</footer>

<style>
	.site-footer {
		padding: 2.5rem var(--gutter) 3rem;
		font-size: 0.8rem;
		color: var(--muted);
	}

	.inner {
		max-width: var(--content);
		margin: 0 auto;
		/* The sponsor comes after the text in the page, so when there is not room for both side by side it
		   drops below the text; when there is, the row is reversed and it sits on the left. */
		display: flex;
		flex-direction: row-reverse;
		flex-wrap: wrap;
		gap: 1.5rem 3rem;
		align-items: flex-start;
	}

	/* "Sponsored by" and the logo on one line, so it reads as one credit on every screen. */
	.sponsor {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		/* At the left edge on either layout. */
		margin-right: auto;
	}

	/* The same size and weight as the footer's text. */
	/* A label in the third font's capitals (app.css .caps), beside Goodfire's own capitals wordmark; regular
	   weight, so it stays quieter than the course code. */
	.label {
		font-weight: var(--label-regular);
		color: var(--ink-soft);
		font-size: 0.75rem;
		line-height: 1;
		white-space: nowrap;
	}

	.sponsor-logo img {
		display: block;
		height: 1.4rem;
		width: auto;
	}

	.text {
		flex: 1 1 22rem;
		max-width: 36rem;
	}

	.text p {
		margin: 0 0 0.45rem;
	}

	/* The site's link style (app.css); long addresses may break. */
	a {
		overflow-wrap: anywhere;
	}
</style>
