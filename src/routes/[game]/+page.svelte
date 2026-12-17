<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { page } from '$app/state';
	import { base } from '$app/paths';
	import { pushState, replaceState } from '$app/navigation';
	import { generateSlots, slotLabel } from '$lib/core/slots';
	import { PickStore } from '$lib/core/picks.svelte';
	import type { Card, Slot } from '$lib/core/types';
	import CardPicker from '$lib/components/CardPicker.svelte';
	import GlobalSearch from '$lib/components/GlobalSearch.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import Lineup, { type LineupView } from '$lib/components/Lineup.svelte';
	import LineupProgress from '$lib/components/LineupProgress.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import ShareDialog from '$lib/components/ShareDialog.svelte';
	import Toast, { type ToastData } from '$lib/components/Toast.svelte';

	let { data } = $props();
	const game = $derived(data.game);
	const leader = $derived(game.leaderLabel.toLowerCase());
	const slots = $derived(generateSlots(data.game));
	const store = $derived(new PickStore(game.id, slots));
	const byId = $derived(new Map(data.cards.map((c) => [c.id, c])));
	/** Slot key -> picked card. */
	const picked = $derived(
		new Map(
			slots.flatMap((s) => {
				const card = byId.get(store.picks[s.key]);
				return card ? [[s.key, card] as const] : [];
			})
		)
	);
	const complete = $derived(picked.size === slots.length);

	let search: GlobalSearch;
	let sharing = $state(false);
	let confirmingReset = $state(false);
	let toast = $state<ToastData | null>(null);
	let highlight = $state<string | null>(null);
	let highlightTimer: ReturnType<typeof setTimeout> | undefined;

	// Load picks in the browser whenever the game changes.
	$effect(() => {
		const s = store;
		untrack(() => s.load(page.url));
	});

	const VIEW_KEY = 'deckchallenge:view';
	const INCLUDE_ALL_KEY = 'deckchallenge:rotated';
	let view = $state<LineupView>('wheel');
	let includeAll = $state(false);
	onMount(() => {
		try {
			if (localStorage.getItem(VIEW_KEY) === 'grid') view = 'grid';
			includeAll = localStorage.getItem(INCLUDE_ALL_KEY) === 'true';
		} catch {
			// Storage is blocked: keep the defaults.
		}
	});

	function remember(key: string, value: string) {
		try {
			localStorage.setItem(key, value);
		} catch {
			// The choice just lasts for this visit.
		}
	}

	function setView(next: LineupView) {
		view = next;
		remember(VIEW_KEY, next);
	}

	function setIncludeAll(next: boolean) {
		includeAll = next;
		remember(INCLUDE_ALL_KEY, String(next));
	}

	const hasHidden = $derived(data.cards.some((c) => game.notLegal?.(c)));
	/** The cards to choose from. Picks that are no longer legal stay in the lineup, so they stay listed too. */
	const offered = $derived.by(() => {
		if (includeAll || !hasHidden) return data.cards;
		const inLineup = new Set(picked.values());
		return data.cards.filter((c) => !game.notLegal?.(c) || inLineup.has(c));
	});
	const showAll = $derived(hasHidden && !includeAll ? () => setIncludeAll(true) : undefined);

	const openSlot = $derived(slots.find((s) => s.key === page.state.slot));
	const link = $derived(`${page.url.origin}${page.url.pathname}?p=${encodeURIComponent(store.encode())}`);

	function open(slot: Slot) {
		pushState('', { slot: slot.key });
	}

	/** Close the slot dialog or the search, whichever is open. */
	function closeOverlays() {
		search.hide({ clear: true });
		if (page.state.slot) history.back();
	}

	/** Point out a slot that just changed. */
	async function flash(slot: Slot) {
		clearTimeout(highlightTimer);
		highlight = null;
		await tick();
		highlight = slot.key;
		highlightTimer = setTimeout(() => (highlight = null), 1800);
		await tick();
		document.querySelector(`[data-slot="${CSS.escape(slot.key)}"]`)?.scrollIntoView({ block: 'nearest' });
	}

	/** Change the lineup and offer to undo it. */
	function change(message: string, apply: () => void, slot?: Slot) {
		const undo = store.checkpoint();
		const wasComplete = complete;
		apply();
		if (slot) flash(slot);
		if (complete && !wasComplete) {
			toast = {
				message: `All ${slots.length} ${leader}s chosen. Your lineup is complete.`,
				action: { label: 'Share', run: share }
			};
			return;
		}
		toast = {
			message,
			action: {
				label: 'Undo',
				run: () => {
					undo();
					toast = null;
					if (slot) flash(slot);
				}
			}
		};
	}

	function select(slot: Slot, card: Card) {
		const previous = picked.get(slot.key);
		const label = slotLabel(game, slot);
		closeOverlays();
		if (previous?.id === card.id) {
			flash(slot);
			return;
		}
		const message = previous ? `${label}: ${card.name} replaced ${previous.name}` : `${label}: ${card.name} added`;
		change(message, () => store.set(slot.key, card.id), slot);
	}

	function remove(slot: Slot) {
		const message = `${slotLabel(game, slot)}: ${picked.get(slot.key)?.name} removed`;
		closeOverlays();
		change(message, () => store.set(slot.key, null), slot);
	}

	function reset() {
		confirmingReset = false;
		change('Lineup reset', () => store.clear());
	}

	function share() {
		const missing = slots.length - picked.size;
		if (missing) {
			toast = { message: `Choose ${missing} more ${missing === 1 ? leader : `${leader}s`} to share your lineup.` };
			return;
		}
		toast = null;
		sharing = true;
	}

	// Once a shared lineup is edited it is the user's own, so a reload must not bring the link's picks back.
	let wasLink = false;
	$effect(() => {
		if (store.fromLink) wasLink = true;
		else if (wasLink && !page.state.slot && !page.state.search) {
			wasLink = false;
			replaceState(location.pathname, {});
		}
	});

	function showMine() {
		store.load(new URL(location.pathname, location.origin));
	}
