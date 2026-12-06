<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	interface Props extends HTMLAttributes<HTMLDivElement> {
		children: Snippet;
		element?: HTMLDivElement;
	}

	let { children, class: extra = '', element = $bindable(), ...rest }: Props = $props();
</script>

<div bind:this={element} class="surface-panel {extra}" {...rest}>
	{@render children()}
</div>
