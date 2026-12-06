<script lang="ts">
	import { createApiClient } from '$lib/api/client';
	import CalendarHeader from '$lib/components/calendar/CalendarHeader.svelte';
	import WeekGrid from '$lib/components/calendar/WeekGrid.svelte';
	import TaskDialogs from '$lib/components/task/TaskDialogs.svelte';
	import { CalendarView } from '$lib/stores/calendar.svelte';
	import { setAppContext } from '$lib/stores/context';
	import { DialogState } from '$lib/stores/dialogs.svelte';
	import { TaskStore } from '$lib/stores/tasks.svelte';

	const { tasks, calendar } = setAppContext({
		tasks: new TaskStore(createApiClient()),
		calendar: new CalendarView(),
		dialogs: new DialogState()
	});

	$effect(() => calendar.startClock());
	$effect(() => {
		tasks.load(calendar.weekStart, calendar.weekEnd);
	});
</script>

<main
	class="mx-auto flex h-dvh max-w-shell flex-col gap-4 px-4 py-4 sm:px-(--shell-pad-x-sm) lg:px-(--shell-pad-x)"
>
	<CalendarHeader />
	<WeekGrid />
</main>

<TaskDialogs />
