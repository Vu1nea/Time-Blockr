<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fade } from 'svelte/transition';
	import { focusTrap } from '$lib/actions/focus-trap';
	import { placeBeside } from './placement';

	let {
		anchor,
		onclose,
		label,
		borderless = false,
		children
	}: {
		/** Hide the panel's outline. */
		borderless?: boolean;
		/** Element the popover is anchored to. */
		anchor: HTMLElement;
		onclose: () => void;
		/** Accessible name for the dialog. */
		label: string;
		children: Snippet;
	} = $props();

	let element = $state<HTMLDivElement>();
	let position = $state({ top: 0, left: 0 });

	function reposition() {
		if (!element) return;
		const gap = parseFloat(getComputedStyle(element).getPropertyValue('--overlay-gap')) || 8;
		position = placeBeside(
			anchor.getBoundingClientRect(),
			{ width: element.offsetWidth, height: element.offsetHeight },
			{ width: window.innerWidth, height: window.innerHeight },
			gap
		);
	}

	$effect(() => {
		reposition();
		const ro = new ResizeObserver(reposition);
		if (element) ro.observe(element);
		return () => ro.disconnect();
	});

	function onWindowPointerDown(e: PointerEvent) {
		const target = e.target as Node;
		if (element?.contains(target) || anchor.contains(target)) return;
		onclose();
	}
</script>

<svelte:window onpointerdown={onWindowPointerDown} onresize={reposition} />

<div
	bind:this={element}
	role="dialog"
	aria-modal="true"
	aria-label={label}
	tabindex="-1"
	use:focusTrap={{ onescape: onclose }}
	transition:fade={{ duration: 100 }}
	class="fixed z-(--z-popover) w-(--popover-width) max-w-[calc(100vw-1rem)] surface-panel p-4 shadow-(--shadow-overlay) {borderless ? 'border-transparent' : ''}"
	style:top="{position.top}px"
	style:left="{position.left}px"
>
	{@render children()}
</div>
