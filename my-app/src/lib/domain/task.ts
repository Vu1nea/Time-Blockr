/**
 * Shared domain model. Imported by both server (db/services/routes) and client (UI/api client).
 * Keep this file free of runtime dependencies on either side.
 */

import type { ScheduleOptions } from './schedule';

/** ISO calendar day, `YYYY-MM-DD`. */
export type IsoDay = string;

/** Minutes since local midnight, 0..1440. */
export type Minutes = number;

export const CATEGORY_COLORS = ['slate', 'blue', 'lilac', 'lime', 'rose', 'amber', 'teal'] as const;
export type CategoryColor = (typeof CATEGORY_COLORS)[number];

export interface Task {
	id: number;
	day: IsoDay;
	title: string;
	description: string;
	color: CategoryColor;
	startMin: Minutes;
	endMin: Minutes;
	/** ISO timestamp of most recent log, null when never logged. */
	loggedAt: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface NewTaskInput {
	day: IsoDay;
	title: string;
	description?: string;
	color: CategoryColor;
	startMin: Minutes;
	endMin: Minutes;
}

/** Editable content fields (no time). */
export type TaskContentPatch = Partial<Pick<Task, 'title' | 'description' | 'color' | 'day'>>;

/** Time edit. Triggers cascade bump of later tasks on the same day. */
export interface TaskTimePatch {
	startMin: Minutes;
	endMin: Minutes;
}

export type TaskPatch = TaskContentPatch & Partial<TaskTimePatch>;

/**
 * PATCH body: the patch plus how a time change treats later tasks (see domain/schedule.ts).
 * Omitted options default to DEFAULT_SCHEDULE_OPTIONS.
 */
export type UpdateTaskInput = TaskPatch & { schedule?: Partial<ScheduleOptions> };

export interface LogTaskInput {
	/** Changes confirmed by the user in the log dialog (may be empty). */
	changes: TaskContentPatch;
	/** Shortcut: move task to the day after its current day. Overrides changes.day. */
	pushToNextDay?: boolean;
	note?: string;
}

/** What a `task_logs` row records: the task being logged, or that log being undone. */
export type LogAction = 'log' | 'unlog';

/** Row in `task_logs`: one entry each time a task is logged or unlogged. */
export interface TaskLogEntry {
	id: number;
	taskId: number;
	action: LogAction;
	/** When the action happened. */
	loggedAt: string;
	note: string;
	/** Before/after of every field changed while logging. */
	changes: Record<string, { from: unknown; to: unknown }>;
}

export type TimeChangeReason = 'edit' | 'cascade';

/** Row in `time_changes`: one entry per start/end change, separate from logs. */
export interface TimeChangeEntry {
	id: number;
	taskId: number;
	changedAt: string;
	reason: TimeChangeReason;
	/** Task whose edit caused this cascade bump; null for direct edits. */
	sourceTaskId: number | null;
	oldStartMin: Minutes;
	oldEndMin: Minutes;
	newStartMin: Minutes;
	newEndMin: Minutes;
}

export interface TaskHistory {
	logs: TaskLogEntry[];
	timeChanges: TimeChangeEntry[];
}

/** Result of any mutation: every task whose row changed (incl. cascaded ones). */
export interface MutationResult {
	task: Task;
	affected: Task[];
}
