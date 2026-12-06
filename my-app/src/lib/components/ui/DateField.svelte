<script lang="ts">
	import Field from './Field.svelte';

	let {
		id,
		label,
		value = $bindable(),
		error,
		hint,
		disabled = false
	}: {
		id: string;
		label: string;
		value: string;
		error?: string;
		hint?: string;
		disabled?: boolean;
	} = $props();
</script>

<Field {id} {label} {error} {hint}>
	{#snippet children({ describedBy, invalid })}
		<input
			bind:value
			{id}
			{disabled}
			type="date"
			class="input-control font-mono tabular-nums"
			aria-invalid={invalid}
			aria-describedby={describedBy}
		/>
	{/snippet}
</Field>
