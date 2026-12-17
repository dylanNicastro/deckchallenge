import type { Slot } from './types';

/**
 * The user's picks: slot key -> card id.
 * Saved to localStorage, and encoded in the URL (?p=) so a link shows the same picks.
 * The URL holds card ids in slot order, separated by "~" (empty for unpicked slots).
 */
export class PickStore {
	picks = $state<Record<string, string>>({});
	/** True when the picks came from a shared link and have not been changed yet. */
	fromLink = $state(false);

	/** True when the browser refused to store the picks (e.g. storage is blocked). */
	saveFailed = $state(false);

	#storageKey: string;
	#slots: Slot[];

	constructor(gameId: string, slots: Slot[]) {
		this.#storageKey = `deckchallenge:${gameId}:picks`;
		this.#slots = slots;
	}

	/** Call once in the browser. Picks from the URL win over saved picks. */
	load(url: URL) {
		const fromUrl = PickStore.decode(url.searchParams.get('p'), this.#slots);
		if (fromUrl) {
			this.picks = fromUrl;
			this.fromLink = true;
			return;
		}
		this.fromLink = false;
		try {
			this.picks = JSON.parse(this.#read() ?? '{}');
		} catch {
			this.picks = {};
		}
	}

	set(slotKey: string, cardId: string | null) {
		if (cardId) this.picks[slotKey] = cardId;
		else delete this.picks[slotKey];
		this.fromLink = false;
		this.#save();
	}

	clear() {
		this.picks = {};
		this.fromLink = false;
		this.#save();
	}

	/** Remember the current state. Call the returned function to go back to it. */
	checkpoint(): () => void {
		const picks = $state.snapshot(this.picks);
		const fromLink = this.fromLink;
		const saved = this.#read();
		return () => {
			this.picks = picks;
			this.fromLink = fromLink;
			// Editing a shared lineup replaces the saved one, so put that back as well.
			this.#write(saved);
		};
	}

	get count() {
		return this.#slots.filter((s) => this.picks[s.key]).length;
	}

	get complete() {
		return this.count === this.#slots.length;
	}

	encode(): string {
		return this.#slots.map((s) => this.picks[s.key] ?? '').join('~');
	}

	static decode(value: string | null, slots: Slot[]): Record<string, string> | null {
		if (!value) return null;
		const ids = value.split('~');
		const picks: Record<string, string> = {};
		slots.forEach((s, i) => {
			if (ids[i]) picks[s.key] = ids[i];
		});
		return Object.keys(picks).length ? picks : null;
	}

	#save() {
		this.#write(JSON.stringify(this.picks));
	}

	#read(): string | null {
		try {
			return localStorage.getItem(this.#storageKey);
		} catch {
			return null;
		}
	}

	#write(value: string | null) {
		try {
			if (value === null) localStorage.removeItem(this.#storageKey);
			else localStorage.setItem(this.#storageKey, value);
			this.saveFailed = false;
		} catch {
			this.saveFailed = true;
		}
	}
}
