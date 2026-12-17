import type { Card, GameConfig, Slot } from './types';

function combinations<T>(items: T[], size: number): T[][] {
	if (size === 0) return [[]];
	return items.flatMap((item, i) => combinations(items.slice(i + 1), size - 1).map((rest) => [item, ...rest]));
}

export const slotKey = (colors: string[]) => colors.join('+');

/** Every color combination allowed by the game, grouped by number of colors. */
export function generateSlots(game: GameConfig): Slot[] {
	const ids = game.colors.map((c) => c.id);
	const slots: Slot[] = [];
	for (let n = game.colorsPerLeader.min; n <= game.colorsPerLeader.max; n++) {
		for (const colors of combinations(ids, n)) slots.push({ key: slotKey(colors), colors });
	}
	return slots;
}

export function cardMatchesSlot(game: GameConfig, slot: Slot, card: Card): boolean {
	if (game.matches) return game.matches(slot, card);
	return card.colors.length === slot.colors.length && slot.colors.every((c) => card.colors.includes(c));
}

export function cardsForSlot(game: GameConfig, slot: Slot, cards: Card[]): Card[] {
	return cards.filter((card) => cardMatchesSlot(game, slot, card));
}

/** The slot a card belongs to, worked out from its colors. */
export function slotForCard(game: GameConfig, slots: Slot[], card: Card): Slot | undefined {
	return slots.find((slot) => cardMatchesSlot(game, slot, card));
}

export interface SlotGroup {
	/** Number of colors. */
	size: number;
	slots: Slot[];
}

/** Slots grouped by number of colors, fewest first. */
export function groupSlots(slots: Slot[]): SlotGroup[] {
	const sizes = [...new Set(slots.map((s) => s.colors.length))].sort((a, b) => a - b);
	return sizes.map((size) => ({ size, slots: slots.filter((s) => s.colors.length === size) }));
}

/** Colors side by side with hard edges, like the frame of a multicolor card. */
export function colorSplit(game: GameConfig, colors: string[]): string {
	const stops = colors.map((id, i) => {
		const hex = game.colors.find((c) => c.id === id)?.hex ?? '#666';
		return `${hex} ${(i / colors.length) * 100}% ${((i + 1) / colors.length) * 100}%`;
	});
	return `linear-gradient(to right, ${stops.join(', ')})`;
}

export function slotLabel(game: GameConfig, slot: { colors: string[] }): string {
	return slot.colors.map((id) => game.colors.find((c) => c.id === id)?.label ?? id).join(' / ');
}

export function groupLabel(size: number): string {
	return ['', 'Single color', 'Two colors', 'Three colors', 'Four colors'][size] ?? `${size} colors`;
}

export const imageUrl = (base: string, game: GameConfig, path: string) => `${base}${game.imageBase}/${path}`;
