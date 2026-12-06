<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import FigureLabel from '$lib/components/ui/FigureLabel.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import IconButton from '$lib/components/ui/IconButton.svelte';
	import { formatWeekRange } from '$lib/format';
	import { getAppContext } from '$lib/stores/context';

	const { calendar, tasks } = getAppContext();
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
		{#if tasks.error}
			<div
				role="status"
				class="flex h-(--control-h-sm) items-center gap-1.5 rounded-pill bg-(--wash-soft) pr-1 pl-3 text-small text-muted"
			>
				<span class="text-danger"><Icon name="alert" size="sm" /></span>
				<span class="max-w-64 truncate" title={tasks.error}>{tasks.error}</span>
				<IconButton icon="close" label="Dismiss error" onclick={() => tasks.dismissError()} />
			</div>
		{:else if tasks.loading}
			<FigureLabel class="px-2">Syncing</FigureLabel>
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
