<script lang="ts">
	import { createApiClient } from '$lib/api/client';
	import CalendarHeader from '$lib/components/calendar/CalendarHeader.svelte';
	import WeekGrid from '$lib/components/calendar/WeekGrid.svelte';
	import DayDialogs from '$lib/components/day/DayDialogs.svelte';
	import TaskDialogs from '$lib/components/task/TaskDialogs.svelte';
	import { CalendarView } from '$lib/stores/calendar.svelte';
	import { setAppContext } from '$lib/stores/context';
	import { DayStore } from '$lib/stores/days.svelte';
	import { DialogState } from '$lib/stores/dialogs.svelte';
	import { TaskStore } from '$lib/stores/tasks.svelte';

	const api = createApiClient();
	const calendar = new CalendarView();
	const { tasks, days } = setAppContext({
		tasks: new TaskStore(api),
		days: new DayStore(api, () => calendar.today),
		calendar,
		dialogs: new DialogState()
	});

	// Any task change can complete/reopen a day or change what is overdue.
	$effect(() => tasks.onMutate((affected) => days.refresh(affected)));
	$effect(() => calendar.startClock());
	$effect(() => {
		tasks.load(calendar.weekStart, calendar.weekEnd);
		days.load(calendar.weekStart, calendar.weekEnd);
	});
	// Re-runs when the local day rolls over.
	$effect(() => {
		days.refreshOverdue();
	});
</script>

<main
	class="mx-auto flex h-dvh max-w-shell flex-col gap-4 px-4 py-4 sm:px-(--shell-pad-x-sm) lg:px-(--shell-pad-x)"
>
	<CalendarHeader />
	<WeekGrid />
</main>

<TaskDialogs />
<DayDialogs />
