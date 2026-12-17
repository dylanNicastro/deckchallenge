<script lang="ts">
	import type { Card, GameConfig, Slot } from '$lib/core/types';
	import { colorSplit } from '$lib/core/slots';

	let { game, slots, picked }: { game: GameConfig; slots: Slot[]; picked: Map<string, Card> } = $props();
</script>

<div class="progress">
	<span class="count"><strong>{picked.size}</strong> of {slots.length}</span>
	<!-- One segment per slot, lit in the slot's own colors once it is filled. -->
	<div
		class="bar"
		role="progressbar"
		aria-label="{game.leaderLabel}s chosen"
		aria-valuemin="0"
		aria-valuemax={slots.length}
		aria-valuenow={picked.size}
	>
		{#each slots as slot (slot.key)}
			<span class:on={picked.has(slot.key)} style:--split={colorSplit(game, slot.colors)}></span>
		{/each}
	</div>
</div>

<style>
	.progress {
		display: flex;
		align-items: center;
		gap: 0.8rem;
	}
	.count {
		white-space: nowrap;
		color: var(--muted);
		font-size: 0.9rem;
	}
	strong {
		color: var(--text);
	}
	.bar {
		flex: 1;
		display: flex;
		gap: 2px;
		max-width: 280px;
	}
	.bar span {
		flex: 1;
		height: 6px;
		border-radius: 1px;
		background: var(--line);
	}
	.bar .on {
		background: var(--split);
		/* Keeps black segments visible. */
		box-shadow: 0 0 0 0.5px rgb(255 255 255 / 0.35);
	}
</style>
