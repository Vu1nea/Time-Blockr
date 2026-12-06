/**
 * Pure date/time helpers shared by client and server.
 * Days are local calendar days (`YYYY-MM-DD`); times are minutes since local midnight.
 */
import type { IsoDay, Minutes } from './task';

const ISO_DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^(\d{1,2}):(\d{2})$/;

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** Parse an IsoDay into a UTC Date (date arithmetic only; avoids DST drift). */
function toUtcDate(day: IsoDay): Date {
	const m = ISO_DAY_RE.exec(day);
	if (!m) throw new Error(`Invalid IsoDay: ${day}`);
	return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
}

function fromUtcDate(d: Date): IsoDay {
	return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

/** Local calendar day of `d`. */
export function toIsoDay(d: Date): IsoDay {
	return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** `day` shifted by `n` calendar days (n may be negative). */
export function addDays(day: IsoDay, n: number): IsoDay {
	const d = toUtcDate(day);
	d.setUTCDate(d.getUTCDate() + n);
	return fromUtcDate(d);
}

/** Sunday on or before `day`. */
export function startOfWeek(day: IsoDay): IsoDay {
	return addDays(day, -toUtcDate(day).getUTCDay());
}

/** The 7 consecutive days beginning at `startDay`. */
export function weekDays(startDay: IsoDay): IsoDay[] {
	return Array.from({ length: 7 }, (_, i) => addDays(startDay, i));
}

/** 570 -> "09:30". 1440 -> "24:00". */
export function formatMinutes(min: Minutes): string {
	const m = Math.max(0, Math.round(min));
	return `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
}

/** "09:30" -> 570. Returns NaN for malformed or out-of-range input (valid: 00:00..24:00). */
export function parseTime(hhmm: string): Minutes {
	const m = TIME_RE.exec(hhmm.trim());
	if (!m) return NaN;
	const h = Number(m[1]);
	const min = Number(m[2]);
	if (min > 59 || h > 24 || (h === 24 && min !== 0)) return NaN;
	return h * 60 + min;
}

/** Signed duration: 30 -> "+30m", -75 -> "-1h 15m", 60 -> "+1h", 0 -> "0m". */
export function formatDuration(deltaMin: number): string {
	if (deltaMin === 0) return '0m';
	const sign = deltaMin > 0 ? '+' : '-';
	const abs = Math.abs(Math.round(deltaMin));
	const h = Math.floor(abs / 60);
	const m = abs % 60;
	const parts: string[] = [];
	if (h) parts.push(`${h}h`);
	if (m) parts.push(`${m}m`);
	return sign + parts.join(' ');
}

/** True for a real calendar date in `YYYY-MM-DD` form. */
export function isIsoDay(s: string): boolean {
	const m = ISO_DAY_RE.exec(s);
	if (!m) return false;
	const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
	return fromUtcDate(d) === s;
}
