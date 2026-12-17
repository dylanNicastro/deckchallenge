import type { GameConfig } from '$lib/core/types';
import { optcg } from './optcg/config';

/** Every supported game. To add one: create src/lib/games/<id>/config.ts and list it here. */
export const games: GameConfig[] = [optcg];

export const getGame = (id: string) => games.find((g) => g.id === id);
