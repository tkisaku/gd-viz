import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { mdsvex, type ParsePlugin } from 'mdsvex';
import { defineConfig } from 'vite';

// The id is made when the heading closes, so it is read in the close callback
const toc: ParsePlugin = {
	name: 'toc',
	heading: {
		parse: (node, ctx) => () => {
			if (node.depth === 2 || node.depth === 3) {
				ctx.add('headings', { depth: node.depth, text: ctx.text(node), id: node.attrs.id });
			}
		}
	}
};

export default defineConfig({
	plugins: [
		// Markdown documents (src/lib/content/*.md) become Svelte components; ```math fences and
		// inline $`...`$ render with KaTeX at build time. Headings get ids, and the toc plugin
		// collects ## and ### headings into the `plugin_data` export for a table of contents
		mdsvex({
			extensions: ['.md'],
			math: { renderer: 'katex' },
			heading_ids: true,
			parse_plugins: [toc]
		}),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// Everything runs in the browser, so the site is prerendered to plain static files.
			// Vercel picks up adapter-static output with zero config.
			adapter: adapter()
		})
	],
	server: {
		fs: {
			// ../core and ../data live outside this package
			allow: ['..']
		}
	}
});
