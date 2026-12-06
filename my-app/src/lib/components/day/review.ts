/**
 * View model for the Day Review modal: summary counts and one planned-vs-actual row per task.
 * Pure: formatting and wording only; the comparison itself is `reviewDay` in domain/day.ts.
 */
import type { ReviewKind, ReviewRow } from '$lib/domain/day';
import type { CategoryColor } from '$lib/domain/task';
import { formatDuration } from '$lib/domain/time';
import { formatDayShort, formatTimeRange } from '$lib/format';
import type { BadgeTone } from '$lib/components/ui/badge';

export const REVIEW_KINDS: readonly { kind: ReviewKind; label: string; tone: BadgeTone }[] = [
	{ kind: 'on-plan', label: 'On plan', tone: 'positive' },
	{ kind: 'changed', label: 'Changed', tone: 'attention' },
	{ kind: 'moved-out', label: 'Moved', tone: 'info' },
	{ kind: 'dropped', label: 'Dropped', tone: 'danger' },
	{ kind: 'added', label: 'Added', tone: 'neutral' }
];

const KIND = new Map(REVIEW_KINDS.map((k) => [k.kind, k]));

export interface ReviewCount {
	kind: ReviewKind;
	label: string;
	count: number;
}

/** Count of rows per kind, every kind present, in display order. */
export function reviewSummary(rows: readonly ReviewRow[]): ReviewCount[] {
	return REVIEW_KINDS.map(({ kind, label }) => ({
		kind,
		label: label.toLowerCase(),
		count: rows.filter((r) => r.kind === kind).length
	}));
}

export interface ReviewCell {
	title: string;
	color: CategoryColor;
	range: string;
	/** Title as planned, when it was renamed (shown struck through before the new one). */
	previousTitle?: string;
	/** Time shift against the plan: "+30m", or "ends -15m" when only the end moved. */
	delta?: string;
	/** Extra context, e.g. "Moved to Dec 7". */
	note?: string;
}

export interface ReviewRowView {
	key: number;
	kind: ReviewKind;
	badge: { label: string; tone: BadgeTone };
	/** null: the task was not in the plan. */
	planned: ReviewCell | null;
	/** null: the task was deleted. */
	actual: ReviewCell | null;
	/** Whether the task is logged; null when it no longer exists. */
	logged: boolean | null;
	/** Text shown in place of a missing cell. */
	emptyPlanned: string;
	emptyActual: string;
}

function timeDelta(row: ReviewRow): string | undefined {
	const { planned, actual } = row;
	if (!planned || !actual || !row.changes.includes('time')) return undefined;
	const start = actual.startMin - planned.startMin;
	return start !== 0
		? formatDuration(start)
		: `ends ${formatDuration(actual.endMin - planned.endMin)}`;
}

export function reviewRowView(row: ReviewRow): ReviewRowView {
	const { planned, actual } = row;
	const kind = KIND.get(row.kind)!;
	return {
		key: row.taskId,
		kind: row.kind,
		badge: { label: kind.label, tone: kind.tone },
		planned: planned && {
			title: planned.title,
			color: planned.color,
			range: formatTimeRange(planned.startMin, planned.endMin)
		},
		actual: actual && {
			title: actual.title,
			color: actual.color,
			range: formatTimeRange(actual.startMin, actual.endMin),
			previousTitle: planned && row.changes.includes('title') ? planned.title : undefined,
			delta: timeDelta(row),
			note: row.kind === 'moved-out' ? `Moved to ${formatDayShort(actual.day)}` : undefined
		},
		logged: actual ? actual.loggedAt !== null : null,
		emptyPlanned: 'Not in plan',
		emptyActual: 'Deleted'
	};
}