</script>

<svelte:head>
	<title>{game.shortName} {game.leaderLabel} Challenge</title>
	<meta
		name="description"
		content="Pick your favorite {game.name} {leader} for every color combination and share your lineup."
	/>
</svelte:head>

<div class="page">
	<header>
		<div class="title">
			<a class="brand" href="{base}/"><img src="{base}/favicon.svg" alt="" width="30" height="30" /> Deck Challenge</a>
			<span class="game">{game.name}</span>
		</div>
		<div class="actions">
			{#if store.saveFailed}
				<span class="saved failed">Not saved: storage is blocked</span>
			{:else if picked.size && !store.fromLink}
				<span class="saved"><Icon name="check" size={15} /> Saved in this browser</span>
			{/if}
			{#if picked.size}
				<button class="btn quiet" onclick={() => (confirmingReset = true)} aria-label="Reset lineup">
					<Icon name="reset" /> <span class="wide-only">Reset</span>
				</button>
			{/if}
			<button class="btn" class:primary={complete} onclick={share}><Icon name="share" /> Share</button>
		</div>
	</header>

	<main>
		<div class="controls">
			<div class="intro">
				<h1>Pick a {leader} for every color combination</h1>
				<LineupProgress {game} {slots} {picked} />
			</div>
			<div class="find">
				<GlobalSearch
					bind:this={search}
					{game}
					{slots}
					cards={offered}
					{picked}
					onselect={select}
					onincludeall={showAll}
				/>
			</div>
			<div class="options">
				{#if hasHidden}
					<label class="rotation">
						<input
							type="checkbox"
							checked={includeAll}
							onchange={(e) => setIncludeAll(e.currentTarget.checked)}
						/>
						Include rotated/banned {leader}s
					</label>
				{/if}
				<div class="views" role="group" aria-label="View">
					{#each ['wheel', 'grid'] as const as option (option)}
						<button aria-pressed={view === option} onclick={() => setView(option)}>
							<Icon name={option} />
							{option === 'wheel' ? 'Wheel' : 'Grid'}
						</button>
					{/each}
				</div>
			</div>
		</div>

		{#if store.fromLink}
			<div class="banner">
				<span>You're viewing a shared lineup. Changing it replaces the one saved in this browser.</span>
				<button class="btn" onclick={showMine}>Show my lineup</button>
			</div>
		{/if}

		<div class="board">
			<Lineup {game} {slots} cards={offered} {picked} {view} {highlight} onopen={open} />
		</div>
	</main>
</div>

{#if openSlot}
	<Modal onclose={() => history.back()} label="{slotLabel(game, openSlot)} {leader}s" wide>
		<CardPicker
			{game}
			combo={openSlot}
			cards={offered}
			current={picked.get(openSlot.key)}
			onselect={(card) => select(openSlot, card)}
			onremove={() => remove(openSlot)}
			onincludeall={showAll}
			onclose={() => history.back()}
		/>
	</Modal>
{/if}

{#if confirmingReset}
	<Modal onclose={() => (confirmingReset = false)} label="Reset lineup">
		<div class="confirm">
			<h2>Reset your lineup?</h2>
			<p>This removes {picked.size === 1 ? `the ${leader}` : `all ${picked.size} ${leader}s`} you've chosen.</p>
			<div>
				<button class="btn" onclick={() => (confirmingReset = false)}>Keep lineup</button>
				<button class="btn primary" onclick={reset}>Reset lineup</button>
			</div>
		</div>
	</Modal>
{/if}

{#if sharing}
	<ShareDialog {game} {slots} {picked} {link} onclose={() => (sharing = false)} />
{/if}

<Toast {toast} onclose={() => (toast = null)} />

<style>
	.page {
		--page: 1.5rem;
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
	}
	header {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		padding: 0.5rem var(--page);
		border-bottom: 1px solid rgb(255 255 255 / 0.07);
	}
	.title {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		white-space: nowrap;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		font-family: var(--display);
		font-weight: 700;
		font-size: 1.5rem;
		line-height: 1;
		color: var(--text);
		text-decoration: none;
	}
	.game {
		color: var(--muted);
		padding-left: 0.9rem;
		border-left: 1px solid var(--line);
	}
	.actions {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-left: auto;
	}
	.saved {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		color: var(--muted);
		font-size: 0.85rem;
		white-space: nowrap;
	}
	.failed {
		color: var(--danger);
	}
	main {
		flex: 1;
		display: flex;
		flex-direction: column;
		padding: 0.9rem var(--page) 0.5rem;
	}
	.controls {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(320px, 480px) minmax(0, 1fr);
		gap: 0.75rem 1.5rem;
		align-items: center;
		margin-bottom: 0.5rem;
	}
	.find {
		/* Above the lineup, which has its own stacking order. */
		position: relative;
		z-index: 20;
	}
	h1 {
		font-size: 1.3rem;
		margin-bottom: 0.4rem;
	}
	.options {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 0.4rem 0.8rem;
	}
	.rotation {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.9rem;
		white-space: nowrap;
		cursor: pointer;
	}
	.rotation input {
		width: 18px;
		height: 18px;
		min-height: 0;
		margin: 0;
		accent-color: var(--accent);
		cursor: inherit;
	}
	.views {
		display: flex;
		padding: 3px;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
	}
	.views button {
		all: unset;
		cursor: pointer;
		display: flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 36px;
		padding: 0 0.8rem;
		border-radius: 5px;
		font-weight: 600;
		color: var(--muted);
	}
	.views button:hover {
		color: var(--text);
	}
	.views button[aria-pressed='true'] {
		background: var(--raised);
		color: var(--text);
	}
	.views button:focus-visible {
		outline: 2px solid var(--accent);
	}
	.banner {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem 0.8rem;
		padding: 0.3rem 0.5rem 0.3rem 1rem;
		margin-bottom: 0.5rem;
		background: var(--surface);
		border-radius: var(--radius);
	}
	.board {
		flex: 1;
		display: flex;
		min-width: 0;
	}
	.confirm {
		padding: 1.5rem;
		max-width: 420px;
	}
	.confirm p {
		color: var(--muted);
		margin: 0.5rem 0 1.5rem;
	}
	.confirm div {
		display: flex;
		justify-content: flex-end;
		gap: 0.6rem;
	}

	@media (max-width: 860px) {
		.title {
			flex-direction: column;
			align-items: flex-start;
			gap: 0.1rem;
		}
		.brand img {
			width: 22px;
			height: 22px;
		}
		.game {
			border: none;
			padding: 0;
			font-size: 0.8rem;
			line-height: 1.2;
		}
	}
	@media (max-width: 1080px) {
		.controls {
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.find {
			grid-column: 1 / -1;
			grid-row: 1;
		}
	}
	@media (max-width: 720px) {
		.page {
			--page: 1rem;
		}
		header {
			gap: 0.5rem;
		}
		.brand {
			font-size: 1.3rem;
		}
		.wide-only,
		.saved:not(.failed) {
			display: none;
		}
		/* The controls join the page's own grid, so the search can stick while the whole page scrolls. */
		main {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			grid-template-rows: auto auto auto auto 1fr;
			column-gap: 1rem;
			padding-top: 0.6rem;
		}
		.controls,
		.options {
			display: contents;
		}
		.rotation {
			grid-row: 3;
			grid-column: 1 / -1;
			min-height: 40px;
		}
		.find {
			position: sticky;
			top: 0.5rem;
		}
		.intro,
		.views {
			grid-row: 2;
			align-self: center;
			margin: 0.75rem 0 0.5rem;
		}
		h1 {
			font-size: 1.1rem;
		}
		.views button {
			min-height: 44px;
			padding: 0 0.7rem;
		}
		.banner {
			grid-row: 4;
			grid-column: 1 / -1;
			font-size: 0.9rem;
		}
		.board {
			grid-row: 5;
			grid-column: 1 / -1;
		}
		.confirm {
			max-width: none;
			padding-bottom: max(1.5rem, env(safe-area-inset-bottom));
		}
		.confirm div .btn {
			flex: 1;
		}
	}
	@media (max-width: 350px) {
		.actions .btn {
			padding-inline: 0.6rem;
		}
		.views button {
			gap: 0.25rem;
			padding: 0 0.45rem;
		}
	}
</style>
