/**
 * Header notice for past days that still have unlogged tasks.
 */
import type { IsoDay } from '$lib/domain/task';
import { formatCount, formatDayShort } from '$lib/format';

export interface OverdueNotice {
	message: string;
	/** Accessible name of the notice button. */
	actionLabel: string;
	/** Earliest overdue day: where the notice navigates. */
	target: IsoDay;
}

/** @param days overdue days, ascending (as returned by the API). Null when there are none. */
export function overdueNotice(days: readonly IsoDay[]): OverdueNotice | null {
	if (days.length === 0) return null;
	const message = `${formatCount(days.length, 'past day needs', 'past days need')} logging`;
	return {
		message,
		actionLabel: `${message}: go to ${formatDayShort(days[0])}`,
		target: days[0]
	};
}
