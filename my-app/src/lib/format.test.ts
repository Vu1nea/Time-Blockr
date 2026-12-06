import { describe, expect, it } from 'vitest';
import {
	formatCount,
	formatDayHeader,
	formatDayLong,
	formatDayShort,
	formatHour,
	formatTimeOn,
	formatTimeRange,
	formatWeekRange
} from './format';

describe('format', () => {
	it('formats week ranges within and across years', () => {
		expect(formatWeekRange('2026-12-06', '2026-12-12')).toBe('Dec 6 – Dec 12, 2026');
		expect(formatWeekRange('2026-12-27', '2027-01-02')).toBe('Dec 27, 2026 – Jan 2, 2027');
	});
	it('formats day headers', () => {
		expect(formatDayHeader('2026-12-06')).toEqual({ weekday: 'SUN', date: '6' });
		expect(formatDayLong('2026-12-06')).toBe('Sunday, December 6');
	});
	it('formats times', () => {
		expect(formatTimeRange(540, 630)).toBe('09:00–10:30');
		expect(formatHour(7)).toBe('07:00');
	});
	it('formats counts', () => {
		expect(formatCount(1, 'day', 'days')).toBe('1 day');
		expect(formatCount(2, 'day', 'days')).toBe('2 days');
	});
	it('formats short days', () => {
		expect(formatDayShort('2026-12-05')).toBe('Dec 5');
	});
	it('formats an instant relative to a day', () => {
		const at = new Date(2026, 11, 5, 9, 30).toISOString();
		expect(formatTimeOn(at, '2026-12-05')).toBe('09:30');
		expect(formatTimeOn(at, '2026-12-06')).toBe('Dec 5, 2026, 09:30');
		expect(formatTimeOn('nope', '2026-12-06')).toBe('nope');
	});
});
