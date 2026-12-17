# Deck Challenge

Pick one leader for every color combination of a trading card game, then share the lineup as an image or link.

- Search every leader at once (Ctrl/Cmd + K); picking one fills the right slot by itself.
- See the lineup as a wheel or a grid. Click a slot to choose, replace or remove its leader.
- Leaders that rotated out of the standard format or are banned are hidden unless "Include rotated/banned leaders" is checked.
- Picks are saved in the browser. No account or server needed.

## Develop

```sh
npm install
npm run dev        # http://localhost:5173
npm run check      # type check
npm run build      # static site in build/
```

## Card data (One Piece Card Game)

```sh
npm run data:optcg     # official Bandai card list -> src/lib/games/optcg/cards.json + static/cards/optcg/
npm run verify:optcg   # image check, leaders per color combo, cross-check vs optcgapi.com
```

- Bandai's official English card list is the source of truth. The community API (optcgapi.com) is only used as a cross-check: it is missing some leaders and has some colors wrong.
- Images are saved as WebP: base prints in `static/cards/optcg/base/`, alt arts (parallels, reprints) in `static/cards/optcg/alt/`.
- Existing images are skipped; pass `-- --force` to re-download.
- Release dates (used to sort by set) come from Bandai's product list. Promos have none and sort last unless `overrides.json` gives them a `released` date.
- Each card's rotation block comes from the same list. When Bandai rotates the next block, raise `STANDARD_MIN_BLOCK` in `src/lib/games/optcg/config.ts`.
- Banned leaders come from Bandai's banned list.
- Leaders that are announced but not on the card list yet go in `scripts/optcg/announced.json`.
- To correct a card by hand, add it to `scripts/optcg/overrides.json`, e.g. `{ "OP01-001": { "colors": ["Red"] } }`.

## Adding another game

1. Create `src/lib/games/<id>/config.ts` exporting a `GameConfig` (see `src/lib/core/types.ts`): colors, `colorsPerLeader: { min, max }`, card aspect ratio, image folder and `loadCards()`.
2. Write a data script that outputs cards in the `Card` shape, with images under `static/cards/<id>/`.
3. Add the config to `src/lib/games/index.ts`. The game appears at `/<id>`.

Slots are generated from the color list and `colorsPerLeader`. For example, `{ min: 2, max: 2 }` gives only two-color slots. If a game needs a different matching rule, set `matches()` in its config.

## Deploy (free)

The site is fully static (`build/`). The card images (~50 MB) are deployed with it.

- **Cloudflare Pages** (recommended, unlimited bandwidth): connect the GitHub repo, build command `npm run build`, output directory `build`, environment variable `NODE_VERSION=20`.
- **GitHub Pages**: build with `BASE_PATH=/<repo-name> npm run build` and publish `build/`.
