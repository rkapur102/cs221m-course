var e=({status:e,message:t})=>`<!doctype html>
<!-- Shown when the site fails before its own error page (routes/+error.svelte) can draw: an error in the
     layout, top bar or footer. None of the site's code runs here, so this copies that page by hand: the
     logo (a still of the top bar's), the label, title and line, the Home pill and the footer. Keep it in
     step with +error.svelte, SiteFooter.svelte and the staff emails (course.ts). SvelteKit fills in only
     the status here (no asset path), so fonts and links try the site's root, then the temporary preview's
     /cs221m-course (drop that when the site goes live). -->
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<meta name="robots" content="noindex" />
		<title>Something went wrong | CS 221M</title>
		<style>
			@font-face {
				font-family: 'Playfair';
				src:
					url('/fonts/Playfair-Variable.woff2') format('woff2'),
					url('/cs221m-course/fonts/Playfair-Variable.woff2') format('woff2');
				font-weight: 300 900;
				font-display: block;
			}
			@font-face {
				font-family: 'Geist Mono';
				src:
					url('/fonts/GeistMono-Variable.woff2') format('woff2'),
					url('/cs221m-course/fonts/GeistMono-Variable.woff2') format('woff2');
				font-weight: 100 900;
				font-display: block;
			}
			@font-face {
				font-family: 'Geologica';
				src:
					url('/fonts/Geologica-Variable.woff2') format('woff2'),
					url('/cs221m-course/fonts/Geologica-Variable.woff2') format('woff2');
				font-weight: 100 900;
				font-display: block;
			}
			:root {
				--cardinal: #8c1515;
				--ink: #1a1a1a;
				--ink-soft: rgba(26, 26, 26, 0.8);
				--outline: rgba(26, 26, 26, 0.15);
				--label: 'Geist Mono', ui-monospace, monospace;
				--label-tracking: calc(0.04em + 0.03rem);
				--gutter: 1.5rem;
			}
			html {
				background: #fff;
				font-synthesis-style: none;
			}
			body {
				margin: 0;
				min-height: 100vh;
				display: flex;
				flex-direction: column;
				color: var(--ink);
				font-family: 'Geologica', system-ui, sans-serif;
				font-weight: 280;
				line-height: 1.55;
				-webkit-font-smoothing: antialiased;
			}
			.caps {
				font-family: var(--label);
				font-weight: 640;
				text-transform: uppercase;
				letter-spacing: var(--label-tracking);
			}
			a {
				color: inherit;
				text-decoration: underline 1px rgba(140, 21, 21, 0.35);
				text-underline-offset: 0.18em;
			}
			a:hover {
				color: var(--cardinal);
				text-decoration-color: var(--cardinal);
			}
			.topbar {
				position: fixed;
				top: 0;
				left: 0;
				height: 84px;
				padding: 0 var(--gutter);
			}
			.logo {
				display: block;
				margin-top: 14px;
				width: 56px;
				height: 56px;
			}
			.logo img {
				display: block;
				width: 100%;
				height: 100%;
			}
			main {
				flex: 1 0 auto;
				display: flex;
				flex-direction: column;
				padding: 7rem 0 0;
			}
			header {
				width: min(43.75rem, 100% - 2 * var(--gutter));
				margin: 0 auto 2.5rem;
				text-align: center;
			}
			.code {
				margin: 0 0 0.5rem;
				font-size: 1.125rem;
				line-height: 1.2;
			}
			h1 {
				margin: 0;
				font-family: 'Playfair', Georgia, serif;
				font-weight: 600;
				font-variant-numeric: lining-nums;
				line-height: 1.15;
				letter-spacing: -0.01em;
				font-size: clamp(2.6rem, 7vw, 4rem);
			}
			.line {
				margin: 1rem 0 0;
				font-size: 1.0625rem;
				line-height: 1.55;
				text-wrap: balance;
			}
			.cta {
				margin: auto auto 5rem;
				display: flex;
				justify-content: center;
			}
			.pill {
				display: inline-flex;
				align-items: center;
				gap: 0.6em;
				padding: 0.72rem 1.15rem;
				font-size: 0.8125rem;
				line-height: 1;
				text-box: trim-both cap alphabetic;
				white-space: nowrap;
				color: var(--ink);
				border: 1px solid var(--outline);
				border-radius: 999px;
				text-decoration: none;
				transition:
					background-color 150ms ease,
					border-color 150ms ease,
					color 150ms ease;
			}
			.pill:hover {
				color: var(--cardinal);
				background: #fdf4ee;
				border-color: var(--cardinal);
			}
			.pill:focus-visible {
				outline: 2px solid var(--cardinal);
				outline-offset: 3px;
			}
			footer {
				padding: 2.5rem var(--gutter) 3rem;
				font-size: 0.8rem;
			}
			.inner {
				max-width: 60rem;
				margin: 0 auto;
				display: flex;
				flex-direction: row-reverse;
				flex-wrap: wrap;
				gap: 1.5rem 3rem;
				align-items: flex-start;
			}
			.sponsor {
				display: flex;
				align-items: center;
				gap: 0.6rem;
				margin-right: auto;
			}
			.sponsor .caps {
				font-weight: 510;
				color: var(--ink-soft);
				font-size: 0.75rem;
				line-height: 1;
				white-space: nowrap;
			}
			.sponsor a {
				text-decoration: none;
			}
			.text {
				flex: 1 1 22rem;
				max-width: 36rem;
			}
			.text p {
				margin: 0 0 0.45rem;
			}
			.text a {
				overflow-wrap: anywhere;
			}
			/* Links that leave the site: the outbound icon after them, as app.css draws it. */
			.text a[href^='http']::after {
				content: '\\2060';
				display: inline;
				padding-left: 0.72em;
				margin-left: 0.22em;
				/* Painted only in the icon's own square: Safari masks an inline box only within its mask image, so a
				   fill across the whole box shows as black bars above and below the icon. */
				background: linear-gradient(currentColor, currentColor) center / 0.72em 0.72em no-repeat;
				-webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M15 3h6v6'/%3E%3Cpath d='M10 14 21 3'/%3E%3Cpath d='M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'/%3E%3C/svg%3E") center / contain no-repeat;
				mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M15 3h6v6'/%3E%3Cpath d='M10 14 21 3'/%3E%3Cpath d='M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'/%3E%3C/svg%3E") center / contain no-repeat;
			}
		</style>
	</head>
	<body>
		<div class="topbar">
			<a class="logo home" href="/" aria-label="CS 221M home"><img src="data:image/png;base64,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" alt="" /></a>
		</div>
		<main>
			<header>
				<p class="code caps">Error `+e+`</p>
				<h1 id="title">Something went wrong</h1>
				<p class="line" id="line">This page couldn't load. Try again in a moment.</p>
			</header>
			<p class="cta">
				<a class="pill caps home" href="/"
					>Home<svg width="0.9em" height="0.9em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg></a
				>
			</p>
		</main>
		<footer>
			<div class="inner">
				<div class="text">
					<p>
						Based on the <a class="home" href="/">Spring 2026 course offering</a>. You can access the
						<a href="https://github.com/rkapur102/cs221m-course" target="_blank" rel="noopener">course materials on GitHub</a>.
					</p>
					<p>
						Questions? Please email <a href="mailto:rheak@stanford.edu">rheak@stanford.edu</a>,
						<a href="mailto:amirzur@stanford.edu">amirzur@stanford.edu</a>, and
						<a href="mailto:svatsavaya@anthropic.com">svatsavaya@anthropic.com</a>.
					</p>
					<p>
						Trajectory visuals come from Goodfire’s
						“<a href="https://www.goodfire.com/research/stories-in-space" target="_blank" rel="noopener">Meandering on Manifolds</a>”
						(<a href="https://arxiv.org/abs/2605.12412" target="_blank" rel="noopener">Bigelow et al., 2026</a>). Each line follows a
						language model’s activations as it reads a story. Each dot is a sentence from one of these stories, colored by the emotion
						it was rated as expressing most.
					</p>
					<p>
						Navigation style inspired by Notion’s
						“<a href="https://www.notion.com/a-new-shape-for-work#why-factories-matter" target="_blank" rel="noopener">A new shape for work</a>”
						and Anthropic’s <a href="https://www.anthropic.com/claude-fable-and-mythos-5-2" target="_blank" rel="noopener">Claude Fable 5.2 and Mythos 5.2 announcement</a>.
					</p>
					<p>Special thanks to <a href="https://x.com/reathchris" target="_blank" rel="noopener">Chris Reath</a> for design feedback.</p>
				</div>
				<div class="sponsor">
					<span class="caps">Sponsored by</span>
					<a href="https://www.goodfire.com/" target="_blank" rel="noopener"><svg role="img" aria-label="Goodfire" style="display:block;height:1.4rem;width:auto" width="163" height="35" viewBox="0 0 163 35" fill="none" xmlns="http://www.w3.org/2000/svg">
<mask id="mask0_190_140" style="mask-type:luminance" maskUnits="userSpaceOnUse" x="0" y="0" width="163" height="35">
<path d="M162.195 0.953677L0.197754 0L0.000236291 33.5515L161.997 34.5052L162.195 0.953677Z" fill="white"/>
</mask>
<g mask="url(#mask0_190_140)">
<path d="M49.9333 16.9498L45.4017 16.9231C45.4017 16.9231 45.3675 18.9534 47.1273 18.9638L47.8878 18.9682L47.8769 20.8267C47.3592 21.1928 46.3774 21.4702 45.7059 21.4663C43.1345 21.4511 41.3036 19.4704 41.3181 17.0169C41.3325 14.5633 43.288 12.7004 45.7575 12.7149C46.5657 12.7197 47.6048 12.993 48.3773 13.6691C48.5483 13.8165 48.7712 13.8019 48.9027 13.6213L49.8564 12.1916C49.9687 12.0299 49.935 11.8038 49.7735 11.666C48.7127 10.7655 47.0795 10.3167 45.7621 10.3089C41.9336 10.2864 38.9058 13.2123 38.8835 17.0057C38.8611 20.7991 41.8639 23.7605 45.6923 23.783C47.1625 23.7917 48.9637 23.2613 49.9766 22.5766C50.098 22.4915 50.1851 22.3011 50.186 22.1578L50.2149 17.2442C50.216 17.0628 50.1052 16.9508 49.9333 16.9498Z" fill="#333131"/>
<path d="M62.413 10.4065C58.7022 10.4133 55.6192 13.5108 55.6483 17.2185C55.677 20.9931 58.6705 23.8972 62.4705 23.8782C66.1591 23.8585 69.229 20.8023 69.2094 17.1137C69.1871 13.3424 66.2064 10.4002 62.413 10.4065ZM62.402 21.4527C59.958 21.4383 58.0596 19.5591 58.0739 17.1342C58.0882 14.7092 60.0184 12.8079 62.4528 12.8222C64.8873 12.8365 66.7951 14.7414 66.7807 17.1854C66.7663 19.6294 64.8461 21.4671 62.402 21.4527Z" fill="#333131"/>
<path d="M81.042 10.5163C77.3312 10.5231 74.2482 13.6207 74.2773 17.3284C74.3061 21.1029 77.2996 24.007 81.0995 23.9881C84.7882 23.9684 87.8581 20.9122 87.8384 17.2236C87.8161 13.4522 84.8355 10.51 81.042 10.5163ZM81.0342 21.5626C78.5902 21.5482 76.6918 19.669 76.7061 17.244C76.7204 14.8191 78.6506 12.9177 81.0851 12.9321C83.5195 12.9464 85.4273 14.8513 85.4129 17.2953C85.3985 19.7393 83.4783 21.577 81.0342 21.5626Z" fill="#333131"/>
<path d="M98.9307 10.8192L94.1126 10.7908C93.9026 10.7896 93.7329 10.9572 93.7317 11.1672L93.6592 23.4798C93.6579 23.6962 93.8193 23.8595 94.0516 23.8608L98.8187 23.8889C102.708 23.9118 105.493 21.1657 105.515 17.3979C105.537 13.63 102.781 10.8418 98.9276 10.8191L98.9307 10.8192ZM98.8228 21.5816L96.105 21.5656L96.1549 13.0815L98.9078 13.0882C101.333 13.0928 103.094 14.9809 103.08 17.3803C103.066 19.7799 101.283 21.5929 98.8228 21.5784L98.8228 21.5816Z" fill="#333131"/>
<path d="M128.643 10.9751L126.793 10.9642C126.612 10.9631 126.51 11.0644 126.509 11.2553L126.435 23.7746C126.434 23.9306 126.561 24.0587 126.716 24.0596L128.566 24.0705C128.754 24.0716 128.859 23.9703 128.86 23.7889L128.934 11.2696C128.935 11.1073 128.806 10.976 128.643 10.9751Z" fill="#333131"/>
<path d="M145.959 16.1626C145.976 13.2188 143.77 11.0832 140.705 11.0651L135.958 11.0372C135.734 11.0359 135.568 11.1908 135.567 11.404L135.494 23.7325C135.493 23.9647 135.654 24.1122 135.881 24.1135L137.548 24.1233C137.759 24.1246 137.927 23.9569 137.929 23.7468L137.944 21.096L140.646 21.1119C140.955 21.1137 141.248 21.0995 141.541 21.0566L142.874 23.8363C142.968 24.0183 143.149 24.1563 143.311 24.1573L145.205 24.1684C145.482 24.17 145.585 23.9733 145.456 23.7211L143.719 20.2865C145.092 19.4163 145.945 17.9415 145.956 16.1625L145.959 16.1626ZM140.506 19.0837L137.959 19.0687L137.994 13.1751L140.541 13.1901C142.262 13.2002 143.544 14.4394 143.534 16.1323C143.524 17.8253 142.259 19.094 140.506 19.0837Z" fill="#333131"/>
<path d="M111.513 11.0901C111.303 11.0888 111.133 11.2565 111.132 11.4666L111.06 23.779C111.058 24.0209 111.195 24.1585 111.446 24.16L113.123 24.1699C113.356 24.1713 113.493 24.0352 113.494 23.7933L113.517 19.9746L117.285 19.9967C119.08 20.0073 119.192 17.7707 119.192 17.7707L113.53 17.7374L113.555 13.4094L118.151 13.4364C119.424 13.4439 120.465 12.4189 120.472 11.1428L111.516 11.0901L111.513 11.0901Z" fill="#333131"/>
<path d="M161.547 21.951L154.518 21.9097L154.534 19.2842L158.224 19.3059C159.456 19.3131 160.458 18.3229 160.465 17.0914L154.547 17.0565L154.568 13.4509L159.637 13.4808C160.91 13.4882 161.947 12.4632 161.954 11.1871L152.535 11.1317C152.286 11.1302 152.146 11.2599 152.145 11.5176L152.072 23.8206C152.071 24.0624 152.206 24.2001 152.458 24.2016L161.665 24.2558C161.907 24.2572 162.06 24.1117 162.061 23.8794L162.07 22.4347C162.071 22.1418 161.866 21.9529 161.547 21.951Z" fill="#333131"/>
<path d="M9.1922 24.3382C11.0934 26.2684 14.2122 26.2868 16.1392 24.3791C18.0824 22.4556 17.9928 19.2822 16.0725 17.3359L15.4809 16.7373L11.9853 20.1919C12.7541 20.9699 14.0079 20.9772 14.7858 20.2084L15.3396 19.6612C15.8424 20.7494 15.6436 22.0848 14.7409 22.9737C13.502 24.198 11.4404 24.0872 10.351 22.6583C9.44773 21.4755 9.64226 19.7867 10.7018 18.7396L21.0989 8.46417C21.8768 7.69541 21.8842 6.44156 21.1154 5.6637L9.34185 17.2963C7.39879 19.2167 7.2719 22.392 9.1922 24.3382Z" fill="#EAB651"/>
<path d="M6.30647 26.9883C9.75096 30.5921 15.5078 30.626 18.9945 27.063C22.3852 23.5982 22.2272 17.9961 18.82 14.5453L18.2663 13.9852L16.8578 15.3772L17.4273 15.9534C20.0468 18.6038 20.1702 23.0632 17.5449 25.7083C14.8493 28.4262 10.4354 28.4002 7.77192 25.6508C5.17805 22.9749 5.35387 18.5173 8.00436 15.8979L18.3471 5.67942C19.1249 4.91066 19.1323 3.65682 18.3636 2.87896L6.62839 14.4735C3.18082 17.8808 2.9569 23.4806 6.30647 26.9883Z" fill="#C4652D"/>
<path d="M21.5664 11.7513L21.0539 11.2327L19.6454 12.6247L20.1863 13.1721C24.3244 17.3592 24.5167 24.1453 20.4215 28.3729C16.1597 32.7747 9.0758 32.733 4.86934 28.2814C0.82733 24.0058 1.09958 17.2224 5.28342 13.0843L15.5973 2.89123C16.3752 2.12247 16.3826 0.868618 15.6138 0.090754L3.92024 11.6474C-0.94541 16.4561 -1.28001 24.6394 3.40708 29.619C8.39463 34.9185 16.8183 34.9681 21.8679 29.7276C26.6133 24.8036 26.3751 16.6138 21.5664 11.7513Z" fill="#B22935"/>
<path d="M11.4 1.46622L10.008 0.0577509C9.23018 0.826509 9.2228 2.08036 9.99156 2.85822L11.4 1.46622Z" fill="#B22935"/>
<path d="M8.58282 4.24998L7.19083 2.8415C6.41296 3.61026 6.40558 4.86411 7.17434 5.64197L8.58282 4.24998Z" fill="#C4652D"/>
<path d="M5.84845 6.95877L4.45645 5.55029C3.67858 6.31905 3.6712 7.5729 4.43996 8.35076L5.84845 6.95877Z" fill="#EAB651"/>
</g>
</svg></a>
				</div>
			</div>
		</footer>
		<script>
			if (location.pathname.indexOf('/cs221m-course/') === 0)
				document.querySelectorAll('a.home').forEach(function (a) {
					a.href = '/cs221m-course/';
				});
			if ('`+e+`' === '404') {
				document.title = 'Page not found | CS 221M';
				document.getElementById('title').textContent = 'Page not found';
				document.getElementById('line').textContent = "This page doesn't exist, or it has moved.";
			}
		<\/script>
	</body>
</html>
`;export{e as default};