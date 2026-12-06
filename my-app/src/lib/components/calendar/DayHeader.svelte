<script lang="ts">
	import DayStatusControl from '$lib/components/day/DayStatusControl.svelte';
	import FigureLabel from '$lib/components/ui/FigureLabel.svelte';
	import type { IsoDay } from '$lib/domain/task';
	import { formatDayHeader } from '$lib/format';
	import { getAppContext } from '$lib/stores/context';

	/** Sticky column header: "SUN 6" plus the day's status control on the right. */
	let { day }: { day: IsoDay } = $props();

	const { calendar } = getAppContext();

	const head = $derived(formatDayHeader(day));
	const isToday = $derived(day === calendar.today);
</script>

<div
	class="group flex min-w-0 items-center gap-2 overflow-hidden border-l border-(--edge-fine) px-3"
>
	<FigureLabel class={isToday ? 'text-heading' : ''}>{head.weekday}</FigureLabel>
	<span
		class="grid h-6 min-w-6 place-items-center rounded-pill px-1.5 text-small font-medium tabular-nums
			{isToday ? 'bg-button text-canvas' : 'text-body'}"
		aria-current={isToday ? 'date' : undefined}>{head.date}</span
	>
	<DayStatusControl {day} />
</div>
