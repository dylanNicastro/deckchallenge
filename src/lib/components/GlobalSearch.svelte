<script lang="ts">
	import { tick } from 'svelte';
	import { page } from '$app/state';
	import { pushState } from '$app/navigation';
	import type { Card, GameConfig, Slot } from '$lib/core/types';
	import { SORTS, searchCards, type CardSort } from '$lib/core/search';
	import { slotForCard } from '$lib/core/slots';
	import CardResult from './CardResult.svelte';
	import Icon from './Icon.svelte';

	// Finds any card in the game. A floating panel on large screens, the whole screen on small ones.
	let {
		game,
		slots,
		cards,
		picked,
		onselect,
		onincludeall
	}: {
		game: GameConfig;
		slots: Slot[];
		cards: Card[];
		/** Slot key -> picked card. */
		picked: Map<string, Card>;
		onselect: (slot: Slot, card: Card) => void;
		/** Set while rotated-out and banned cards are hidden. */
		onincludeall?: () => void;
	} = $props();

	let root: HTMLElement;
	let input: HTMLInputElement;
	let list: HTMLElement | undefined = $state();
	let open = $state(false);
	let query = $state('');
	let sort = $state<CardSort>('set');
	let colors = $state<string[]>([]);
	let emptyOnly = $state(false);
	let active = $state(0);

	const leader = $derived(game.leaderLabel.toLowerCase());
	/** Every card with the slot it belongs to. Cards that fit no slot cannot be picked, so they are left out. */
	const slotOf = $derived(
		new Map(
			cards.flatMap((card) => {
				const slot = slotForCard(game, slots, card);
				return slot ? [[card, slot] as const] : [];
			})
		)
	);
	const results = $derived(
		open
			? searchCards([...slotOf.keys()], { query, colors, sort }).filter(
					(c) => !emptyOnly || !picked.has(slotOf.get(c)!.key)
				)
			: []
	);
	const filtered = $derived(colors.length > 0 || emptyOnly);

	// Start from the top whenever the search changes.
	$effect(() => {
		void [query, sort, colors, emptyOnly];
		active = 0;
		list?.scrollTo({ top: 0 });
	});

	// Close when Back is pressed while the search fills the screen.
	let pushed = false;
	$effect(() => {
		if (page.state.search) pushed = true;
		else if (pushed) {
			pushed = false;
			open = false;
		}
	});

	export function show() {
		if (!open) {
			open = true;
			if (matchMedia('(max-width: 720px)').matches) pushState('', { search: true });
		}
		input.focus();
	}

	export function hide({ clear = false } = {}) {
		if (clear) query = '';
		if (!open) return;
		open = false;
		if (page.state.search) history.back();
	}

	function reset() {
		query = '';
		colors = [];
		emptyOnly = false;
		input.focus();
	}

	function toggleColor(id: string) {
		colors = colors.includes(id) ? colors.filter((c) => c !== id) : [...colors, id];
	}

	async function move(step: number) {
		active = Math.max(0, Math.min(active + step, results.length - 1));
		await tick();
		list?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.isComposing) return;
		const card = results[active];
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			if (open) move(e.key === 'ArrowDown' ? 1 : -1);
			else show();
		} else if (e.key === 'Enter' && card) {
			e.preventDefault();
			onselect(slotOf.get(card)!, card);
		}
	}

	function onwindowkeydown(e: KeyboardEvent) {
		if (document.querySelector('dialog[open]')) return;
		if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			show();
			input.select();
		} else if (e.key === 'Escape' && open) {
			e.preventDefault();
			// The focused filter is about to disappear.
			input.focus();
			hide();
		}
	}

	const isOutside = (target: EventTarget | null) =>
		target instanceof Element && !root.contains(target) && !target.closest('dialog');
</script>

<svelte:window onkeydown={onwindowkeydown} onpointerdown={(e) => isOutside(e.target) && hide()} />

