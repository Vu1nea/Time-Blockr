<script lang="ts">
	import { formatHour } from '$lib/format';
	import { HOURS } from './layout';
</script>

<div class="sticky left-0 z-(--z-sticky) w-(--cal-gutter-width) bg-frame" aria-hidden="true">
	{#each HOURS as hour (hour)}
		<div class="relative h-(--cal-hour-height)">
			{#if hour > 0}
				<span class="absolute -top-2 right-2 figure-caption tabular-nums">{formatHour(hour)}</span>
			{/if}
		</div>
	{/each}
</div>
