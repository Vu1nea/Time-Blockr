<script lang="ts">
	import FigureLabel from '$lib/components/ui/FigureLabel.svelte';
	import { formatDayHeader, formatWeekRange } from '$lib/format';
	import { getAppContext } from '$lib/stores/context';
	import DayColumn from './DayColumn.svelte';
	import TimeGutter from './TimeGutter.svelte';
	import { minutesToPx, MINUTES_PER_HOUR } from './layout';

	const { calendar } = getAppContext();

	let scroller = $state<HTMLDivElement>();

	/** Scroll so the morning (token `--cal-scroll-to-hour`) is at the top on first render. */
	$effect(() => {
		if (!scroller) return;
		const css = getComputedStyle(scroller);
		const hourPx = parseFloat(css.getPropertyValue('--cal-hour-height'));
		const hour = parseFloat(css.getPropertyValue('--cal-scroll-to-hour'));
		// Leave a quarter hour above so the target hour's gutter label clears the sticky header.
		if (hourPx && !Number.isNaN(hour))
			scroller.scrollTop = minutesToPx(hour * MINUTES_PER_HOUR - 15, hourPx);
	});
</script>

<div
	bind:this={scroller}
	data-week-grid
	role="region"
	aria-label="Week of {formatWeekRange(calendar.weekStart, calendar.weekEnd)}"
	class="relative min-h-0 flex-1 overflow-auto overscroll-contain rounded-panel border border-(--edge-fine) bg-frame"
>
	<div
		class="sticky top-0 z-(--z-sticky-header) grid h-(--cal-header-height) grid-cols-(--cal-columns) border-b border-(--edge-fine) bg-frame/90 backdrop-blur-[var(--overlay-blur)]"
	>
		<div class="sticky left-0 z-(--z-sticky) bg-frame" aria-hidden="true"></div>
		{#each calendar.days as day (day)}
			{@const head = formatDayHeader(day)}
			{@const isToday = day === calendar.today}
			<div
				class="flex min-w-0 items-center gap-2 overflow-hidden border-l border-(--edge-fine) px-3"
			>
				<FigureLabel class={isToday ? 'text-heading' : ''}>{head.weekday}</FigureLabel>
				<span
					class="grid h-6 min-w-6 place-items-center rounded-pill px-1.5 text-small font-medium tabular-nums
						{isToday ? 'bg-button text-canvas' : 'text-body'}"
					aria-current={isToday ? 'date' : undefined}>{head.date}</span
				>
			</div>
		{/each}
	</div>

	<div class="grid grid-cols-(--cal-columns)">
		<TimeGutter />
		{#each calendar.days as day, i (day)}
			<DayColumn {day} dayIndex={i} />
		{/each}
	</div>
</div>
