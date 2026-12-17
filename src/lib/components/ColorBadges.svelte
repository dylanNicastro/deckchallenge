<script lang="ts">
	import type { GameConfig } from '$lib/core/types';
	import { colorSplit, slotLabel } from '$lib/core/slots';

	let { game, colors, size = 'md' }: { game: GameConfig; colors: string[]; size?: 'sm' | 'md' | 'lg' } = $props();
</script>

<!-- A miniature card in the slot's colors, with their names. -->
<span class="colors {size}">
	<span class="chip" style:background={colorSplit(game, colors)}></span>
	{slotLabel(game, { colors })}
</span>

<style>
	.colors {
		display: inline-flex;
		align-items: center;
		gap: 0.45em;
		font-weight: 600;
		font-size: 0.95rem;
		white-space: nowrap;
	}
	.chip {
		width: 0.85em;
		height: 1.15em;
		border-radius: 2px;
		box-shadow: 0 0 0 1px rgb(255 255 255 / 0.28);
		flex: none;
	}
	.sm {
		font-size: 0.82rem;
	}
	.lg {
		font-family: var(--display);
		font-weight: 700;
		font-size: 1.5rem;
	}
</style>