<div
	class="search"
	class:open
	role="search"
	bind:this={root}
	onfocusout={(e) => isOutside(e.relatedTarget) && hide()}
>
	<div class="field">
		<span class="glass"><Icon name="search" /></span>
		<input
			bind:this={input}
			bind:value={query}
			type="text"
			role="combobox"
			aria-label="Search all {leader}s"
			aria-expanded={open}
			aria-controls="search-results"
			aria-haspopup="grid"
			aria-autocomplete="list"
			aria-activedescendant={open && results[active] ? `result-${results[active].id}` : undefined}
			placeholder="Find any {leader}"
			autocomplete="off"
			autocapitalize="off"
			spellcheck="false"
			enterkeyhint="search"
			onclick={show}
			oninput={show}
			{onkeydown}
		/>
		{#if open}
			<button class="btn quiet icon" aria-label="Close search" onclick={() => hide()}><Icon name="close" /></button>
		{:else}
			<kbd>Ctrl K</kbd>
		{/if}
	</div>

	{#if open}
		<div class="panel">
			<div class="filters" role="group" aria-label="Filters">
				{#each game.colors as color (color.id)}
					<button class="filter" aria-pressed={colors.includes(color.id)} onclick={() => toggleColor(color.id)}>
						<span style:background={color.hex}></span>{color.label}
					</button>
				{/each}
				<button class="filter" aria-pressed={emptyOnly} onclick={() => (emptyOnly = !emptyOnly)}>Empty slots only</button>
			</div>
			<div class="summary">
				<p aria-live="polite">
					{results.length}
					{results.length === 1 ? leader : `${leader}s`}{query ? ` for “${query}”` : ''}
					{#if !query && !filtered}· search by name, card ID, effect, type or set{/if}
				</p>
				<select bind:value={sort} aria-label="Sort">
					{#each SORTS as option (option.id)}<option value={option.id}>{option.label}</option>{/each}
				</select>
			</div>
			<div class="results" id="search-results" role="grid" aria-label="{game.leaderLabel}s" bind:this={list}>
				{#each results as card, i (card.id)}
					{@const slot = slotOf.get(card)!}
					<div
						class="entry"
						role="row"
						tabindex="-1"
						id="result-{card.id}"
						aria-selected={i === active}
						data-active={i === active}
					>
						<div role="gridcell">
							<CardResult
								{game}
								{card}
								current={picked.get(slot.key)}
								layout="row"
								tabindex={-1}
								onselect={() => onselect(slot, card)}
							/>
						</div>
					</div>
				{/each}
			</div>
			{#if !results.length}
				<div class="none">
					<p>No {leader}s match{query ? ` “${query}”` : ''}{filtered ? ' with these filters' : ''}.{onincludeall
							? ` Rotated-out and banned ${leader}s are hidden.`
							: ''}</p>
					<button class="btn" onclick={reset}>Clear search{filtered ? ' and filters' : ''}</button>
					{#if onincludeall}<button class="btn" onclick={onincludeall}>Include them</button>{/if}
				</div>
			{/if}
			<p class="keys" aria-hidden="true">
				<span><kbd>↑</kbd> <kbd>↓</kbd> move</span>
				<span><kbd>Enter</kbd> select</span>
				<span><kbd>Esc</kbd> close</span>
			</p>
		</div>
	{/if}
</div>

<style>
	.search {
		position: relative;
	}
	.field {
		position: relative;
		display: flex;
		align-items: center;
	}
	.field input {
		width: 100%;
		height: 48px;
		padding: 0 5rem 0 2.8rem;
		font-size: 1.05rem;
	}
	.field input:focus-visible {
		outline-offset: 0;
	}
	.glass {
		position: absolute;
		left: 0.95rem;
		display: flex;
		color: var(--muted);
		pointer-events: none;
	}
	.field .btn {
		position: absolute;
		right: 0.25rem;
	}
	kbd {
		font: inherit;
		font-size: 0.78rem;
		color: var(--muted);
		border: 1px solid var(--line);
		border-radius: 4px;
		padding: 0.05rem 0.35rem;
	}
	.field > kbd {
		position: absolute;
		right: 0.8rem;
		pointer-events: none;
	}
	.panel {
		position: absolute;
		top: calc(100% + 8px);
		left: 50%;
		translate: -50% 0;
		width: min(700px, calc(100vw - 3rem));
		max-height: min(680px, calc(100dvh - 160px));
		min-height: 320px;
		display: flex;
		flex-direction: column;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 12px;
		box-shadow: var(--shadow);
		overflow: hidden;
		animation: drop 0.14s ease-out;
	}
	@keyframes drop {
		from {
			opacity: 0;
			transform: translateY(-6px);
		}
	}
	.filters {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		padding: 0.75rem 0.75rem 0;
	}
	.filter {
		all: unset;
		box-sizing: border-box;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 34px;
		padding: 0 0.6rem;
		border: 1px solid var(--line);
		border-radius: 6px;
		font-size: 0.88rem;
		font-weight: 600;
		white-space: nowrap;
	}
	.filter:hover {
		border-color: var(--muted);
	}
	.filter[aria-pressed='true'] {
		background: var(--text);
		border-color: var(--text);
		color: var(--bg);
	}
	.filter:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.filter span {
		width: 10px;
		height: 14px;
		border-radius: 2px;
		box-shadow: 0 0 0 1px rgb(255 255 255 / 0.3);
	}
	.summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.5rem 0.75rem 0.5rem 0.9rem;
		font-size: 0.85rem;
		color: var(--muted);
		border-bottom: 1px solid var(--line);
	}
	.summary p {
		margin: 0;
	}
	.summary select {
		flex: none;
		min-height: 34px;
		padding: 0 0.5rem;
		font-size: 0.88rem;
	}
	.results {
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.entry {
		border-bottom: 1px solid rgb(255 255 255 / 0.05);
	}
	.entry:hover {
		background: rgb(255 255 255 / 0.03);
	}
	.entry[data-active='true'] {
		background: var(--raised);
		box-shadow: inset 3px 0 var(--accent);
	}
	.none {
		flex: 1;
		padding: 2.5rem 1rem;
		text-align: center;
		color: var(--muted);
	}
	.keys {
		display: flex;
		gap: 1.25rem;
		margin: auto 0 0;
		padding: 0.55rem 0.9rem;
		font-size: 0.8rem;
		color: var(--muted);
		border-top: 1px solid var(--line);
	}
	@media (pointer: coarse) {
		.field > kbd,
		.keys {
			display: none;
		}
		.filter,
		.summary select {
			min-height: 44px;
		}
		.summary select {
			font-size: 16px;
		}
		/* There are no arrow keys to move this marker with. */
		.entry[data-active='true'] {
			background: none;
			box-shadow: none;
		}
	}
	@media (max-width: 720px) {
		:global(html:has(.search.open)) {
			overflow: hidden;
		}
		.search.open {
			position: fixed;
			inset: 0;
			z-index: 50;
			display: flex;
			flex-direction: column;
			background: var(--surface);
		}
		.open .field {
			margin: 0.6rem 0.75rem 0;
		}
		.panel {
			position: static;
			translate: none;
			width: 100%;
			max-height: none;
			min-height: 0;
			flex: 1;
			border: none;
			border-radius: 0;
			box-shadow: none;
		}
		/* One swipeable line, so the results keep the screen. */
		.filters {
			flex: none;
			flex-wrap: nowrap;
			overflow-x: auto;
			scrollbar-width: none;
			padding-bottom: 2px;
		}
		.filter {
			flex: none;
		}
		.results {
			padding-bottom: env(safe-area-inset-bottom);
		}
		.keys {
			display: none;
		}
	}
</style>
