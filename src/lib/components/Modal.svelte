<script lang="ts">
	import type { Snippet } from 'svelte';

	// Native <dialog>: focus trapping, Esc to close and top-layer stacking come for free.
	let {
		onclose,
		label,
		wide = false,
		children
	}: { onclose: () => void; label: string; wide?: boolean; children: Snippet } = $props();
	let dialog: HTMLDialogElement;

	$effect(() => {
		const element = dialog;
		const opener = document.activeElement;
		element.showModal();
		return () => {
			element.close();
			// The browser only does this itself if the dialog is still in the page.
			if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
		};
	});
</script>

<dialog
	bind:this={dialog}
	class:wide
	aria-label={label}
	oncancel={(e) => {
		e.preventDefault();
		onclose();
	}}
	onclick={(e) => {
		if (e.target === dialog) onclose();
	}}
>
	{@render children()}
</dialog>

<style>
	dialog {
		border: 1px solid var(--line);
		padding: 0;
		background: var(--surface);
		color: var(--text);
		border-radius: 12px;
		max-width: min(960px, 96vw);
		max-height: 92dvh;
		box-shadow: var(--shadow);
	}
	dialog[open] {
		animation: rise 0.18s ease-out;
	}
	dialog.wide {
		width: min(1280px, 96vw);
		max-width: none;
		height: 92dvh;
	}
	dialog::backdrop {
		background: rgb(8 9 11 / 0.78);
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}
	@media (max-width: 720px) {
		/* A sheet that fills the screen when it holds a list, or hugs the bottom edge. */
		dialog,
		dialog.wide {
			width: 100vw;
			max-width: 100vw;
			max-height: 94dvh;
			margin: auto 0 0;
			border-width: 1px 0 0;
			border-radius: 14px 14px 0 0;
		}
		dialog.wide {
			height: 94dvh;
		}
	}
</style>
