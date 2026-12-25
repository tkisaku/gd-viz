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
