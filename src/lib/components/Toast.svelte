<script lang="ts" module>
	export interface ToastData {
		message: string;
		action?: { label: string; run: () => void };
	}
</script>

<script lang="ts">
	import { fly } from 'svelte/transition';
	import Icon from './Icon.svelte';

	let { toast, onclose }: { toast: ToastData | null; onclose: () => void } = $props();

	const DURATION = 7000; // ms
	let hold = $state(false);

	$effect(() => {
		if (!toast || hold) return;
		const timer = setTimeout(onclose, DURATION);
		return () => clearTimeout(timer);
	});
</script>

<!-- The live region has to exist before its content changes to be announced. -->
<div class="region" role="status">
	{#if toast}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="toast"
			in:fly={{ y: 16, duration: 180 }}
			onpointerenter={() => (hold = true)}
			onpointerleave={() => (hold = false)}
			onfocusin={() => (hold = true)}
			onfocusout={() => (hold = false)}
		>
			<span>{toast.message}</span>
			{#if toast.action}<button class="btn action" onclick={toast.action.run}>{toast.action.label}</button>{/if}
			<button
				class="btn quiet icon"
				aria-label="Dismiss"
				onclick={() => {
					hold = false;
					onclose();
				}}><Icon name="close" /></button
			>
		</div>
	{/if}
</div>

<style>
	.region {
		position: fixed;
		z-index: 60;
		inset: auto 0 max(1rem, env(safe-area-inset-bottom));
		display: flex;
		justify-content: center;
		padding: 0 1rem;
		pointer-events: none;
	}
	.toast {
		pointer-events: auto;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		max-width: 560px;
		padding: 0.4rem 0.4rem 0.4rem 1rem;
		line-height: 1.25;
		background: var(--raised);
		border: 1px solid var(--line);
		border-radius: 10px;
		box-shadow: var(--shadow);
	}
	.action {
		background: none;
		border-color: transparent;
		color: var(--accent);
	}
	@media (max-width: 720px) {
		/* At the top, clear of the slots at the bottom of the screen. */
		.region {
			inset: max(0.4rem, env(safe-area-inset-top)) 0 auto;
			padding: 0 0.5rem;
		}
	}
</style>
