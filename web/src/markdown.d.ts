/// <reference types="mdsvex/globals" />

// mdsvex compiles .md files into Svelte components (see vite.config.ts)
declare module '*.md' {
	import type { Component } from 'svelte';
	const component: Component;
	export default component;
	/** what the toc plugin collected, undefined for a document with no ## or ### headings */
	export const plugin_data: { toc?: { headings: { depth: number; text: string; id: string }[] } } | undefined;
}
