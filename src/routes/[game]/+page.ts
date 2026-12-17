import { error } from '@sveltejs/kit';
import { games, getGame } from '$lib/games';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => games.map((g) => ({ game: g.id }));

export const load: PageLoad = async ({ params }) => {
	const game = getGame(params.game);
	if (!game) error(404, 'Unknown game');
	return { game, cards: await game.loadCards() };
};
