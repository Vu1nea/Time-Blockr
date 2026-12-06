<script lang="ts">
	import type { IsoDay } from '$lib/domain/task';
	import { formatDayLong, formatHour } from '$lib/format';
	import { getAppContext } from '$lib/stores/context';
	import { MINUTES_PER_HOUR } from './layout';

	let { day, dayIndex, hour }: { day: IsoDay; dayIndex: number; hour: number } = $props();

	const { calendar, dialogs } = getAppContext();

	const isActive = $derived(calendar.active.dayIndex === dayIndex && calendar.active.hour === hour);

	const ARROWS: Record<string, [number, number]> = {
		ArrowUp: [0, -1],
		ArrowDown: [0, 1],
		ArrowLeft: [-1, 0],
		ArrowRight: [1, 0]
	};

	function open(anchor: HTMLElement, seed = '') {
		calendar.active = { dayIndex, hour };
		dialogs.openCreate({ day, startMin: hour * MINUTES_PER_HOUR, seed, anchor });
	}

	function isPrintable(e: KeyboardEvent) {
		return e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;
	}

	function onkeydown(e: KeyboardEvent) {
		const el = e.currentTarget as HTMLElement;
		const arrow = ARROWS[e.key];
		if (arrow) {
			e.preventDefault();
			const next = calendar.moveActive(arrow[0], arrow[1]);
			el.closest('[data-week-grid]')
				?.querySelector<HTMLElement>(`[data-cell="${next.dayIndex}-${next.hour}"]`)
				?.focus();
		} else if (isPrintable(e)) {
			e.preventDefault();
			open(el, e.key);
		}
	}
</script>

<button
	type="button"
	data-cell="{dayIndex}-{hour}"
	tabindex={isActive ? 0 : -1}
	aria-label="Add task {formatDayLong(day)} at {formatHour(hour)}"
	onclick={(e) => open(e.currentTarget)}
	onfocus={() => (calendar.active = { dayIndex, hour })}
	{onkeydown}
	class="block h-(--cal-hour-height) w-full border-b border-(--edge-fine) transition-colors duration-(--dur-fast)
		hover:bg-(--wash-soft) focus-visible:bg-(--wash-soft) focus-visible:outline-offset-[-1px]"
></button>
