/**
 * Week-view navigation and clock state (no data fetching).
 */
import type { IsoDay, Minutes } from '$lib/domain/task';
import { addDays, startOfWeek, weekDays } from '$lib/domain/time';
import { clockNow } from '$lib/components/calendar/layout';

const CLOCK_TICK_MS = 30_000;

export class CalendarView {
	today = $state<IsoDay>(clockNow().day);
	nowMin = $state<Minutes>(clockNow().min);
	weekStart = $state<IsoDay>(startOfWeek(this.today));

	readonly days = $derived(weekDays(this.weekStart));
	readonly weekEnd = $derived(this.days[6]);
	readonly todayIndex = $derived(this.days.indexOf(this.today));

	/** Roving-tabindex position of the keyboard-active hour cell. */
	active = $state({ dayIndex: 0, hour: 9 });

	/** A day whose header status control should take focus once it renders (see `goToDay`). */
	focusRequest = $state<IsoDay | null>(null);

	constructor() {
		this.active.dayIndex = Math.max(0, this.todayIndex);
	}

	prevWeek = () => this.#showWeek(addDays(this.weekStart, -7));
	nextWeek = () => this.#showWeek(addDays(this.weekStart, 7));
	goToday = () => {
		this.#syncClock();
		this.#showWeek(startOfWeek(this.today));
		this.active.dayIndex = Math.max(0, this.todayIndex);
	};

	/** Show the week containing `day`, make it the active column and focus its status control. */
	goToDay = (day: IsoDay) => {
		this.#showWeek(startOfWeek(day));
		this.active.dayIndex = this.days.indexOf(day);
		this.focusRequest = day;
	};

	#showWeek(weekStart: IsoDay) {
		this.weekStart = weekStart;
		this.focusRequest = null;
	}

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
		const now = clockNow();
		this.today = now.day;
		this.nowMin = now.min;
	}
}
