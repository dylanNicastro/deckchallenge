<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Slot } from '$lib/core/types';
	import { groupLabel, type SlotGroup } from '$lib/core/slots';

	let { groups, tile }: { groups: SlotGroup[]; tile: Snippet<[Slot]> } = $props();

	// On wide screens the groups sit side by side, each in this many rows.
	const ROWS = 3;
</script>

<div class="groups">
	{#each groups as group (group.size)}
		<section style:--columns={Math.ceil(group.slots.length / ROWS)}>
			<h2>{groupLabel(group.size)} <span>{group.slots.length}</span></h2>
			<ul>
				{#each group.slots as slot (slot.key)}
					<li>{@render tile(slot)}</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>

<style>
	.groups {
		--gap: 1.1rem;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 2rem 3.5rem;
		padding: 0.5rem 0 1rem;
	}
	section {
		/* Same card width in every group. */
		/* Sized so that all rows fit on the screen where possible. */
		--card: clamp(110px, min(10.2vw, (100dvh - 370px) / 4.2), 170px);
		width: calc(var(--columns) * var(--card) + (var(--columns) - 1) * var(--gap));
	}
	h2 {
		font-size: 1.25rem;
		margin-bottom: 0.9rem;
	}
	h2 span {
		color: var(--muted);
		font-weight: 600;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		gap: 1.2rem var(--gap);
	}
	li {
		min-width: 0;
	}
	@media (max-width: 1080px) {
		section {
			width: 100%;
		}
		ul {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
	}
	@media (max-width: 720px) {
		.groups {
			--gap: 0.8rem;
		}
		ul {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
</style>
