import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const dev = process.argv.includes('dev');

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter({
			pages: 'build',
			assets: 'build',
			fallback: undefined,
			precompress: false,
			strict: true
		}),
		// Set the base path to the repo name when deploying to GitHub Pages.
		// e.g. https://<user>.github.io/static-svelte
		paths: {
			base: dev ? '' : '/static-svelte'
		}
	}
};

export default config;
