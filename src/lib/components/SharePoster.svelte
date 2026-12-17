<script lang="ts">
	import type { Card, GameConfig, Slot } from '$lib/core/types';
	import { groupLabel, groupSlots, imageUrl } from '$lib/core/slots';
	import { base } from '$app/paths';
	import ColorBadges from './ColorBadges.svelte';

	// A fixed-size layout used only for the exported image, so it looks the same on every device.
	let {
		game,
		slots,
		picked,
		element = $bindable(),
		footer
	}: {
		game: GameConfig;
		slots: Slot[];
		/** Slot key -> picked card. */
		picked: Map<string, Card>;
		element?: HTMLElement;
		footer: string;
	} = $props();

	const groups = $derived(groupSlots(slots));
	// Groups sit side by side, each in this many rows.
	const ROWS = 3;
</script>

<div class="poster" bind:this={element}>
	<div class="head">
		<h1>My {game.leaderLabel.toLowerCase()} lineup</h1>
		<p>{game.name}</p>
	</div>
	<div class="groups">
		{#each groups as group (group.size)}
			<div>
				{#if groups.length > 1}<h2>{groupLabel(group.size)}</h2>{/if}
				<div class="cards" style:grid-template-columns="repeat({Math.ceil(group.slots.length / ROWS)}, 200px)">
					{#each group.slots as slot (slot.key)}
						{@const card = picked.get(slot.key)}
						<div class="tile">
							{#if card}
								<img src={imageUrl(base, game, card.image)} alt={card.name} style:aspect-ratio={game.cardAspect} />
							{/if}
							<ColorBadges {game} colors={slot.colors} />
						</div>
					{/each}
				</div>
			</div>
		{/each}
	</div>
	<p class="footer"><strong>Deck Challenge</strong> {footer}</p>
</div>

<style>
	.poster {
		width: max-content;
		min-width: 900px;
		padding: 44px 52px 32px;
		background: linear-gradient(#212329, #131417 460px);
		color: var(--text);
		font-family: var(--font);
	}
	.head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		margin-bottom: 28px;
	}
	h1 {
		font-size: 56px;
	}
	.head p {
		margin: 0;
		font-size: 24px;
		color: var(--muted);
	}
	h2 {
		font-size: 26px;
		margin-bottom: 14px;
	}
	.groups {
		display: flex;
		gap: 56px;
	}
	.cards {
		display: grid;
		gap: 22px 18px;
	}
	.tile {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	img {
		width: 200px;
		border-radius: 9px;
		display: block;
	}
	.footer {
		margin: 28px 0 0;
		color: var(--muted);
		font-size: 18px;
	}
	.footer strong {
		color: var(--text);
		margin-right: 8px;
	}
</style>
