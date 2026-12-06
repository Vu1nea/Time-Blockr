<script lang="ts">
	let {
		id,
		label,
		description,
		checked = $bindable(false)
	}: { id: string; label: string; description?: string; checked?: boolean } = $props();
</script>

<div class="flex items-center justify-between gap-4">
	<div class="flex flex-col">
		<label id="{id}-label" for={id} class="text-small font-medium text-heading">{label}</label>
		{#if description}
			<span id="{id}-desc" class="text-small text-muted">{description}</span>
		{/if}
	</div>
	<button
		{id}
		type="button"
		role="switch"
		aria-labelledby="{id}-label"
		aria-checked={checked}
		aria-describedby={description ? `${id}-desc` : undefined}
		onclick={() => (checked = !checked)}
		class="relative h-(--toggle-h) w-(--toggle-w) shrink-0 rounded-pill border border-(--edge-raised)
			transition-colors duration-(--dur-base) ease-(--ease-out)
			{checked ? 'bg-button' : 'bg-(--wash-soft)'}"
	>
		<span
			aria-hidden="true"
			class="absolute top-1/2 left-0.5 size-3 -translate-y-1/2 rounded-pill transition-transform duration-(--dur-base) ease-(--ease-out)
				{checked ? 'translate-x-[calc(var(--toggle-w)-var(--toggle-h))] bg-canvas' : 'bg-muted'}"
		></span>
	</button>
</div>
