<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fade, scale } from 'svelte/transition';
	import { focusTrap } from '$lib/actions/focus-trap';
	import IconButton from './IconButton.svelte';

	let {
		open,
		onclose,
		title,
		eyebrow,
		bordered = true,
		children,
		footer
	}: {
		open: boolean;
		onclose: () => void;
		/** Accessible title, rendered as the heading. */
		title: string;
		/** Optional snippet above the title (e.g. figure caption). */
		eyebrow?: Snippet;
		/** Draw the panel's outer edge (DESIGN.md instrument panel). */
		bordered?: boolean;
		children: Snippet;
		footer?: Snippet;
	} = $props();

	const uid = $props.id();
</script>

{#if open}
	<div
		class="fixed inset-0 z-(--z-modal) grid place-items-center overflow-y-auto bg-(--overlay-backdrop) p-4 backdrop-blur-[var(--overlay-blur)]"
		transition:fade={{ duration: 120 }}
		onpointerdown={(e) => e.target === e.currentTarget && onclose()}
		role="presentation"
	>
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="{uid}-title"
			tabindex="-1"
			use:focusTrap={{ onescape: onclose }}
			transition:scale={{ start: 0.98, duration: 160 }}
			class="flex max-h-[calc(100dvh-2rem)] w-full max-w-(--modal-width) flex-col surface-panel shadow-(--shadow-overlay) {bordered
				? ''
				: 'border-transparent'}"
		>
			<header
				class="flex items-start justify-between gap-4 border-b border-(--edge-fine) px-6 pt-5 pb-4"
			>
				<div class="flex min-w-0 flex-col gap-1">
					{@render eyebrow?.()}
					<h2 id="{uid}-title" class="truncate font-medium text-body text-heading">{title}</h2>
				</div>
				<IconButton icon="close" label="Close" onclick={onclose} />
			</header>
			<div class="min-h-0 flex-1 overflow-y-auto px-6 py-5">
				{@render children()}
			</div>
			{#if footer}
				<footer class="flex flex-wrap items-center gap-2 border-t border-(--edge-fine) px-6 py-4">
					{@render footer()}
				</footer>
			{/if}
		</div>
	</div>
{/if}
