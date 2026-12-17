<script lang="ts">
	import type { Card, GameConfig } from '$lib/core/types';
	import { imageUrl } from '$lib/core/slots';
	import { base } from '$app/paths';
	import ColorBadges from './ColorBadges.svelte';
	import Icon from './Icon.svelte';

	// One card in a list of search results; clicking it selects the card.
	// Compact rows for the global search, tiles for a slot's list.
	let {
		game,
		card,
		current,
		layout,
		tabindex,
		onselect
	}: {
		game: GameConfig;
		card: Card;
		/** The card already picked for this card's slot, if any. */
		current?: Card;
		layout: 'row' | 'tile';
		tabindex?: number;
		onselect: () => void;
	} = $props();

	const selected = $derived(current?.id === card.id);
	const notLegal = $derived(game.notLegal?.(card));
	const action = $derived(selected ? 'Selected:' : current ? `Replace ${current.name} with` : 'Select');
</script>

<button class="result {layout}" class:selected {tabindex} onclick={onselect} aria-label="{action} {card.name}, {card.id}">
	<img src={imageUrl(base, game, card.image)} alt="" loading="lazy" style:aspect-ratio={game.cardAspect} />
	<span class="text">
		<span class="name">{card.name}</span>
		<span class="sub">{card.id}{card.setName && card.setName !== card.set ? ` · ${card.setName}` : ''}</span>
		{#if layout === 'tile' && notLegal}<span class="not-legal">{notLegal}</span>{/if}
		{#if layout === 'row'}
			<span class="slot">
				<ColorBadges {game} colors={card.colors} size="sm" />
				{#if notLegal}<span class="not-legal">{notLegal}</span>{/if}
				{#if current && !selected}<span class="replaces">Replaces {current.name}</span>{/if}
			</span>
		{/if}
	</span>
	{#if selected}
		<span class="status"><Icon name="check" size={16} /> Selected</span>
	{:else if layout === 'row'}
		<span class="action" class:primary={!current}>{current ? 'Replace' : 'Select'}</span>
	{/if}
</button>

<style>
	.result {
		all: unset;
		box-sizing: border-box;
		cursor: pointer;
		width: 100%;
		-webkit-tap-highlight-color: transparent;
	}
	.result:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 4px;
		border-radius: 6px;
	}
	img {
		display: block;
		border-radius: var(--card-radius);
		background: var(--raised);
	}
	.text,
	.name,
	.sub {
		display: block;
		min-width: 0;
	}
	.name,
	.sub {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.name {
		font-weight: 600;
	}
	.sub {
		color: var(--muted);
		font-size: 0.82rem;
	}
	.status {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		color: var(--accent);
		font-weight: 600;
		white-space: nowrap;
	}

	.row {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		padding: 0.5rem 0.75rem;
	}
	.row img {
		width: 62px;
		flex: none;
	}
	.row .text {
		flex: 1;
	}
	.slot {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.75rem;
		margin-top: 0.2rem;
		font-size: 0.82rem;
	}
	.not-legal {
		font-size: 0.82rem;
	}
	.not-legal,
	.replaces {
		color: var(--muted);
	}
	.row .status,
	.action {
		flex: none;
		justify-content: center;
		width: 88px;
	}
	.action {
		padding: 0.5rem 0;
		text-align: center;
		font-weight: 600;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--raised);
	}
	.action.primary {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-ink);
	}

	.tile {
		display: block;
	}
	.tile img {
		width: 100%;
		margin-bottom: 0.5rem;
		transition: transform 0.15s ease-out;
	}
	.tile:hover img {
		transform: scale(1.03);
	}
	.tile:active img {
		transform: scale(0.98);
	}
	.tile.selected img {
		outline: 3px solid var(--accent);
		outline-offset: 2px;
	}
</style>
