<script lang="ts">
	import type { IsoDay } from '$lib/domain/task';
	import TaskBlock from '$lib/components/task/TaskBlock.svelte';
	import { formatDayLong } from '$lib/format';
	import { getAppContext } from '$lib/stores/context';
	import HourCell from './HourCell.svelte';
	import NowIndicator from './NowIndicator.svelte';
	import { HOURS, assignLanes, blockBox } from './layout';

	let { day, dayIndex }: { day: IsoDay; dayIndex: number } = $props();

	const { tasks, calendar } = getAppContext();

	const dayTasks = $derived(tasks.tasksOn(day));
	const lanes = $derived(assignLanes(dayTasks));
	const isToday = $derived(day === calendar.today);
</script>

<section
	aria-label={formatDayLong(day)}
	class="relative border-l border-(--edge-fine) {isToday ? 'bg-(--wash-soft)/40' : ''}"
>
	{#each HOURS as hour (hour)}
		<HourCell {day} {dayIndex} {hour} />
	{/each}

	{#if dayTasks.length}
		<ul class="pointer-events-none absolute inset-0" aria-label="Tasks on {formatDayLong(day)}">
			{#each dayTasks as task (task.id)}
				{@const lane = lanes.get(task.id) ?? { lane: 0, lanes: 1 }}
				<TaskBlock {task} box={blockBox(task.startMin, task.endMin, lane)} />
			{/each}
		</ul>
	{/if}

	{#if isToday}
		<NowIndicator nowMin={calendar.nowMin} />
	{/if}
</section>
