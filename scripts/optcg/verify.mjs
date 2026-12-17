// Checks src/lib/games/optcg/cards.json:
//  1. every card's image file exists
//  2. every color combo the game allows has at least one leader
//  3. cross-checks IDs, names and colors against the community API (optcgapi.com)
// Usage: npm run verify:optcg
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const cards = JSON.parse(await fs.readFile(path.join(ROOT, 'src/lib/games/optcg/cards.json'), 'utf8'));
const IMG_DIR = path.join(ROOT, 'static/cards/optcg');
const COLORS = ['Red', 'Green', 'Blue', 'Purple', 'Black', 'Yellow'];
let problems = 0;

// 1. images
const missingImages = [];
for (const c of cards) {
	for (const img of [c.image, ...c.alts.map((a) => a.image)]) {
		try { await fs.access(path.join(IMG_DIR, img)); } catch { missingImages.push(img); }
	}
}
console.log(`Images: ${missingImages.length ? 'MISSING ' + missingImages.join(', ') : 'all present'}`);
problems += missingImages.length;

// 2. counts per combo
const key = (colors) => [...colors].sort((a, b) => COLORS.indexOf(a) - COLORS.indexOf(b)).join('/');
const counts = new Map();
for (const c of cards) {
	for (const col of c.colors) if (!COLORS.includes(col)) { console.log(`UNKNOWN COLOR ${c.id}: ${col}`); problems++; }
	counts.set(key(c.colors), (counts.get(key(c.colors)) ?? 0) + 1);
}
const combos = [...COLORS.map((c) => [c]), ...COLORS.flatMap((a, i) => COLORS.slice(i + 1).map((b) => [a, b]))];
console.log(`\nLeaders per combo (${cards.length} leaders total):`);
for (const combo of combos) {
	const n = counts.get(key(combo)) ?? 0;
	if (!n) problems++;
	console.log(`  ${key(combo).padEnd(14)} ${String(n).padStart(3)}${n ? '' : '  <-- NONE'}`);
}

// 3. community API cross-check
try {
	const get = async (u) => (await fetch(u)).json();
	const api = (await Promise.all(['allSetCards', 'allSTCards'].map((e) => get(`https://optcgapi.com/api/${e}/`))))
		.flat()
		.filter((c) => c.card_type === 'Leader');
	const apiById = new Map();
	for (const c of api) if (!apiById.has(c.card_set_id) || !c.card_image_id.includes('_')) apiById.set(c.card_set_id, c);
	// The API appends disambiguators such as "(061)", "- OP14-001" or "(Parallel)" to names.
	const nm = (s) => s.replace(/\s*(\([^)]*\)|- [A-Z]+\d*-\d+)/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
	const apiColors = (c) => key(c.card_color.split(/[ /]+/));
	const diffs = [];
	for (const c of cards) {
		const a = apiById.get(c.id);
		if (!a) diffs.push(`${c.id} ${c.name}: not in community API`);
		else {
			if (apiColors(a) !== key(c.colors)) diffs.push(`${c.id} ${c.name}: colors official=${key(c.colors)} api=${apiColors(a)}`);
			if (nm(a.card_name) !== nm(c.name)) diffs.push(`${c.id}: name official="${c.name}" api="${a.card_name}"`);
		}
	}
	for (const id of apiById.keys()) if (!cards.some((c) => c.id === id)) diffs.push(`${id}: in community API but not official list`);
	console.log(`\nCommunity API cross-check: ${diffs.length ? diffs.length + ' differences (official list wins; review below)' : 'no differences'}`);
	for (const d of diffs) console.log('  ' + d);
} catch (e) {
	console.log(`\nCommunity API cross-check skipped: ${e.message}`);
}

if (problems) {
	console.log(`\n${problems} problem(s) found`);
	process.exitCode = 1;
}
