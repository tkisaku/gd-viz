<script lang="ts">
	import 'katex/dist/katex.min.css';
	import * as learn from '#lib/content/learn.md';

	const Learn = learn.default;
	// A namespace import, since a document without headings has no plugin_data export
	const headings = learn.plugin_data?.toc?.headings ?? [];
</script>

<svelte:head>
	<title>勾配降下法とは | gd-viz</title>
	<meta name="description" content="線形回帰を例に、コスト関数・勾配・学習率・正規化を順に説明する" />
</svelte:head>

<div class={['page', { 'has-toc': headings.length > 0 }]}>
	{#if headings.length > 0}
		<nav class="toc" aria-label="目次">
			<p class="toc-title">目次</p>
			<ol>
				{#each headings as heading (heading.id)}
					<li class={{ sub: heading.depth === 3 }}>
						<a href="#{heading.id}">{heading.text}</a>
					</li>
				{/each}
			</ol>
		</nav>
	{/if}

	<article>
		<Learn />
	</article>
</div>

<style>
	.page {
		max-width: 720px;
		margin: 0 auto;
		padding: 40px 24px 96px;
	}
	/* Wide screens put the toc in a sticky column right of the article */
	@media (min-width: 1100px) {
		.page.has-toc {
			display: grid;
			grid-template-columns: minmax(0, 720px) 220px;
			gap: 48px;
			max-width: calc(720px + 48px + 220px);
		}
		.toc {
			grid-column: 2;
			grid-row: 1;
			position: sticky;
			top: calc(var(--header-h) + 40px);
			align-self: start;
			max-height: calc(100vh - var(--header-h) - 80px);
			overflow-y: auto;
		}
	}

	.toc {
		margin-bottom: 32px;
		font-size: 13px;
		line-height: 1.6;
	}
	.toc-title {
		margin: 0 0 8px;
		color: var(--muted);
		font-weight: 600;
	}
	.toc ol {
		margin: 0;
		padding: 0 0 0 12px;
		list-style: none;
		border-left: 1px solid var(--line);
	}
	.toc li {
		margin: 6px 0;
	}
	.toc li.sub {
		padding-left: 12px;
	}
	.toc a {
		color: var(--muted);
		text-decoration: none;
	}
	.toc a:hover {
		color: var(--text);
	}

	article {
		font-size: 16px;
		line-height: 1.85;
	}

	/* The markdown is rendered by another component, so its elements need :global */
	/* Keeps a heading jumped to from the toc clear of the sticky header */
	article :global(:is(h2, h3)) {
		scroll-margin-top: calc(var(--header-h) + 16px);
	}
	article :global(h1) {
		margin: 0 0 16px;
		font-size: 30px;
		line-height: 1.4;
	}
	article :global(h2) {
		margin: 56px 0 12px;
		padding-bottom: 8px;
		font-size: 21px;
		line-height: 1.4;
		border-bottom: 1px solid var(--line);
	}
	article :global(p),
	article :global(ul) {
		margin: 12px 0;
	}
	article :global(li) {
		margin: 4px 0;
	}
	article :global(strong) {
		color: var(--accent);
		font-weight: 600;
	}
	article :global(a) {
		color: var(--data);
		text-underline-offset: 3px;
	}
	article :global(.math-display) {
		margin: 20px 0;
		padding: 16px 12px;
		overflow-x: auto;
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: 8px;
		font-size: 18px;
	}
	article :global(.math-inline) {
		font-size: 1.05em;
	}
	article :global(table) {
		width: 100%;
		margin: 20px 0;
		border-collapse: collapse;
		font-size: 15px;
	}
	article :global(th),
	article :global(td) {
		padding: 8px 12px;
		text-align: left;
		border-bottom: 1px solid var(--line);
	}
	article :global(th) {
		color: var(--muted);
		font-weight: 600;
	}

	@media (max-width: 800px) {
		.page {
			padding: 28px 16px 64px;
		}
		article {
			font-size: 15px;
		}
		article :global(h1) {
			font-size: 25px;
		}
	}
</style>
