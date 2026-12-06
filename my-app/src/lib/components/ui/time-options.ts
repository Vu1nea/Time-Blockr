/**
 * Suggestion list for time inputs: 12-hour clock options on a fixed step, optionally starting
 * after another time and annotated with the span from it (end-time pickers).
 */
import type { Minutes } from '$lib/domain/task';
import { formatClock, formatDuration, parseClock } from '$lib/domain/time';
import type { ComboboxOption } from './combobox';

export const TIME_STEP_MIN = 15;
const DAY_MIN = 1440;

export interface TimeOptionsConfig {
	step?: number;
	/** When set, list only times after it, each with its span from it as a hint. */
	after?: Minutes;
}

export function timeOptions({
	step = TIME_STEP_MIN,
	after
}: TimeOptionsConfig = {}): ComboboxOption[] {
	const relative = after !== undefined && !Number.isNaN(after);
	const first = relative ? Math.floor(after / step) * step + step : 0;
	const last = relative ? DAY_MIN : DAY_MIN - step;
	const options: ComboboxOption[] = [];
	for (let m = first; m <= last; m += step) {
		const label = formatClock(m);
		options.push({
			value: label,
			label,
			hint: relative ? formatDuration(m - after).slice(1) : undefined
		});
	}
	return options;
}

/** Index of the first option at or after the typed time (last option when past all), -1 if unparseable. */
export function nearestTimeIndex(
	text: string,
	options: readonly ComboboxOption[],
	endOfDay = false
): number {
	const target = parseClock(text, { endOfDay });
	if (Number.isNaN(target) || options.length === 0) return -1;
	const i = options.findIndex((o) => parseClock(o.value, { endOfDay }) >= target);
	return i === -1 ? options.length - 1 : i;
}
