<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import type { IconName } from '$lib/icons';
	import Icon from './Icon.svelte';
	import { iconButtonClass, type IconButtonSize, type ButtonVariant } from './button-styles';

	interface Props extends HTMLButtonAttributes {
		icon: IconName;
		/** Required accessible name; also used as the tooltip. */
		label: string;
		variant?: ButtonVariant;
		size?: IconButtonSize;
	}

	let {
		icon,
		label,
		variant = 'ghost',
		size = 'sm',
		type = 'button',
		class: extra = '',
		...rest
	}: Props = $props();
</script>

<button
	{type}
	aria-label={label}
	title={label}
	class={iconButtonClass(variant, size, String(extra ?? ''))}
	{...rest}
>
	<Icon name={icon} size={size === 'md' ? 'md' : 'sm'} />
</button>
