/**
 * UI-only display formatting. Fixed locale + UTC interpretation of IsoDay keeps SSR and client output identical.
 */
import type { IsoDay, Minutes } from './domain/task';
import { formatMinutes } from './domain/time';

const LOCALE = 'en-US';

function dayToDate(day: IsoDay): Date {
	const [y, m, d] = day.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, d));
}

const fmt = (opts: Intl.DateTimeFormatOptions) =>
	new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', ...opts });

const monthDay = fmt({ month: 'short', day: 'numeric' });
const monthDayYear = fmt({ month: 'short', day: 'numeric', year: 'numeric' });
const weekdayShort = fmt({ weekday: 'short' });
const longDay = fmt({ weekday: 'long', month: 'long', day: 'numeric' });

/** "Dec 6 – Dec 12, 2026"; spans years as "Dec 27, 2026 – Jan 2, 2027". */
export function formatWeekRange(first: IsoDay, last: IsoDay): string {
	const a = dayToDate(first);
	const b = dayToDate(last);
	if (a.getUTCFullYear() === b.getUTCFullYear()) {
		return `${monthDay.format(a)} – ${monthDayYear.format(b)}`;
	}
	return `${monthDayYear.format(a)} – ${monthDayYear.format(b)}`;
}

/** Column header parts: { weekday: "SUN", date: "6" }. */
export function formatDayHeader(day: IsoDay): { weekday: string; date: string } {
	const d = dayToDate(day);
	return { weekday: weekdayShort.format(d).toUpperCase(), date: String(d.getUTCDate()) };
}

/** "Sunday, December 6". */
export function formatDayLong(day: IsoDay): string {
	return longDay.format(dayToDate(day));
}

/** "09:00–10:30". */
export function formatTimeRange(startMin: Minutes, endMin: Minutes): string {
	return `${formatMinutes(startMin)}–${formatMinutes(endMin)}`;
}

/** Hour gutter label: 7 -> "07:00". */
export function formatHour(hour: number): string {
	return formatMinutes(hour * 60);
}

/** Local timestamp for history rows: "Dec 6, 2026, 09:30". */
export function formatTimestamp(iso: string): string {
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return iso;
	return new Intl.DateTimeFormat(LOCALE, {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23'
	}).format(d);
}
