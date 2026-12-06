import { describe, expect, it } from 'vitest';
import { CalendarView } from './calendar.svelte';

describe('CalendarView.goToDay', () => {
	it('shows the week of the day, activates its column and requests focus', () => {
		const calendar = new CalendarView();
		calendar.goToDay('2026-11-04'); // a Wednesday
		expect(calendar.weekStart).toBe('2026-11-01');
		expect(calendar.active.dayIndex).toBe(3);
		expect(calendar.focusRequest).toBe('2026-11-04');
	});

	it('drops a pending focus request when the user changes week', () => {
		const calendar = new CalendarView();
		calendar.goToDay('2026-11-04');
		calendar.nextWeek();
		expect(calendar.weekStart).toBe('2026-11-08');
		expect(calendar.focusRequest).toBeNull();
	});
});
