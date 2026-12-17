<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import type { Slot } from '$lib/core/types';
	import type { SlotGroup } from '$lib/core/slots';

	let {
		groups,
		cardAspect,
		label,
		tile,
		hub
	}: {
		groups: SlotGroup[];
		cardAspect: number;
		label: string;
		tile: Snippet<[Slot]>;
		/** The center of the wheel; gets the slot that is hovered or focused. */
		hub: Snippet<[Slot | null]>;
	} = $props();

	const TILT = 3.5; // degrees
	const DEPTH = 45; // px between rings
	const MAX_CARD = 170; // px
	const MIN_CARD = 36; // px
	const MAX_STRETCH = 1.8; // width / height, so the wheel still looks like one on wide screens

	interface Point {
		x: number;
		y: number;
	}

	interface Ring extends SlotGroup {
		rx: number;
		ry: number;
		depth: number;
		points: Point[];
	}

	const SAMPLES = 180;
	const circle: Point[] = Array.from({ length: SAMPLES + 1 }, (_, i) => {
		const t = (i / SAMPLES) * 2 * Math.PI;
		return { x: Math.sin(t), y: -Math.cos(t) };
	});

	/**
	 * Points along an ellipse, clockwise from the top; `shift` is a fraction of one step.
	 * Distance is measured in card widths or heights, whichever is larger, because upright cards
	 * are clear of each other as soon as either one is at least 1.
	 */
	function ellipse(rx: number, ry: number, count: number, shift: number, w: number, h: number): Point[] {
		const lengths = [0];
		for (let i = 1; i <= SAMPLES; i++) {
			const [p, q] = [circle[i - 1], circle[i]];
			lengths.push(lengths[i - 1] + Math.max((Math.abs(q.x - p.x) * rx) / w, (Math.abs(q.y - p.y) * ry) / h));
		}
		let i = 1;
		return Array.from({ length: count }, (_, n) => {
			const target = ((n + shift) / count) * lengths[SAMPLES];
			while (i < SAMPLES && lengths[i] < target) i++;
			const f = (target - lengths[i - 1]) / (lengths[i] - lengths[i - 1]);
			const [p, q] = [circle[i - 1], circle[i]];
			return { x: (p.x + (q.x - p.x) * f) * rx, y: (p.y + (q.y - p.y) * f) * ry };
		});
	}

	const SHIFTS = [0, 0.5];
	const SCALES = Array.from({ length: 11 }, (_, i) => 0.75 - i * 0.05);

	/**
	 * Arrange cards of the given width in rings, one per group with the smallest group innermost.
	 * Returns null if they overlap, except at the minimum size.
	 */
	function arrange(card: number, width: number, height: number) {
		const small = width < 700;
		const gap = small ? 6 : 12; // between cards
		const edge = small ? 8 : 18; // free space around the wheel for the tilt and hover
		const cardH = card / cardAspect;
		const [w, h] = [card + gap, cardH + gap];
		const rx = (width - card) / 2 - edge;
		const ry = (height - cardH) / 2 - edge;
		const hub = Math.max(card * 1.3, small ? 84 : 104);
		if (rx <= 0 || ry <= 0) return null;

		const distance = (p: Point, q: Point) => Math.max(Math.abs(p.x - q.x) / w, Math.abs(p.y - q.y) / h);
		/** The smallest distance between any of the cards, where 1 is just clear. */
		const measure = (points: Point[], placed: Point[]) =>
			Math.min(
				...points.flatMap((p, i) => [
					Math.max((2 * Math.abs(p.x)) / (card + hub), (2 * Math.abs(p.y)) / (cardH + hub)),
					...points.slice(i + 1).map((q) => distance(p, q)),
					...placed.map((q) => distance(p, q))
				])
			);

		const rings: Ring[] = [];
		const placed: Point[] = [];
		let last = { rx, ry };
		let clearance = Infinity;
		// From the outside in, giving each ring the shape that leaves the most room around its cards.
		for (const [i, group] of [...groups].reverse().entries()) {
			const scales = i === 0 ? [1] : SCALES;
			let best: { ring: Ring; room: number } | undefined;
			for (const shift of i === 0 ? [0] : SHIFTS) {
				for (const x of scales) {
					for (const y of scales) {
						const shape = { rx: last.rx * x, ry: last.ry * y };
						const points = ellipse(shape.rx, shape.ry, group.slots.length, shift, w, h);
						const room = measure(points, placed);
						if (!best || room > best.room) best = { ring: { ...group, ...shape, depth: DEPTH * i, points }, room };
					}
				}
			}
			if (!best) return null;
			clearance = Math.min(clearance, best.room);
			if (clearance < 1 && card > MIN_CARD) return null;
			rings.unshift(best.ring);
			placed.push(...best.ring.points);
			last = best.ring;
		}
		return { card, hub, rings };
	}

	let width = $state(0);
	let height = $state(0);
	const wheelWidth = $derived(Math.min(width, height * MAX_STRETCH));
	/** The largest cards that fit without overlapping. */
	const layout = $derived.by(() => {
		if (!width || !height) return null;
		for (let card = MAX_CARD; card >= MIN_CARD; card -= 2) {
			const result = arrange(card, wheelWidth, height);
			if (result) return result;
		}
		return null;
	});

	let tiltX = $state(0);
	let tiltY = $state(0);
	let active = $state<Slot | null>(null);

	let frame = 0;
	let lastFrame = 0;
	let target = { x: 0, y: 0 };

	onMount(() => () => cancelAnimationFrame(frame));

	function tiltTo(x: number, y: number) {
		target = { x, y };
		if (frame) return;
		lastFrame = performance.now();
		frame = requestAnimationFrame(step);
	}

	function step(now: number) {
		const ease = 1 - Math.exp(-Math.min(Math.max(now - lastFrame, 0), 50) / 110);
		lastFrame = now;
		tiltX += (target.x - tiltX) * ease;
		tiltY += (target.y - tiltY) * ease;
		const moving = Math.abs(target.x - tiltX) + Math.abs(target.y - tiltY) > 0.002;
		frame = moving ? requestAnimationFrame(step) : 0;
	}

	function onpointermove(e: PointerEvent & { currentTarget: HTMLElement }) {
		if (e.pointerType === 'touch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const box = e.currentTarget.getBoundingClientRect();
		tiltTo(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1);
	}

	function onfocusin(e: FocusEvent, slot: Slot) {
		if ((e.target as HTMLElement).matches(':focus-visible')) active = slot;
	}
</script>

<div
	class="stage"
	role="group"
	aria-label={label}
	bind:clientWidth={width}
	bind:clientHeight={height}
	{onpointermove}
	onpointerleave={() => tiltTo(0, 0)}
>
	{#if layout}
		<div
			class="scene"
			style:--card="{layout.card}px"
			style:transform="rotateX({-tiltY * TILT}deg) rotateY({tiltX * TILT}deg)"
		>
			{#each layout.rings as ring (ring.size)}
				<div class="layer" style:transform="translateZ({ring.depth}px)">
					<div class="track" style:width="{ring.rx * 2}px" style:height="{ring.ry * 2}px"></div>
					{#each ring.slots as slot, i (slot.key)}
						{@const { x, y } = ring.points[i]}
						<div
							class="seat"
							role="presentation"
							style:transform="translate(-50%, -50%) translate({x}px, {y}px) rotate({(x / ring.rx) * 3}deg)"
							onpointerenter={() => (active = slot)}
							onpointerleave={() => (active = null)}
							onfocusin={(e) => onfocusin(e, slot)}
							onfocusout={() => (active = null)}
						>
							{@render tile(slot)}
						</div>
					{/each}
				</div>
			{/each}

			<div class="layer" style:transform="translateZ({DEPTH * layout.rings.length}px)">
				<div class="hub" style:width="{layout.hub}px" aria-hidden="true">
					{@render hub(active)}
				</div>
			</div>
		</div>
	{/if}
</div>

<style>
	.stage {
		position: absolute;
		inset: 0;
		perspective: 1500px;
	}
	/* Everything is positioned from a zero-size point at the center of the wheel. */
	.scene {
		position: absolute;
		top: 50%;
		left: 50%;
		transform-style: preserve-3d;
	}
	.layer {
		position: absolute;
		transform-style: preserve-3d;
	}
	.track {
		position: absolute;
		translate: -50% -50%;
		border: 1px solid rgb(255 255 255 / 0.1);
		border-radius: 50%;
		pointer-events: none;
	}
	.seat {
		position: absolute;
		width: var(--card);
	}
	.seat:hover,
	.seat:focus-within {
		z-index: 1;
	}
	.hub {
		position: absolute;
		translate: -50% -50%;
		aspect-ratio: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 0.5rem;
		text-align: center;
		line-height: 1.15;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 50%;
		pointer-events: none;
	}
</style>
