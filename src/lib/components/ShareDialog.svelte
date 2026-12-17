<script lang="ts">
	import type { Card, GameConfig, Slot } from '$lib/core/types';
	import { domToBlob } from 'modern-screenshot';
	import { tick } from 'svelte';
	import Icon from './Icon.svelte';
	import Modal from './Modal.svelte';
	import SharePoster from './SharePoster.svelte';

	let {
		game,
		slots,
		picked,
		link,
		onclose
	}: {
		game: GameConfig;
		slots: Slot[];
		/** Slot key -> picked card. */
		picked: Map<string, Card>;
		link: string;
		onclose: () => void;
	} = $props();

	let poster: HTMLElement | undefined = $state();
	let blob = $state<Blob | null>(null);
	let previewUrl = $state('');
	let error = $state('');
	let status = $state('');

	const fileName = $derived(`${game.id}-${game.leaderLabel.toLowerCase()}s.png`);
	const canShareFiles = $derived(
		blob !== null &&
			typeof navigator !== 'undefined' &&
			!!navigator.canShare?.({ files: [new File([blob], fileName, { type: 'image/png' })] })
	);

	$effect(() => {
		render();
		return () => previewUrl && URL.revokeObjectURL(previewUrl);
	});

	async function render() {
		try {
			await tick();
			await document.fonts.ready;
			if (!poster) return;
			await Promise.all([...poster.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));
			blob = await domToBlob(poster, { scale: 2, type: 'image/png' });
			previewUrl = URL.createObjectURL(blob);
		} catch (e) {
			error = `Could not create the image: ${(e as Error).message}`;
		}
	}

	function download() {
		if (!previewUrl) return;
		const a = document.createElement('a');
		a.href = previewUrl;
		a.download = fileName;
		a.click();
	}

	async function share() {
		if (!blob) return;
		try {
			await navigator.share({
				files: [new File([blob], fileName, { type: 'image/png' })],
				title: `My ${game.shortName} ${game.leaderLabel}s`
			});
		} catch (e) {
			if ((e as Error).name !== 'AbortError') status = 'Sharing failed. Try downloading instead.';
		}
	}

	async function copyImage() {
		if (!blob) return;
		try {
			await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
			status = 'Image copied to clipboard.';
		} catch {
			status = 'Your browser blocked copying the image. Try downloading instead.';
		}
	}

	async function copyLink() {
		try {
			await navigator.clipboard.writeText(link);
			status = 'Link copied. Anyone with it sees your picks.';
		} catch {
			status = link;
		}
	}
</script>

<Modal {onclose} label="Share your lineup">
	<div class="share">
		<header>
			<h2>Share your lineup</h2>
			<button class="btn quiet icon" onclick={onclose} aria-label="Close"><Icon name="close" /></button>
		</header>
		<div class="preview">
			{#if error}
				<p class="error">{error}</p>
			{:else if previewUrl}
				<img src={previewUrl} alt="Preview of your lineup" />
			{:else}
				<p class="muted">Creating image…</p>
			{/if}
		</div>
		<div class="actions">
			{#if canShareFiles}<button class="btn primary" onclick={share}>Share…</button>{/if}
			<button class="btn" class:primary={!canShareFiles} onclick={download} disabled={!blob}>Download PNG</button>
			<button class="btn" onclick={copyImage} disabled={!blob}>Copy image</button>
			<button class="btn" onclick={copyLink}>Copy link</button>
		</div>
		<p class="status" aria-live="polite">{status}</p>
	</div>
</Modal>

<!-- Rendered off-screen so the capture is the same size on every device. -->
<div class="offscreen" aria-hidden="true">
	<SharePoster {game} {slots} {picked} bind:element={poster} footer={link.replace(/^https?:\/\//, '').split('?')[0]} />
</div>

<style>
	.share {
		padding: 1rem 1.25rem 0.75rem;
		width: min(920px, 92vw);
	}
	header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 0.75rem;
	}
	h2 {
		font-size: 1.7rem;
	}
	.preview {
		background: var(--bg);
		border-radius: var(--radius);
		min-height: 200px;
		display: grid;
		place-items: center;
		overflow: hidden;
	}
	.preview img {
		max-width: 100%;
		max-height: 62dvh;
		display: block;
	}
	.actions {
		display: flex;
		gap: 0.6rem;
		flex-wrap: wrap;
		margin-top: 1rem;
	}
	.status {
		min-height: 1.45em;
		margin: 0.6rem 0 0;
		color: var(--muted);
		word-break: break-all;
	}
	.error {
		color: var(--danger);
		padding: 1rem;
	}
	.muted {
		color: var(--muted);
	}
	.offscreen {
		position: fixed;
		left: -100000px;
		top: 0;
		pointer-events: none;
	}
	@media (max-width: 720px) {
		.share {
			width: 100%;
			padding-inline: 1rem;
		}
		.actions .btn {
			flex: 1 1 40%;
		}
	}
</style>
