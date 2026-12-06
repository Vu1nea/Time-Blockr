/**
 * Which single status control a day column header shows, and how it is presented.
 * Pure: the component only renders the descriptor and dispatches its action.
 */
import type { DayLogStatus, DayStage } from '$lib/domain/day';
import type { IsoDay } from '$lib/domain/task';
import type { IconName } from '$lib/icons';
import { formatCount, formatDayShort } from '$lib/format';
import type { ButtonVariant } from '$lib/components/ui/button-styles';

export type DayHeaderStatus = 'complete' | 'overdue' | 'ready' | 'mark-ready' | 'none';

/**
 * Priority: complete > overdue > ready > planning with tasks (offer "mark ready") > nothing.
 * A ready day whose tasks were all deleted still shows its marker so the plan can be reviewed/reset.
 */
export function dayHeaderStatus(log: DayLogStatus, stage: DayStage): DayHeaderStatus {
	if (log === 'complete') return 'complete';
	if (log === 'overdue') return 'overdue';
	if (stage === 'ready') return 'ready';
	return log === 'empty' ? 'none' : 'mark-ready';
}

/** What clicking the control does. */
export type DayStatusAction = 'review' | 'menu' | 'mark-ready';

export interface DayStatusControl {
	status: Exclude<DayHeaderStatus, 'none'>;
	icon: IconName;
	/** Accessible name and tooltip. */
	label: string;
	variant: ButtonVariant;
	/** Extra classes (tone / emphasis) on top of the icon-button recipe. */
	class: string;
	action: DayStatusAction;
}

/** Descriptor for the header control, or null when the day shows none. */
export function dayStatusControl(
	status: DayHeaderStatus,
	day: IsoDay,
	unlogged: number
): DayStatusControl | null {
	const d = formatDayShort(day);
	switch (status) {
		case 'complete':
			return {
				status,
				icon: 'check',
				label: `${d}: all tasks logged, view review`,
				variant: 'ghost',
				class: 'text-complete hover:text-complete',
				action: 'review'
			};
		case 'overdue':
			return {
				status,
				icon: 'warning',
				label: `${d}: ${formatCount(unlogged, 'task', 'tasks')} not logged`,
				variant: 'danger',
				class: '',
				action: 'review'
			};
		case 'ready':
			return {
				status,
				icon: 'ready',
				label: `${d}: ready, plan options`,
				variant: 'ghost',
				class: 'text-ready hover:text-ready',
				action: 'menu'
			};
		case 'mark-ready':
			return {
				status,
				icon: 'ring',
				label: `Mark ${d} ready`,
				variant: 'ghost',
				class:
					'opacity-(--opacity-hint) group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100',
				action: 'mark-ready'
			};
		case 'none':
			return null;
	}
}
