<script lang="ts" module>
	export type LineupView = 'wheel' | 'grid';
</script>

<script lang="ts">
	import type { Card, GameConfig, Slot } from '$lib/core/types';
	import { cardsForSlot, groupSlots, imageUrl, slotLabel } from '$lib/core/slots';
	import { base } from '$app/paths';
	import SlotGrid from './SlotGrid.svelte';
	import SlotTile from './SlotTile.svelte';
	import SlotWheel from './SlotWheel.svelte';

	// The user's lineup, as a wheel or a grid of the same tiles.
	let {
		game,
		slots,
		cards,
		picked,
		view,
		highlight,
		onopen
	}: {
		game: GameConfig;
		slots: Slot[];
		cards: Card[];
		/** Slot key -> picked card. */
		picked: Map<string, Card>;
		view: LineupView;
		/** Key of a slot that just changed. */
		highlight: string | null;
		onopen: (slot: Slot) => void;
	} = $props();

	const groups = $derived(groupSlots(slots));
	const available = $derived(new Map(slots.map((s) => [s.key, cardsForSlot(game, s, cards).length])));

	const PREVIEW_WIDTH = 300; // px
	const PREVIEW_DELAY = 350; // ms
	let preview = $state<{ card: Card; left: number; top: number } | null>(null);
	let timer: ReturnType<typeof setTimeout> | undefined;

	function hidePreview() {
		clearTimeout(timer);
		preview = null;
	}

	function showPreview(card: Card | undefined, anchor: HTMLElement | null) {
		hidePreview();
		if (!card || !anchor) return;
		timer = setTimeout(() => {
			const box = anchor.getBoundingClientRect();
			const height = PREVIEW_WIDTH / game.cardAspect;
			const gap = 20;
			const right = box.right + gap;
			const fitsRight = right + PREVIEW_WIDTH <= document.documentElement.clientWidth - 8;
			const left = fitsRight ? right : box.left - gap - PREVIEW_WIDTH;
			if (left < 8) return; // no room next to the tile
			const top = box.top + box.height / 2 - height / 2;
			preview = { card, left, top: Math.max(8, Math.min(top, innerHeight - height - 8)) };
		}, PREVIEW_DELAY);
	}

	$effect(() => hidePreview);
</script>

<svelte:window onscroll={hidePreview} />

{#snippet tile(slot: Slot)}
	<SlotTile
		{game}
		combo={slot}
		card={picked.get(slot.key)}
		available={available.get(slot.key) ?? 0}
		highlighted={highlight === slot.key}
		caption={view === 'grid'}
		onclick={() => {
			hidePreview();
			onopen(slot);
		}}
		onpreview={(anchor) => showPreview(picked.get(slot.key), anchor)}
	/>
{/snippet}

{#snippet hub(active: Slot | null)}
	{#if active}
		<strong class="combo">{slotLabel(game, active)}</strong>
		<span class="note">{picked.get(active.key)?.name ?? `${available.get(active.key)} to choose from`}</span>
	{:else}
		<strong class="count">{picked.size}</strong>
		<span class="note">of {slots.length}</span>
	{/if}
{/snippet}

<div class="lineup {view}">
	{#if view === 'grid'}
		<SlotGrid {groups} {tile} />
	{:else}
		<SlotWheel {groups} cardAspect={game.cardAspect} label="{game.leaderLabel} wheel" {tile} {hub} />
	{/if}
</div>

{#if preview}
	<img
		class="preview"
		src={imageUrl(base, game, preview.card.image)}
		alt=""
		width={PREVIEW_WIDTH}
		style:left="{preview.left}px"
		style:top="{preview.top}px"
		style:aspect-ratio={game.cardAspect}
	/>
{/if}

<style>
	.lineup {
		position: relative;
		flex: 1;
		min-width: 0;
	}
	/* The wheel fills whatever the page leaves over. */
	.wheel {
		min-height: 520px;
	}
	.combo {
		font-family: var(--display);
		font-size: 1.05rem;
	}
	.count {
		font-family: var(--display);
		font-size: 2.6rem;
		line-height: 0.95;
	}
	.note {
		color: var(--muted);
		font-size: 0.8rem;
	}
	.preview {
		position: fixed;
		z-index: 30;
		border-radius: var(--card-radius);
		box-shadow: var(--shadow);
		pointer-events: none;
		animation: appear 0.14s ease-out;
	}
	@keyframes appear {
		from {
			opacity: 0;
			transform: scale(0.97);
		}
	}
	@media (max-width: 720px) {
		.wheel {
			min-height: 560px;
			/* Run to the screen edges, past the page padding. */
			margin-inline: calc(-1 * var(--page));
		}
	}
</style>
