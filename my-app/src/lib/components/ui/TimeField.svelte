<script lang="ts">
	import Field from './Field.svelte';

	/** HH:MM text input (allows 24:00, which native time inputs cannot express). */
	let {
		id,
		label,
		value = $bindable(),
		error,
		disabled = false
	}: { id: string; label: string; value: string; error?: string; disabled?: boolean } = $props();
</script>

<Field {id} {label} {error}>
	{#snippet children({ describedBy, invalid })}
		<input
			bind:value
			{id}
			{disabled}
			type="text"
			inputmode="numeric"
			autocomplete="off"
			placeholder="09:00"
			maxlength={5}
			class="input-control font-mono tabular-nums"
			aria-invalid={invalid}
			aria-describedby={describedBy}
		/>
	{/snippet}
</Field>
