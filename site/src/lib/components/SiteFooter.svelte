<script lang="ts">
	import goodfire from '../../../../images/goodfire_name.svg';

	import { setView, viewState } from '../view.svelte.ts';

	const email = 'cs221m-spr2526-staff@lists.stanford.edu';
</script>

<footer class="site-footer">
	<div class="inner">
		<div class="sponsor">
			<span class="label">Sponsor:</span>
			<a href="https://www.goodfire.com/" class="sponsor-logo" target="_blank" rel="noopener">
				<img src={goodfire} alt="Goodfire" width="163" height="35" />
			</a>
		</div>
		<div class="text">
			<!-- Order: what this is and where the materials are, who to ask, then how the site was made. -->
			{#if viewState.current === 'enrolled'}
				<p>You can access the <a href="https://github.com/rkapur102/cs221m-course" target="_blank" rel="noopener">course materials on GitHub</a>.</p>
				<p>Questions? Email the course staff at <a href="mailto:{email}">{email}</a>.</p>
			{:else}
				<p>
					Based on the
					<button type="button" class="linklike" onclick={() => setView('enrolled')}>Spring 2026 course offering</button>.
					You can access the <a href="https://github.com/rkapur102/cs221m-course" target="_blank" rel="noopener">course materials on GitHub</a>.
				</p>
				<p>Questions? Email the course staff at <a href="mailto:{email}">{email}</a>.</p>
			{/if}
			<p class="credit">
				Story trajectory visual theme adapted from Goodfire’s
				“<a href="https://www.goodfire.com/research/stories-in-space" target="_blank" rel="noopener">Meandering on Manifolds</a>”
				(<a href="https://arxiv.org/abs/2605.12412" target="_blank" rel="noopener">Bigelow et al., 2026</a>). Navigation style inspired by
				Notion’s “<a href="https://www.notion.com/a-new-shape-for-work#why-factories-matter" target="_blank" rel="noopener">A new shape for work</a>.”
			</p>
			<p class="credit">Special thanks to <a href="https://x.com/reathchris" target="_blank" rel="noopener">Chris Reath</a> for design feedback.</p>
		</div>
	</div>
</footer>

<style>
	.site-footer {
		border-top: 1px solid rgba(26, 26, 26, 0.1);
		padding: 2.5rem var(--gutter) 3rem;
		font-size: 0.9rem;
		color: var(--muted);
	}

	.inner {
		max-width: var(--content);
		margin: 0 auto;
		display: flex;
		flex-wrap: wrap;
		gap: 1.5rem 3rem;
		align-items: flex-start;
		justify-content: space-between;
	}

	.sponsor {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.label {
		font-family: var(--font-body);
		font-size: 0.86rem;
		font-weight: 300;
		/* The height it had as small capitals. */
		line-height: 1.152rem;
	}

	.sponsor-logo img {
		display: block;
		height: 1.6rem;
		width: auto;
	}

	.text {
		flex: 1 1 22rem;
		max-width: 36rem;
	}

	.text p {
		margin: 0 0 0.45rem;
	}

	a {
		color: var(--cardinal);
		text-decoration-color: var(--link-underline);
		text-underline-offset: var(--link-offset);
		overflow-wrap: anywhere;
	}

	.linklike {
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		color: var(--cardinal);
		text-decoration: underline;
		text-decoration-color: var(--link-underline);
		text-underline-offset: var(--link-offset);
		cursor: pointer;
	}

	.linklike:hover {
		text-decoration-color: currentColor;
	}

	.linklike:focus-visible {
		outline: 2px solid var(--cardinal);
		outline-offset: 2px;
	}

	a:hover {
		text-decoration-color: currentColor;
	}
</style>
