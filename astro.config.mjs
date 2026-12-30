// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
	output: 'static',
	// The policy in default.conf allows only files, no styles or scripts in the page.
	build: { inlineStylesheets: 'never' },
	vite: { build: { assetsInlineLimit: 0 } },
});
