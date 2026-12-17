import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
export default {
	preprocess: vitePreprocess(),
	compilerOptions: { runes: true },
	kit: {
		adapter: adapter({ fallback: '404.html' }),
		// Set BASE_PATH (e.g. "/deckchallenge") when hosting under a sub-path such as GitHub Pages.
		paths: { base: process.env.BASE_PATH ?? '' }
	}
};
