<script lang="ts">
	import type { Card, GameConfig, Slot } from '$lib/core/types';
	import { imageUrl, slotLabel } from '$lib/core/slots';
	import { base } from '$app/paths';
	import Icon from './Icon.svelte';

	let {
		game,
		combo: slot,
		card,
		available,
		highlighted = false,
		caption = false,
		onclick,
		onpreview
	}: {
		game: GameConfig;
		combo: Slot;
		card?: Card;
		available: number;
		/** Briefly true after the slot changed. */
		highlighted?: boolean;
		/** Show the slot and card name below the card. */
		caption?: boolean;
		onclick: () => void;
		/** Called with the tile while a mouse is over a filled slot, and with null when it leaves. */
		onpreview?: (anchor: HTMLElement | null) => void;
	} = $props();

	const label = $derived(slotLabel(game, slot));
	const colors = $derived(slot.colors.map((id) => game.colors.find((c) => c.id === id)!));
	const leader = $derived(game.leaderLabel.toLowerCase());
</script>

<button
	class="tile"
	class:filled={card}
	class:highlighted
	data-slot={slot.key}
	aria-label={card ? `${label}: ${card.name}. Change or remove` : `${label}: empty. Choose from ${available} ${leader}s`}
	{onclick}
	onpointerenter={(e) => card && e.pointerType === 'mouse' && onpreview?.(e.currentTarget)}
	onpointerleave={() => onpreview?.(null)}
>
	<span class="frame" style:aspect-ratio={game.cardAspect}>
		{#if card}
			{#key card.id}
				<img src={imageUrl(base, game, card.image)} alt="" loading="lazy" draggable="false" />
			{/key}
		{:else}
			<span class="empty">
				{#each colors as c (c.id)}
					<span class="half" style:--c={c.hex} style:color={c.ink}>{#if !caption}<span>{c.label}</span>{/if}</span>
				{/each}
				<span class="plus"><Icon name="plus" size={16} /></span>
			</span>
		{/if}
	</span>
	{#if caption}
		<span class="caption">
			<span class="combo">{label}</span>
			<span class="name">{card?.name ?? `${available} ${leader}s`}</span>
		</span>
	{/if}
</button>

<style>
	.tile {
		all: unset;
		display: block;
		width: 100%;
		cursor: pointer;
		container-type: inline-size;
		-webkit-tap-highlight-color: transparent;
	}
	.frame {
		display: block;
		position: relative;
		border-radius: var(--card-radius);
		overflow: hidden;
		transition:
			transform 0.18s ease-out,
			box-shadow 0.18s ease-out;
	}
	.filled .frame {
		background: var(--surface);
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.5),
			0 6px 18px rgb(0 0 0 / 0.5);
	}
	.tile:hover .frame {
		transform: translateY(-3px) scale(1.04);
		box-shadow: 0 12px 26px rgb(0 0 0 / 0.55);
	}
	.tile:active .frame {
		transform: scale(0.98);
	}
	.tile:focus-visible .frame {
		outline: 3px solid var(--accent);
		outline-offset: 3px;
	}
	img {
		width: 100%;
		height: 100%;
		display: block;
		object-fit: cover;
		animation: place 0.25s ease-out;
	}
	@keyframes place {
		from {
			opacity: 0;
			transform: scale(1.08);
		}
	}

	.empty {
		display: flex;
		height: 100%;
	}
	/* Slightly deepened so that artwork always outshines an empty slot. */
	.half {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		padding-bottom: 9%;
		background: color-mix(in srgb, var(--c) 80%, var(--bg));
		font-family: var(--display);
		font-weight: 600;
		font-size: clamp(0.72rem, 13cqi, 1.15rem);
		line-height: 1;
		transition: background-color 0.18s;
	}
	.tile:hover .half {
		background: var(--c);
	}
	.empty::after {
		content: '';
		position: absolute;
		inset: 0;
		border: 1px solid rgb(255 255 255 / 0.22);
		border-radius: inherit;
	}
	.plus {
		position: absolute;
		top: 44%;
		left: 50%;
		translate: -50% -50%;
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 50%;
		background: rgb(12 13 15 / 0.62);
		color: #fff;
	}
	@container (max-width: 69px) {
		.half span {
			display: none;
		}
		.plus {
			top: 50%;
			width: 24px;
			height: 24px;
		}
	}

	.highlighted .frame {
		outline: 3px solid var(--accent);
		outline-offset: 3px;
		animation: pulse 0.7s ease-out 2;
	}
	@keyframes pulse {
		0% {
			outline-offset: 0;
		}
		50% {
			outline-offset: 8px;
		}
	}

	.caption {
		display: block;
		margin-top: 0.55rem;
		line-height: 1.25;
	}
	.combo,
	.name {
		display: block;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.combo {
		font-weight: 600;
		font-size: 0.9rem;
	}
	.name {
		color: var(--muted);
		font-size: 0.82rem;
	}
</style>
