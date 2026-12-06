import { describe, expect, it } from 'vitest';
import {
	addDays,
	formatDuration,
	formatMinutes,
	isIsoDay,
	parseTime,
	startOfWeek,
	toIsoDay,
	weekDays
} from './time';

describe('toIsoDay', () => {
	it('uses the local calendar date', () => {
		expect(toIsoDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
		expect(toIsoDay(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31');
	});
});

describe('isIsoDay', () => {
	it('accepts real days', () => {
		expect(isIsoDay('2026-02-28')).toBe(true);
		expect(isIsoDay('2024-02-29')).toBe(true);
	});
	it('rejects malformed or impossible days', () => {
		for (const s of [
			'2026-2-28',
			'2026-02-30',
			'2025-02-29',
			'2026-13-01',
			'abc',
			'',
			'2026-01-01T00:00'
		]) {
			expect(isIsoDay(s)).toBe(false);
		}
	});
});

describe('addDays', () => {
	it('crosses month and year boundaries', () => {
		expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
		expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
		expect(addDays('2026-03-08', 0)).toBe('2026-03-08');
	});
	it('is DST-safe', () => {
		expect(addDays('2026-03-07', 2)).toBe('2026-03-09');
		expect(addDays('2026-10-31', 2)).toBe('2026-11-02');
	});
});

describe('startOfWeek / weekDays', () => {
	it('returns the Sunday on or before the day', () => {
		expect(startOfWeek('2026-12-05')).toBe('2026-11-29'); // Saturday
		expect(startOfWeek('2026-11-29')).toBe('2026-11-29'); // Sunday
		expect(startOfWeek('2026-12-01')).toBe('2026-11-29');
	});
	it('lists seven consecutive days', () => {
		expect(weekDays('2026-11-29')).toEqual([
			'2026-11-29',
			'2026-11-30',
			'2026-12-01',
			'2026-12-02',
			'2026-12-03',
			'2026-12-04',
			'2026-12-05'
		]);
	});
});

describe('formatMinutes / parseTime', () => {
	it('formats minutes as HH:MM', () => {
		expect(formatMinutes(0)).toBe('00:00');
		expect(formatMinutes(570)).toBe('09:30');
		expect(formatMinutes(1440)).toBe('24:00');
	});
	it('parses HH:MM', () => {
		expect(parseTime('09:30')).toBe(570);
		expect(parseTime('9:05')).toBe(545);
		expect(parseTime('24:00')).toBe(1440);
	});
	it('round-trips', () => {
		for (const m of [0, 1, 59, 60, 725, 1439, 1440]) expect(parseTime(formatMinutes(m))).toBe(m);
	});
	it('rejects invalid times', () => {
		for (const s of ['24:01', '12:60', 'noon', '1230', '']) expect(() => parseTime(s)).toThrow();
	});
});

describe('formatDuration', () => {
	it('formats signed durations', () => {
		expect(formatDuration(30)).toBe('+30m');
		expect(formatDuration(-75)).toBe('-1h 15m');
		expect(formatDuration(60)).toBe('+1h');
		expect(formatDuration(-60)).toBe('-1h');
		expect(formatDuration(0)).toBe('0m');
	});
});
