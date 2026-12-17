/** A color (or "domain", "aspect", ...) that a game's leaders can have. */
export interface ColorDef {
	id: string;
	label: string;
	/** Background color for badges. */
	hex: string;
	/** Text color on top of `hex`. */
	ink: string;
}

/** An alternate print (parallel / alt art) of a card. */
export interface CardPrint {
	id: string;
	/** Image path relative to the game's image base. */
	image: string;
}

/** A normalized card, the same shape for every game. */
export interface Card {
	id: string;
	name: string;
	/** Color ids, matching `GameConfig.colors[].id`. */
	colors: string[];
	/** Short set code, e.g. "OP08". */
	set: string;
	setName?: string;
	/** Release date of the set, YYYY-MM-DD. Cards without one are sorted last. */
	released?: string;
	/** Rotation block, for games whose cards rotate out of the standard format. */
	block?: string;
	/** Whether the card is banned from official play. */
	banned?: boolean;
	effect: string;
	/** Image path relative to the game's image base. */
	image: string;
	alts: CardPrint[];
	/** Extra game-specific details that search also looks through. */
	meta?: Record<string, string | number | null | undefined>;
}

/** One color combination the user picks a leader for. */
export interface Slot {
	/** Stable key, e.g. "Red+Green". */
	key: string;
	colors: string[];
}

export interface GameConfig {
	/** URL segment, e.g. "optcg". */
	id: string;
	name: string;
	shortName: string;
	/** What the game calls the card being picked, e.g. "Leader" or "Legend". */
	leaderLabel: string;
	colors: ColorDef[];
	/** How many colors a leader can have. Slots are generated for every combination in this range. */
	colorsPerLeader: { min: number; max: number };
	/** Card width / height. */
	cardAspect: number;
	/** Base URL path for card images (relative to the site root, no trailing slash). */
	imageBase: string;
	/**
	 * Why a card is not allowed in the standard format, e.g. "Banned", or undefined if it is allowed.
	 * These cards are hidden by default. Leave out for games where every card is allowed.
	 */
	notLegal?(card: Card): string | undefined;
	loadCards(): Promise<Card[]>;
	/** Override if a game's matching rule is not "the card's colors are exactly the slot's colors". */
	matches?(slot: Slot, card: Card): boolean;
}
