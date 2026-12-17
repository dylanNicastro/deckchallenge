<script lang="ts">
	import type { Card, GameConfig, Slot } from '$lib/core/types';
	import { SORTS, searchCards, type CardSort } from '$lib/core/search';
	import { cardsForSlot, slotLabel } from '$lib/core/slots';
	import CardResult from './CardResult.svelte';
	import ColorBadges from './ColorBadges.svelte';
	import Icon from './Icon.svelte';

	// The contents of a slot's dialog: every card for the slot, with the current pick marked.
	let {
		game,
		combo: slot,
		cards,
		current,
		onselect,
		onremove,
		onincludeall,
		onclose
	}: {
		game: GameConfig;
		combo: Slot;
		cards: Card[];
		/** The slot's current pick. */
		current?: Card;
		onselect: (card: Card) => void;
		onremove: () => void;
		/** Set while rotated-out and banned cards are hidden. */
		onincludeall?: () => void;
		onclose: () => void;
	} = $props();

	let query = $state('');
	let sort = $state<CardSort>('set');

	const leader = $derived(game.leaderLabel.toLowerCase());
	const candidates = $derived(cardsForSlot(game, slot, cards));
	const results = $derived(searchCards(candidates, { query, sort }));
	// Focusing the search right away would cover half a phone screen with the keyboard.
	const canHover = matchMedia('(hover: hover)').matches;
</script>

<div class="picker">
	<header>
		<div class="title">
			<h2><ColorBadges {game} colors={slot.colors} size="lg" /></h2>
			<span class="count" aria-live="polite">
				{query ? `${results.length} of ${candidates.length}` : candidates.length}
				{leader}s
			</span>
		</div>
		<button class="btn quiet icon" onclick={onclose} aria-label="Close"><Icon name="close" /></button>
		<div class="controls">
			<!-- svelte-ignore a11y_autofocus -->
			<input
				type="search"
				placeholder="Search name, ID, effect, type or set"
				aria-label="Search {slotLabel(game, slot)} {leader}s"
				bind:value={query}
				autofocus={canHover}
			/>
			{#if current}<button class="btn remove" onclick={onremove}>Remove {leader}</button>{/if}
			<select bind:value={sort} aria-label="Sort">
				{#each SORTS as option (option.id)}<option value={option.id}>{option.label}</option>{/each}
			</select>
		</div>
	</header>
	<div class="scroll">
		{#if results.length}
			<ul>
				{#each results as result (result.id)}
					<li>
						<CardResult
							{game}
							card={result}
							{current}
							layout="tile"
							onselect={() => onselect(result)}
						/>
					</li>
				{/each}
			</ul>
		{:else}
			<div class="none">
				<p>No {slotLabel(game, slot)} {leader}s match “{query}”.{onincludeall ? ` Rotated-out and banned ${leader}s are hidden.` : ''}</p>
				<button class="btn" onclick={() => (query = '')}>Clear search</button>
				{#if onincludeall}<button class="btn" onclick={onincludeall}>Include them</button>{/if}
			</div>
		{/if}
	</div>
</div>

<style>
	.picker {
		display: flex;
		flex-direction: column;
		height: 100%;
	}
	header {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		gap: 0.75rem 1.5rem;
		align-items: center;
		padding: 0.9rem 1rem 0.9rem 1.5rem;
		border-bottom: 1px solid var(--line);
	}
	.title {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.9rem;
	}
	.count {
		color: var(--muted);
	}
	.controls {
		grid-column: 2;
		grid-row: 1;
		display: flex;
		gap: 0.5rem;
		justify-content: flex-end;
	}
	.controls input {
		flex: 1;
		min-width: 0;
		max-width: 420px;
	}
	.remove {
		color: var(--danger);
	}
	.scroll {
		flex: 1;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 1.5rem;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
		gap: 1.75rem 1.25rem;
	}
	.none {
		padding: 3rem 1.5rem;
		text-align: center;
		color: var(--muted);
	}
	@media (max-width: 720px) {
		header {
			grid-template-columns: minmax(0, 1fr) auto;
			padding: 0.75rem 1rem;
		}
		.controls {
			flex-wrap: wrap;
			grid-column: 1 / -1;
			grid-row: 2;
		}
		.controls input {
			flex-basis: 100%;
			max-width: none;
		}
		.controls select {
			flex: 1;
		}
		ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 1.25rem 0.9rem;
			padding: 1rem;
		}
	}
</style>
