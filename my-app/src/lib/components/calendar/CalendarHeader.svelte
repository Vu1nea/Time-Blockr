<script lang="ts">
	import { overdueNotice } from '$lib/components/day/overdue';
	import Button from '$lib/components/ui/Button.svelte';
	import FigureLabel from '$lib/components/ui/FigureLabel.svelte';
	import IconButton from '$lib/components/ui/IconButton.svelte';
	import Notice from '$lib/components/ui/Notice.svelte';
	import { formatWeekRange } from '$lib/format';
	import { getAppContext } from '$lib/stores/context';

	const { calendar, tasks, days } = getAppContext();

	/** The store whose error is shown (task errors first); dismissing clears that store's error. */
	const failing = $derived([tasks, days].find((store) => store.error !== null));
	const overdue = $derived(overdueNotice(days.overdue));
</script>

<header class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
	<div class="flex min-w-0 items-baseline gap-4">
		<h1 class="font-medium tracking-tight text-body text-heading">Time Blockr</h1>
		<FigureLabel>Week</FigureLabel>
		<p class="truncate text-small text-body" aria-live="polite">
			{formatWeekRange(calendar.weekStart, calendar.weekEnd)}
		</p>
	</div>

	<div class="flex items-center gap-2">
		{#if failing?.error}
			<Notice
				tone="danger"
				message={failing.error}
				dismissLabel="Dismiss error"
				ondismiss={() => failing.dismissError()}
			/>
		{:else if tasks.loading || days.loading}
			<FigureLabel class="px-2">Syncing</FigureLabel>
		{/if}
		{#if overdue}
			<Notice
				tone="attention"
				message={overdue.message}
				actionLabel={overdue.actionLabel}
				onclick={() => calendar.goToDay(overdue.target)}
			/>
		{/if}
		<Button size="sm" onclick={calendar.goToday}>Today</Button>
		<IconButton
			icon="chevron-left"
			label="Previous week"
			variant="secondary"
			onclick={calendar.prevWeek}
		/>
		<IconButton
			icon="chevron-right"
			label="Next week"
			variant="secondary"
			onclick={calendar.nextWeek}
		/>
	</div>
</header>
