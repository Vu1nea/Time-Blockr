import { describe, expect, it } from 'vitest';
import {
	addDays,
	formatClock,
	formatDuration,
	formatMinutes,
	parseClock,
	isIsoDay,
	parseTime,
	startOfWeek,
	toIsoDay,
	weekDays
} from './time';

describe('toIsoDay', () => {
	it('uses the local calendar date', () => {
		expect(toIsoDay(new Date(2026, 11, 6, 23, 59))).toBe('2026-12-06');
		expect(toIsoDay(new Date(2026, 0, 1, 0, 0))).toBe('2026-01-01');
	});
});

describe('addDays', () => {
	it('crosses month and year boundaries', () => {
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
		expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
		expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
		expect(addDays('2026-12-06', 0)).toBe('2026-12-06');
	});
	it('is stable across DST transitions', () => {
		expect(addDays('2026-03-07', 1)).toBe('2026-03-08');
		expect(addDays('2026-03-08', 1)).toBe('2026-03-09');
		expect(addDays('2026-10-31', 2)).toBe('2026-11-02');
	});
});

describe('startOfWeek', () => {
	it('returns the Sunday on or before the day', () => {
		expect(startOfWeek('2026-12-06')).toBe('2026-12-06'); // Sunday
		expect(startOfWeek('2026-12-12')).toBe('2026-12-06'); // Saturday
		expect(startOfWeek('2026-12-09')).toBe('2026-12-06');
		expect(startOfWeek('2027-01-01')).toBe('2026-12-27');
	});
});

describe('weekDays', () => {
	it('returns 7 consecutive days', () => {
		expect(weekDays('2026-12-27')).toEqual([
			'2026-12-27',
			'2026-12-28',
			'2026-12-29',
			'2026-12-30',
			'2026-12-31',
			'2027-01-01',
			'2027-01-02'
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
		expect(parseTime('00:00')).toBe(0);
	});
	it('rejects malformed input', () => {
		for (const bad of ['', '9', '09:60', '25:00', '24:01', 'ab:cd', '09:5']) {
			expect(parseTime(bad)).toBeNaN();
		}
	});
	it('round-trips', () => {
		for (let m = 0; m <= 1440; m += 15) expect(parseTime(formatMinutes(m))).toBe(m);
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

describe('isIsoDay', () => {
	it('accepts real dates only', () => {
		expect(isIsoDay('2026-12-06')).toBe(true);
		expect(isIsoDay('2028-02-29')).toBe(true);
		expect(isIsoDay('2026-02-29')).toBe(false);
		expect(isIsoDay('2026-13-01')).toBe(false);
		expect(isIsoDay('2026-1-01')).toBe(false);
		expect(isIsoDay('nope')).toBe(false);
	});
});

describe('parseClock', () => {
	it.each([
		['9', 540],
		['9a', 540],
		['9 AM', 540],
		['9:30 pm', 1290],
		['930pm', 1290],
		['9.30p.m.', 1290],
		['12am', 0],
		['12:15 AM', 15],
		['12pm', 720],
		['12:45 PM', 765],
		['21:30', 1290],
		['0:00', 0],
		['24:00', 1440]
	])('%s -> %i', (input, expected) => {
		expect(parseClock(input)).toBe(expected);
	});

	it.each(['', 'abc', '13pm', '0am', '9:60', '25:00', '24:30', '9:3'])('rejects %j', (input) => {
		expect(parseClock(input)).toBeNaN();
	});

	it('reads midnight as end of day when asked', () => {
		expect(parseClock('12:00 AM', { endOfDay: true })).toBe(1440);
		expect(parseClock('12:00 AM')).toBe(0);
	});
});

describe('formatClock', () => {
	it.each([
		[0, '12:00 AM'],
		[570, '9:30 AM'],
		[720, '12:00 PM'],
		[1290, '9:30 PM'],
		[1440, '12:00 AM']
	])('%i -> %s', (input, expected) => {
		expect(formatClock(input)).toBe(expected);
	});

	it('round-trips through parseClock', () => {
		for (let m = 0; m < 1440; m += 5) expect(parseClock(formatClock(m))).toBe(m);
	});
});
