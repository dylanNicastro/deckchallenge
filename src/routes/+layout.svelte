<script lang="ts">
	let { children } = $props();
</script>

{@render children()}

<style>
	@font-face {
		font-family: 'Barlow';
		font-weight: 400;
		font-display: swap;
		src: url('$lib/assets/fonts/barlow-latin-400-normal.woff2') format('woff2');
	}
	@font-face {
		font-family: 'Barlow';
		font-weight: 600;
		font-display: swap;
		src: url('$lib/assets/fonts/barlow-latin-600-normal.woff2') format('woff2');
	}
	@font-face {
		font-family: 'Barlow Condensed';
		font-weight: 600;
		font-display: swap;
		src: url('$lib/assets/fonts/barlow-condensed-latin-600-normal.woff2') format('woff2');
	}
	@font-face {
		font-family: 'Barlow Condensed';
		font-weight: 700;
		font-display: swap;
		src: url('$lib/assets/fonts/barlow-condensed-latin-700-normal.woff2') format('woff2');
	}
	:global {
		:root {
			--font: 'Barlow', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
			--display: 'Barlow Condensed', 'Barlow', 'Arial Narrow', sans-serif;
			--bg: #131417;
			--surface: #1b1d21;
			--raised: #26292f;
			--line: #363a42;
			--text: #f2f0ea;
			--muted: #a6a8b0;
			--accent: #f0c14b;
			--accent-ink: #1a1508;
			--danger: #ff9d8c;
			--radius: 8px;
			--card-radius: 4.5% / 3.2%;
			--shadow: 0 18px 50px rgb(0 0 0 / 0.55);
			color-scheme: dark;
		}
		* {
			box-sizing: border-box;
		}
		html {
			background: var(--bg);
			scrollbar-gutter: stable;
		}
		html:has(dialog[open]) {
			overflow: hidden;
		}
		body {
			margin: 0;
			font-family: var(--font);
			line-height: 1.45;
			color: var(--text);
		}
		h1,
		h2,
		h3 {
			font-family: var(--display);
			font-weight: 700;
			line-height: 1.1;
			margin: 0;
		}
		a {
			color: var(--accent);
		}
		.btn,
		input,
		select {
			font: inherit;
			color: var(--text);
			background: var(--raised);
			border: 1px solid var(--line);
			border-radius: var(--radius);
			min-height: 40px;
			padding: 0.4rem 0.9rem;
		}
		input::placeholder {
			color: var(--muted);
			opacity: 1;
		}
		.btn {
			cursor: pointer;
			font-weight: 600;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			gap: 0.45rem;
			white-space: nowrap;
			transition:
				background-color 0.15s,
				border-color 0.15s;
		}
		.btn:hover:not(:disabled) {
			border-color: var(--muted);
		}
		.btn:disabled {
			opacity: 0.55;
			cursor: not-allowed;
		}
		.btn.primary {
			background: var(--accent);
			border-color: var(--accent);
			color: var(--accent-ink);
		}
		.btn.primary:hover:not(:disabled) {
			background: #f8d06a;
			border-color: #f8d06a;
		}
		.btn.quiet {
			background: none;
			border-color: transparent;
		}
		.btn.quiet:hover {
			background: var(--raised);
		}
		.btn.icon {
			width: 40px;
			padding: 0;
			flex: none;
		}
		:focus-visible {
			outline: 2px solid var(--accent);
			outline-offset: 2px;
		}
		@media (pointer: coarse) {
			.btn,
			input,
			select {
				min-height: 44px;
			}
			.btn.icon {
				width: 44px;
			}
			/* Smaller text makes iOS zoom in on focus. */
			input,
			select {
				font-size: 16px;
			}
		}
		@media (prefers-reduced-motion: reduce) {
			*,
			::before,
			::after {
				animation-duration: 0.01ms !important;
				animation-iteration-count: 1 !important;
				transition-duration: 0.01ms !important;
			}
		}
	}
</style>
