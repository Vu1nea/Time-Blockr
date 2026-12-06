/**
 * Week-view navigation and clock state (no data fetching).
 */
import type { IsoDay, Minutes } from '$lib/domain/task';
import { addDays, startOfWeek, toIsoDay, weekDays } from '$lib/domain/time';
import { minutesOfDay } from '$lib/components/calendar/layout';

const CLOCK_TICK_MS = 30_000;

export class CalendarView {
	today = $state<IsoDay>(toIsoDay(new Date()));
	nowMin = $state<Minutes>(minutesOfDay(new Date()));
	weekStart = $state<IsoDay>(startOfWeek(toIsoDay(new Date())));

	readonly days = $derived(weekDays(this.weekStart));
	readonly weekEnd = $derived(this.days[6]);
	readonly todayIndex = $derived(this.days.indexOf(this.today));

	/** Roving-tabindex position of the keyboard-active hour cell. */
	active = $state({ dayIndex: 0, hour: 9 });

	constructor() {
		this.active.dayIndex = Math.max(0, this.todayIndex);
	}

	prevWeek = () => (this.weekStart = addDays(this.weekStart, -7));
	nextWeek = () => (this.weekStart = addDays(this.weekStart, 7));
	goToday = () => {
		this.#syncClock();
		this.weekStart = startOfWeek(this.today);
		this.active.dayIndex = Math.max(0, this.todayIndex);
	};

	/** Move the active cell; returns the new position (clamped to the visible week). */
	moveActive(dDay: number, dHour: number) {
		this.active = {
			dayIndex: Math.max(0, Math.min(6, this.active.dayIndex + dDay)),
			hour: Math.max(0, Math.min(23, this.active.hour + dHour))
		};
		return this.active;
	}

	/** Start ticking the clock (browser only). Returns a cleanup function for $effect. */
	startClock(): () => void {
		this.#syncClock();
		const id = setInterval(() => this.#syncClock(), CLOCK_TICK_MS);
		return () => clearInterval(id);
	}

	#syncClock() {
		const now = new Date();
		this.today = toIsoDay(now);
		this.nowMin = minutesOfDay(now);
	}
}
