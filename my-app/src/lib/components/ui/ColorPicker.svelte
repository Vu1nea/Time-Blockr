<script lang="ts">
	import { CATEGORY_COLORS, type CategoryColor } from '$lib/domain/task';
	import { categoryLabel, categoryVar } from '$lib/color';
	import FigureLabel from './FigureLabel.svelte';

	let {
		id,
		label = 'Color',
		value = $bindable()
	}: { id: string; label?: string; value: CategoryColor } = $props();
</script>

<fieldset class="flex flex-col gap-1.5">
	<legend class="mb-1.5"><FigureLabel>{label}</FigureLabel></legend>
	<div class="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
		{#each CATEGORY_COLORS as color (color)}
			<label
				class="relative grid size-(--swatch-size) cursor-pointer place-items-center rounded-pill
					transition-transform duration-(--dur-fast) ease-(--ease-out) hover:scale-110
					has-[:focus-visible]:outline-1 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-heading"
				style:background={categoryVar(color)}
				title={categoryLabel(color)}
			>
				<input
					type="radio"
					name="{id}-color"
					value={color}
					bind:group={value}
					class="sr-only"
					aria-label={categoryLabel(color)}
				/>
				{#if value === color}
					<span class="size-1.5 rounded-pill bg-canvas" aria-hidden="true"></span>
				{/if}
			</label>
		{/each}
	</div>
</fieldset>
