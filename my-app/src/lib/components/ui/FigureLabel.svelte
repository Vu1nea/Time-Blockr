<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		as = 'span',
		id,
		class: extra = '',
		children
	}: {
		as?: 'span' | 'p' | 'h2' | 'h3' | 'div';
		id?: string;
		class?: string;
		children: Snippet;
	} = $props();
</script>

<svelte:element this={as} {id} class="figure-caption {extra}">{@render children()}</svelte:element>
