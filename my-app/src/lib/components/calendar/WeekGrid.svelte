<script lang="ts">
	import { formatWeekRange } from '$lib/format';
	import { getAppContext } from '$lib/stores/context';
	import DayColumn from './DayColumn.svelte';
	import DayHeader from './DayHeader.svelte';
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
			<DayHeader {day} />
		{/each}
	</div>

	<div class="grid grid-cols-(--cal-columns)">
		<TimeGutter />
		{#each calendar.days as day, i (day)}
			<DayColumn {day} dayIndex={i} />
		{/each}
	</div>
</div>
