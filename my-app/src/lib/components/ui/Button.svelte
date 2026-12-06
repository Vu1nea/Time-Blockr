<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { buttonClass, type ButtonSize, type ButtonVariant } from './button-styles';

	interface Props extends HTMLButtonAttributes {
		variant?: ButtonVariant;
		size?: ButtonSize;
		children: Snippet;
	}

	let {
		variant = 'secondary',
		size = 'md',
		type = 'button',
		class: extra = '',
		children,
		...rest
	}: Props = $props();
</script>

<button {type} class={buttonClass(variant, size, String(extra ?? ''))} {...rest}>
	{@render children()}
</button>
