<script lang="ts">
	import type { Snippet } from 'svelte';
	import FigureLabel from './FigureLabel.svelte';

	/** Label + control + hint/error wrapper used by every input. Provides ids for aria wiring. */
	let {
		id,
		label,
		error,
		hint,
		class: extra = '',
		children
	}: {
		id: string;
		label: string;
		error?: string;
		hint?: string;
		class?: string;
		children: Snippet<[{ id: string; describedBy: string | undefined; invalid: boolean }]>;
	} = $props();

	const describedBy = $derived(error ? `${id}-error` : hint ? `${id}-hint` : undefined);
</script>

<div class="flex min-w-0 flex-col gap-1.5 {extra}">
	<label for={id}><FigureLabel>{label}</FigureLabel></label>
	{@render children({ id, describedBy, invalid: !!error })}
	{#if error}
		<p id="{id}-error" class="text-small text-danger">{error}</p>
	{:else if hint}
		<p id="{id}-hint" class="text-small text-faint">{hint}</p>
	{/if}
</div>
