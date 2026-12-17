// Builds src/lib/games/optcg/cards.json and static/cards/optcg/{base,alt}/*.webp
// from Bandai's official English card list (the source of truth).
// Usage: npm run data:optcg [-- --force]   (--force re-downloads existing images)
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OFFICIAL = 'https://en.onepiece-cardgame.com';
const OUT_JSON = path.join(ROOT, 'src/lib/games/optcg/cards.json');
const IMG_DIR = path.join(ROOT, 'static/cards/optcg');
const OVERRIDES = path.join(import.meta.dirname, 'overrides.json');
// Leaders Bandai has announced but not added to the card list yet, in the same shape as the parsed prints.
const ANNOUNCED = path.join(import.meta.dirname, 'announced.json');
const FORCE = process.argv.includes('--force');
const UA = { 'User-Agent': 'Mozilla/5.0 (deckchallenge card-data script)' };

const decode = (s = '') =>
	s
		.replace(/<br\s*\/?>/g, '\n')
		.replace(/<[^>]+>/g, '')
		.replace(/&amp;/g, '&')
		.replace(/&quot;/g, '"')
		.replace(/&#0?39;|&apos;/g, "'")
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/[ \t]+/g, ' ')
		.trim();

const field = (block, cls) => {
	const m = block.match(new RegExp(`<div class="${cls}"><h3>[\\s\\S]*?</h3>([\\s\\S]*?)</div>`));
	return m ? decode(m[1]) : '';
};

async function fetchOfficialLeaders() {
	const body = new URLSearchParams({ search: 'true', series: '', 'categories[]': 'Leader' });
	const res = await fetch(`${OFFICIAL}/cardlist/`, { method: 'POST', body, headers: UA });
	if (!res.ok) throw new Error(`Official card list returned ${res.status}`);
	const html = await res.text();
	const prints = [...html.matchAll(/<dl class="modalCol" id="([^"]+)">([\s\S]*?)<\/dl>/g)].map(
		([, printId, b]) => ({
			printId,
			id: printId.split('_')[0],
			name: decode(b.match(/class="cardName">([\s\S]*?)<\/div>/)?.[1]),
			category: decode(b.match(/class="infoCol">([\s\S]*?)<\/div>/)?.[1]).split('|').pop()?.trim(),
			colors: field(b, 'color').split('/').map((c) => c.trim()).filter(Boolean),
			life: field(b, 'cost'), // the "cost" box holds Life on leader cards
			power: field(b, 'power'),
			attribute: decode(b.match(/class="attribute">[\s\S]*?<i>([^<]*)<\/i>/)?.[1]),
			types: field(b, 'feature'),
			block: field(b, 'block'),
			effect: field(b, 'text'),
			source: decode(b.match(/class="getInfo"><h3>[^<]*<\/h3>([^<]*)/)?.[1]),
			imageUrl: new URL(b.match(/data-src="([^"]+)"/)[1], `${OFFICIAL}/cardlist/`).href
		})
	);
	if (prints.length < 100) throw new Error(`Only parsed ${prints.length} leader prints; page layout may have changed`);
	return prints.filter((p) => p.category === 'LEADER');
}

/** The newest block number among a card's prints: a reprint makes older copies legal again. "X" never rotates. */
const newestBlock = (blocks) => (blocks.includes('X') ? 'X' : String(Math.max(...blocks.map(Number))));

/** The product code in square brackets at the end of a title, e.g. "OP18" or "OP15EB04". */
const productCode = (title) => title.match(/[[【]([^\]】]+)[\]】]\s*$/)?.[1].replace(/[\s-]/g, '');

/** Product code -> release date (YYYY-MM-DD), from the official product list. */
async function fetchReleaseDates() {
	const dates = new Map();
	const seen = new Set();
	for (let page = 1; page <= 100; page++) {
		const res = await fetch(`${OFFICIAL}/products/?page=${page}`, { headers: UA });
		if (!res.ok) throw new Error(`Official product list returned ${res.status}`);
		const items = [...(await res.text()).matchAll(/class="linkListColItem">([\s\S]*?)<\/a>/g)].map((m) => m[1]);
		const fresh = items.filter((item) => !seen.has(item));
		if (!fresh.length) break; // past the last page
		for (const b of fresh) {
			seen.add(b);
			const code = productCode(decode(b.match(/class="linkListColTitle">([\s\S]*?)<\/h4>/)?.[1]));
			const date = b.match(/datetime="(\d{4}-\d{2}-\d{2})"/)?.[1];
			if (code && date) dates.set(code, date);
		}
	}
	if (dates.size < 50) throw new Error(`Only found ${dates.size} release dates; page layout may have changed`);
	return dates;
}

