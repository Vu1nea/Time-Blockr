<script lang="ts">
	import { formatHour } from '$lib/format';
	import { HOURS } from './layout';
</script>

<div class="relative w-(--cal-gutter-width)" aria-hidden="true">
	{#each HOURS as hour (hour)}
		<div class="relative h-(--cal-hour-height)">
			{#if hour > 0}
				<span class="figure-caption absolute -top-2 right-2 tabular-nums">{formatHour(hour)}</span>
			{/if}
		</div>
	{/each}
</div>
