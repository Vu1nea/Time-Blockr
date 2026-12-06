<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Field from './Field.svelte';

	interface Props extends Omit<HTMLInputAttributes, 'value'> {
		id: string;
		label: string;
		value: string;
		error?: string;
		hint?: string;
		input?: HTMLInputElement;
	}

	let {
		id,
		label,
		value = $bindable(),
		error,
		hint,
		input = $bindable(),
		type = 'text',
		class: extra = '',
		...rest
	}: Props = $props();
</script>

<Field {id} {label} {error} {hint} class={String(extra ?? '')}>
	{#snippet children({ describedBy, invalid })}
		<input
			bind:this={input}
			bind:value
			{id}
			{type}
			class="input-control"
			aria-invalid={invalid}
			aria-describedby={describedBy}
			{...rest}
		/>
	{/snippet}
</Field>
