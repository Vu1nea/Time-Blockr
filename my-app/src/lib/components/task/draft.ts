/**
 * Form state shared by every task form (create popover, edit modal, log dialog):
 * draft construction, validation and diffing back into API payloads.
 */
import { DEFAULT_COLOR } from '$lib/color';
import type {
	CategoryColor,
	IsoDay,
	Minutes,
	NewTaskInput,
	Task,
	TaskContentPatch,
	TaskPatch
} from '$lib/domain/task';
import { planSchedule, type SchedulePlan, type ScheduleOptions } from '$lib/domain/schedule';
import { formatClock, isIsoDay, parseClock } from '$lib/domain/time';
import { MINUTES_PER_DAY } from '$lib/components/calendar/layout';

export interface TaskDraft {
	title: string;
	description: string;
	day: IsoDay;
	/** Typed clock text, e.g. "9:30 AM" (see parseClock). */
	start: string;
	/** Typed clock text; "12:00 AM" means end of day. */
	end: string;
	color: CategoryColor;
}

/** Which inputs a TaskForm shows; title is always present. */
export type DraftField = 'description' | 'day' | 'time' | 'color';
export type DraftErrors = Partial<Record<'title' | 'day' | 'start' | 'end', string>>;

export const DEFAULT_DURATION_MIN = 60;

export function emptyDraft(day: IsoDay, startMin: Minutes, title = ''): TaskDraft {
	const start = Math.min(startMin, MINUTES_PER_DAY - 15);
	return {
		title,
		description: '',
		day,
		start: formatClock(start),
		end: formatClock(Math.min(start + DEFAULT_DURATION_MIN, MINUTES_PER_DAY)),
		color: DEFAULT_COLOR
	};
}

export function draftFromTask(task: Task): TaskDraft {
	return {
		title: task.title,
		description: task.description,
		day: task.day,
		start: formatClock(task.startMin),
		end: formatClock(task.endMin),
		color: task.color
	};
}

/** Minutes for the draft's typed times (NaN where unparseable). The end reads midnight as 24:00. */
export function draftTimes(draft: Pick<TaskDraft, 'start' | 'end'>): {
	startMin: Minutes;
	endMin: Minutes;
} {
	return { startMin: parseClock(draft.start), endMin: parseClock(draft.end, { endOfDay: true }) };
}

/**
 * End text after the start moved from `previousStart` to `draft.start`, keeping the block's length
 * (9:00–10:30 with start -> 10:00 gives 11:30). Clamped to end of day. Returns `draft.end`
 * unchanged when any time is unparseable or the old block had no positive length.
 */
export function endKeepingDuration(
	draft: Pick<TaskDraft, 'start' | 'end'>,
	previousStart: string
): string {
	const { startMin, endMin } = draftTimes(draft);
	const prevStartMin = parseClock(previousStart);
	const duration = endMin - prevStartMin;
	if ([startMin, endMin, prevStartMin].some(Number.isNaN) || duration <= 0) return draft.end;
	return formatClock(Math.min(startMin + duration, MINUTES_PER_DAY));
}

export function validateDraft(draft: TaskDraft, fields: readonly DraftField[]): DraftErrors {
	const errors: DraftErrors = {};
	if (!draft.title.trim()) errors.title = 'Give the block a title';
	if (fields.includes('day') && !isIsoDay(draft.day)) errors.day = 'Pick a valid day';
	if (fields.includes('time')) {
		const { startMin: start, endMin: end } = draftTimes(draft);
		if (Number.isNaN(start)) errors.start = 'Try 9:30 AM';
		if (Number.isNaN(end)) errors.end = 'Try 10:30 AM';
		else if (!Number.isNaN(start) && end <= start) errors.end = 'End must be after start';
	}
	return errors;
}

export const isValid = (errors: DraftErrors) => Object.keys(errors).length === 0;

export function draftToNewTask(draft: TaskDraft): NewTaskInput {
	return {
		day: draft.day,
		title: draft.title.trim(),
		description: draft.description.trim(),
		color: draft.color,
		...draftTimes(draft)
	};
}

/** Content fields that differ from `task` (title, description, color, day). */
export function diffContent(task: Task, draft: TaskDraft): TaskContentPatch {
	const patch: TaskContentPatch = {};
	const title = draft.title.trim();
	const description = draft.description.trim();
	if (title !== task.title) patch.title = title;
	if (description !== task.description) patch.description = description;
	if (draft.color !== task.color) patch.color = draft.color;
	if (draft.day !== task.day) patch.day = draft.day;
	return patch;
}

/** Full patch (content + time) of what changed. */
export function diffDraft(task: Task, draft: TaskDraft): TaskPatch {
	const patch: TaskPatch = diffContent(task, draft);
	const { startMin, endMin } = draftTimes(draft);
	if (startMin !== task.startMin || endMin !== task.endMin) {
		patch.startMin = startMin;
		patch.endMin = endMin;
	}
	return patch;
}

/**
 * Preview of what saving `draft` would do to the schedule, using the same planner as the server.
 * `dayTasks` are the tasks of the draft's day (the edited task may or may not be among them).
 * Returns null when the times are unchanged or not yet valid.
 */
export function planDraftSchedule(
	task: Task,
	dayTasks: readonly Task[],
	draft: TaskDraft,
	options: ScheduleOptions
): SchedulePlan | null {
	const { startMin, endMin } = draftTimes(draft);
	if (Number.isNaN(startMin) || Number.isNaN(endMin) || endMin <= startMin) return null;
	if (startMin === task.startMin && endMin === task.endMin) return null;
	const others = dayTasks.filter((t) => t.id !== task.id);
	return planSchedule([...others, task], task.id, startMin, endMin, options);
}
