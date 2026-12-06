/**
 * Pure date/time helpers shared by server and client. No runtime dependencies.
 * Days are local calendar days in `YYYY-MM-DD` form; times are minutes since local midnight.
 */
import type { IsoDay, Minutes } from './task';

const ISO_DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const HHMM_RE = /^(\d{1,2}):(\d{2})$/;

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** Parse an IsoDay into a local-time Date at midnight. */
function fromIsoDay(day: IsoDay): Date {
	const m = ISO_DAY_RE.exec(day);
	if (!m) throw new RangeError(`Invalid ISO day: ${day}`);
	return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** Local calendar date of `d` as `YYYY-MM-DD`. */
export function toIsoDay(d: Date): IsoDay {
	return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** True when `s` is a real calendar day in `YYYY-MM-DD` form. */
export function isIsoDay(s: string): boolean {
	const m = ISO_DAY_RE.exec(s);
	if (!m) return false;
	const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
	return toIsoDay(d) === s;
}

/** `day` shifted by `n` calendar days (n may be negative). DST-safe. */
export function addDays(day: IsoDay, n: number): IsoDay {
	const d = fromIsoDay(day);
	d.setDate(d.getDate() + n);
	return toIsoDay(d);
}

/** Sunday on or before `day`. */
export function startOfWeek(day: IsoDay): IsoDay {
	return addDays(day, -fromIsoDay(day).getDay());
}

/** Seven consecutive days starting at `startDay`. */
export function weekDays(startDay: IsoDay): IsoDay[] {
	return Array.from({ length: 7 }, (_, i) => addDays(startDay, i));
}

/** Minutes since midnight as `HH:MM` (e.g. 570 → "09:30", 1440 → "24:00"). */
export function formatMinutes(min: Minutes): string {
	const m = Math.round(min);
	return `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
}

/** Parse `H:MM` / `HH:MM` into minutes since midnight. Accepts 00:00..24:00. Throws on invalid input. */
export function parseTime(hhmm: string): Minutes {
	const m = HHMM_RE.exec(hhmm.trim());
	if (!m) throw new RangeError(`Invalid time: ${hhmm}`);
	const h = Number(m[1]);
	const mm = Number(m[2]);
	if (mm > 59 || h > 24 || (h === 24 && mm !== 0)) throw new RangeError(`Invalid time: ${hhmm}`);
	return h * 60 + mm;
}

/** Signed duration: 30 → "+30m", -75 → "-1h 15m", 60 → "+1h", 0 → "0m". */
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