/** Ids of the cards that are currently banned outright (not just as a pair). */
async function fetchBannedIds() {
	const res = await fetch(`${OFFICIAL}/rules/restriction/`, { headers: UA });
	if (!res.ok) throw new Error(`Official banned list returned ${res.status}`);
	const section = (await res.text()).match(/<h4>\s*Banned Cards\s*<\/h4>([\s\S]*?)<h4>/)?.[1];
	if (!section) throw new Error('Banned list not found; page layout may have changed');
	return new Set(decode(section).match(/\b(?:[A-Z]+\d+|P)-\d{3}\b/g));
}

async function saveImage(url, file) {
	try {
		await fs.access(file);
		if (!FORCE) return 'skipped';
	} catch {}
	for (let attempt = 1; ; attempt++) {
		try {
			const res = await fetch(url, { headers: UA });
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const buf = Buffer.from(await res.arrayBuffer());
			await sharp(buf).resize({ width: 600, withoutEnlargement: true }).webp({ quality: 82 }).toFile(file);
			return 'downloaded';
		} catch (e) {
			if (attempt >= 3) throw new Error(`${url}: ${e.message}`);
			await new Promise((r) => setTimeout(r, 1000 * attempt));
		}
	}
}

async function runPool(items, size, fn) {
	let i = 0;
	await Promise.all(Array.from({ length: size }, async () => { while (i < items.length) await fn(items[i++]); }));
}

const prints = await fetchOfficialLeaders();
console.log(`Parsed ${prints.length} leader prints from the official card list`);

for (const card of JSON.parse(await fs.readFile(ANNOUNCED, 'utf8'))) {
	if (prints.some((p) => p.id === card.printId)) console.log(`${card.printId} is on the official list now; remove it from announced.json`);
	else prints.push({ ...card, id: card.printId });
}

const banned = await fetchBannedIds();
console.log(`Found ${banned.size} banned cards`);
const releaseDates = await fetchReleaseDates();
console.log(`Found ${releaseDates.size} product release dates`);

const overrides = JSON.parse(await fs.readFile(OVERRIDES, 'utf8').catch(() => '{}'));
const byId = new Map();
for (const p of prints) {
	const isBase = p.printId === p.id;
	const card = byId.get(p.id);
	if (!card) {
		byId.set(p.id, { base: isBase ? p : null, prints: [p] });
	} else {
		card.prints.push(p);
		if (isBase) card.base = p;
	}
}

const cards = [...byId.values()].map(({ base, prints }) => {
	const b = base ?? prints[0];
	const altPrints = prints.filter((p) => p !== b);
	const set = b.id.split('-')[0] === 'P' ? 'Promo' : b.id.split('-')[0];
	const card = {
		id: b.id,
		name: b.name,
		colors: b.colors,
		set,
		setName: b.source
			.replace(/\[[^\]]+\]\s*$/, '')
			.replace(/^(BOOSTER PACK|STARTER DECK( EX)?|EXTRA BOOSTER|PREMIUM BOOSTER|ULTRA DECK)\s*/i, '')
			.replace(/^-|-\s*$/g, '')
			.trim(),
		// Promos are not products, so they have no date.
		released: releaseDates.get(productCode(b.source)) ?? releaseDates.get(set),
		block: newestBlock(prints.map((p) => p.block)),
		banned: banned.has(b.id) || undefined,
		effect: b.effect,
		image: `base/${b.printId}.webp`,
		alts: altPrints.map((p) => ({ id: p.printId, image: `alt/${p.printId}.webp` })),
		meta: { life: b.life, power: b.power, attribute: b.attribute, types: b.types }
	};
	return { ...card, ...(overrides[card.id] ?? {}) };
});
const noBlock = cards.filter((c) => !/^(X|\d+)$/.test(c.block)).map((c) => c.id);
if (noBlock.length) throw new Error(`No block number for ${noBlock.join(', ')}; page layout may have changed`);
const undated = cards.filter((c) => !c.released).map((c) => c.id);
if (undated.length) console.log(`No release date (sorted last): ${undated.join(', ')}`);
cards.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));

await fs.mkdir(path.join(IMG_DIR, 'base'), { recursive: true });
await fs.mkdir(path.join(IMG_DIR, 'alt'), { recursive: true });
const jobs = prints.map((p) => ({
	url: p.imageUrl,
	file: path.join(IMG_DIR, p.printId === p.id ? 'base' : 'alt', `${p.printId}.webp`)
}));
const tally = { downloaded: 0, skipped: 0, failed: 0 };
await runPool(jobs, 4, async (j) => {
	try {
		tally[await saveImage(j.url, j.file)]++;
	} catch (e) {
		tally.failed++;
		console.error('Image failed:', e.message);
	}
});

await fs.writeFile(OUT_JSON, JSON.stringify(cards, null, '\t') + '\n');
console.log(`Wrote ${cards.length} leaders (${prints.length - cards.length} alt prints) to ${path.relative(ROOT, OUT_JSON)}`);
console.log(`Images: ${tally.downloaded} downloaded, ${tally.skipped} already present, ${tally.failed} failed`);
if (tally.failed) process.exitCode = 1;
