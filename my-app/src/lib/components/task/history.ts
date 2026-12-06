import type { Minutes, TaskHistory } from '$lib/domain/task';

export type HistoryRow =
	| {
			kind: 'time';
			key: string;
			at: string;
			label: string;
			from: [Minutes, Minutes];
			to: [Minutes, Minutes];
	  }
	| {
			kind: 'log';
			key: string;
			at: string;
			label: string;
			/** Unlog rows carry no changes and need no "without changes" placeholder. */
			unlog: boolean;
			changes: string[];
			note: string;
	  };

const show = (v: unknown) => (v === '' || v === null || v === undefined ? '—' : String(v));

/** Merge time changes and logs into one newest-first timeline. */
export function historyRows(h: TaskHistory): HistoryRow[] {
	const rows: HistoryRow[] = [
		...h.timeChanges.map((c): HistoryRow => ({
			kind: 'time',
			key: `t${c.id}`,
			at: c.changedAt,
			label: c.reason === 'cascade' ? 'Shifted' : 'Edited',
			from: [c.oldStartMin, c.oldEndMin],
			to: [c.newStartMin, c.newEndMin]
		})),
		...h.logs.map((l): HistoryRow => ({
			kind: 'log',
			key: `l${l.id}`,
			at: l.loggedAt,
			label: l.action === 'unlog' ? 'Unlogged' : 'Logged',
			unlog: l.action === 'unlog',
			changes: Object.entries(l.changes).map(
				([field, { from, to }]) => `${field}: ${show(from)} → ${show(to)}`
			),
			note: l.note
		}))
	];
	return rows.sort((a, b) => b.at.localeCompare(a.at));
}
