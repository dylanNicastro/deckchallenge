<script lang="ts">
	import { games } from '$lib/games';
	import { colorSplit, generateSlots } from '$lib/core/slots';
	import { base } from '$app/paths';
</script>

<svelte:head>
	<title>Deck Challenge</title>
	<meta name="description" content="Pick your favorite leader for every color combination and share your lineup." />
</svelte:head>

<main>
	<h1><img src="{base}/favicon.svg" alt="" width="52" height="52" /> Deck Challenge</h1>
	<p>Pick one leader for every color combination, then share your lineup.</p>
	<ul>
		{#each games as game (game.id)}
			{@const slots = generateSlots(game)}
			<li>
				<a href="{base}/{game.id}">
					<span class="name">{game.name}</span>
					<span class="count">{slots.length} {game.leaderLabel.toLowerCase()}s to pick</span>
					<span class="strip" aria-hidden="true">
						{#each slots as slot (slot.key)}<span style:background={colorSplit(game, slot.colors)}></span>{/each}
					</span>
				</a>
			</li>
		{/each}
	</ul>
</main>

<style>
	main {
		max-width: 620px;
		margin: 0 auto;
		padding: 14vh 1.25rem 4rem;
	}
	h1 {
		display: flex;
		align-items: center;
		gap: 0.8rem;
		font-size: clamp(2.4rem, 9vw, 3.6rem);
	}
	p {
		color: var(--muted);
		font-size: 1.15rem;
		margin: 0.75rem 0 2rem;
	}
	ul {
		padding: 0;
		list-style: none;
		display: grid;
		gap: 1rem;
	}
	a {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.25rem 1rem;
		padding: 1.25rem;
		color: var(--text);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		text-decoration: none;
		transition: border-color 0.15s;
	}
	a:hover {
		border-color: var(--muted);
	}
	.name {
		font-family: var(--display);
		font-weight: 700;
		font-size: 1.6rem;
	}
	.count {
		color: var(--muted);
	}
	.strip {
		width: 100%;
		margin-top: 0.6rem;
		display: flex;
		gap: 4px;
	}
	.strip span {
		flex: 1;
		aspect-ratio: 0.72;
		border-radius: 2px;
		box-shadow: 0 0 0 1px rgb(255 255 255 / 0.15);
	}
</style>
