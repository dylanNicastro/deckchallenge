import type { Card } from './types';

export type CardSort = 'set' | 'name';

export const SORTS: { id: CardSort; label: string }[] = [
	{ id: 'set', label: 'Newest set first' },
	{ id: 'name', label: 'Name A to Z' }
];

const textCache = new WeakMap<Card, { title: string; all: string }>();

function searchText(card: Card) {
	let text = textCache.get(card);
	if (!text) {
		const title = `${card.name} ${card.id}`.toLowerCase();
		const rest = [card.set, card.setName, card.effect, ...card.colors, ...Object.values(card.meta ?? {})];
		text = { title, all: `${title} ${rest.join(' ')}`.toLowerCase() };
		textCache.set(card, text);
	}
	return text;
}

const byId = (a: Card, b: Card) => a.id.localeCompare(b.id, 'en', { numeric: true });
const releaseDate = (c: Card) => c.released ?? '';

const compare: Record<CardSort, (a: Card, b: Card) => number> = {
	// Newest set first and undated cards last; sets released on the same day go by id.
	set: (a, b) => releaseDate(b).localeCompare(releaseDate(a)) || byId(a, b),
	name: (a, b) => a.name.localeCompare(b.name)
};

/**
 * Cards containing every word of the query and every given color.
 * Matches on the name or card id come before matches on effect, type or set.
 */
export function searchCards(
	cards: Card[],
	{ query = '', colors = [], sort = 'set' }: { query?: string; colors?: string[]; sort?: CardSort }
): Card[] {
	const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
	const found = cards
		.filter((c) => colors.every((id) => c.colors.includes(id)) && terms.every((t) => searchText(c).all.includes(t)))
		.sort(compare[sort]);
	if (!terms.length) return found;
	const inTitle = (c: Card) => terms.every((t) => searchText(c).title.includes(t));
	return [...found.filter(inTitle), ...found.filter((c) => !inTitle(c))];
}
