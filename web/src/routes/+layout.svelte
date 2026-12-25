<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const links = [
		{ href: '/', label: 'ビジュアライザ' },
		{ href: '/learn', label: '勾配降下法とは' },
		{ href: '/cli', label: 'CLI' }
	];
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<header>
	<a class="brand" href="/">gd-viz</a>
	<nav>
		{#each links as link (link.href)}
			<a href={link.href} aria-current={page.url.pathname === link.href ? 'page' : undefined}>
				{link.label}
			</a>
		{/each}
	</nav>
	<a
		class="github"
		href="https://github.com/tkisaku/gd-viz"
		target="_blank"
		rel="noopener noreferrer"
		aria-label="GitHub リポジトリ"
		title="GitHub"
	>
		<svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true" fill="currentColor">
			<path
				d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
			/>
		</svg>
	</a>
</header>

<main>
	{@render children()}
</main>

<style>
	:global(:root) {
		--header-h: 52px;
		--bg: #0c0f14;
		--panel: #141921;
		--line: #232a35;
		--grid: #222a35;
		--text: #e6ebf2;
		--muted: #8592a3;
		--accent: #ffd166;
		--data: #7cc4ff;
		--warn: #ff8fa3;
		color-scheme: dark;
	}
	:global(body) {
		margin: 0;
		background: var(--bg);
		color: var(--text);
		font-family: 'Inter', 'Hiragino Sans', 'Noto Sans JP', system-ui, sans-serif;
		font-size: 14px;
	}

	header {
		position: sticky;
		top: 0;
		z-index: 10;
		display: flex;
		align-items: center;
		gap: 28px;
		height: var(--header-h);
		box-sizing: border-box;
		padding: 0 24px;
		background: var(--panel);
		border-bottom: 1px solid var(--line);
	}
	.brand {
		color: var(--text);
		font-weight: 700;
		font-size: 15px;
		letter-spacing: 0.02em;
		text-decoration: none;
	}
	nav {
		display: flex;
		gap: 4px;
		height: 100%;
	}
	nav a {
		display: flex;
		align-items: center;
		padding: 0 12px;
		color: var(--muted);
		text-decoration: none;
		border-bottom: 2px solid transparent;
	}
	nav a:hover {
		color: var(--text);
	}
	nav a[aria-current='page'] {
		color: var(--text);
		border-bottom-color: var(--accent);
	}
	.github {
		display: flex;
		margin-left: auto;
		color: var(--muted);
	}
	.github:hover {
		color: var(--text);
	}

	@media (max-width: 800px) {
		header {
			gap: 12px;
			padding: 0 16px;
		}
		nav a {
			padding: 0 8px;
		}
	}
</style>
