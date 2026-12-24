<script lang="ts">
	import { href } from '../paths';
</script>

<div class="logistics">
	<ul class="facts">
		<li><b>Time:</b> Monday, Wednesday 2:30pm-3:50pm</li>
		<li><b>Location:</b> McMurtry Art Building, Oshman</li>
		<li id="logistics-office-hours"><b>Office hours:</b> By appointment.</li>
	</ul>

	<h3 id="logistics-coursework">Coursework</h3>
	<p>
		The course will have five weeks of notebook-guided lectures, four weeks of guest lectures, and one week of final presentations.
		Students will be graded for participation in lectures and for their final project.
	</p>
	<ul>
		<li><b>Participation:</b> Students are expected to attend all lectures and engage with the course materials; please notify staff if you are unable to attend lectures in advance.</li>
		<li><b>Final project:</b> Students will implement and present the key results from a recent paper in mechanistic interpretability.</li>
	</ul>

	<h3 id="logistics-syllabus">Syllabus</h3>
	<p>Please download the syllabus <a href={href('/materials/syllabus.pdf')} target="_blank" rel="noopener">here</a>.</p>
</div>

<style>
	.logistics {
		font-size: var(--prose-size);
		line-height: var(--prose-leading);
	}

	/* Subsections use the same rhythm as the homepage sections around them. */
	h3 {
		margin: var(--section-gap) 0 1.25rem;
		/* Same size as the section heading ("Logistics") above it. */
		font-size: var(--section-heading);
	}

	ul {
		padding-left: 1.25rem;
	}

	/* A jump lands each part's first line 1rem from the top, like the section headings: less the room its line
	   height leaves above the capitals (half the leading, plus Geologica's 0.28em between ascent and capitals:
	   ascent 0.98em, descent 0.27em, capitals 0.70em, so (line height - 0.69em) / 2 in all). */
	[id] {
		scroll-margin-top: calc(1rem - (var(--prose-leading) - 0.69) * 0.5em);
	}

	/* Headings are in the title font, which keeps some room above its capitals (--title-cap-room, app.css). */
	h3[id] {
		scroll-margin-top: calc(1rem - var(--title-cap-room) * 1em);
	}

	.facts {
		margin: 0;
	}

	p,
	ul {
		margin: 0 0 1rem;
	}

	p:last-child,
	ul:last-child {
		margin-bottom: 0;
	}

	/* The site's link style (app.css); long addresses may break. */
	a {
		overflow-wrap: anywhere;
	}
</style>
