<script lang="ts">
	import type { HTMLTextareaAttributes } from 'svelte/elements';
	import Field from './Field.svelte';

	interface Props extends Omit<HTMLTextareaAttributes, 'value'> {
		id: string;
		label: string;
		value: string;
		error?: string;
		hint?: string;
	}

	let {
		id,
		label,
		value = $bindable(),
		error,
		hint,
		rows = 3,
		class: extra = '',
		...rest
	}: Props = $props();

	/** Ctrl/Cmd+Enter submits the enclosing form; plain Enter inserts a newline. */
	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
			e.preventDefault();
			(e.currentTarget as HTMLTextAreaElement).form?.requestSubmit();
		}
	}
</script>

<Field {id} {label} {error} {hint} class={String(extra ?? '')}>
	{#snippet children({ describedBy, invalid })}
		<textarea
			bind:value
			{id}
			{rows}
			class="input-control resize-y py-2"
			aria-invalid={invalid}
			aria-describedby={describedBy}
			{onkeydown}
			{...rest}
		></textarea>
	{/snippet}
</Field>
