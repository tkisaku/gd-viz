import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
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
