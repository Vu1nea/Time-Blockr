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
import { formatMinutes, isIsoDay, parseTime } from '$lib/domain/time';
import { MINUTES_PER_DAY } from '$lib/components/calendar/layout';

export interface TaskDraft {
	title: string;
	description: string;
	day: IsoDay;
	/** "HH:MM" */
	start: string;
	/** "HH:MM" */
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
		start: formatMinutes(start),
		end: formatMinutes(Math.min(start + DEFAULT_DURATION_MIN, MINUTES_PER_DAY)),
		color: DEFAULT_COLOR
	};
}

export function draftFromTask(task: Task): TaskDraft {
	return {
		title: task.title,
		description: task.description,
		day: task.day,
		start: formatMinutes(task.startMin),
		end: formatMinutes(task.endMin),
		color: task.color
	};
}

export function validateDraft(draft: TaskDraft, fields: readonly DraftField[]): DraftErrors {
	const errors: DraftErrors = {};
	if (!draft.title.trim()) errors.title = 'Give the block a title';
	if (fields.includes('day') && !isIsoDay(draft.day)) errors.day = 'Pick a valid day';
	if (fields.includes('time')) {
		const start = parseTime(draft.start);
		const end = parseTime(draft.end);
		if (Number.isNaN(start)) errors.start = 'Use HH:MM';
		if (Number.isNaN(end)) errors.end = 'Use HH:MM';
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
		startMin: parseTime(draft.start),
		endMin: parseTime(draft.end)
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
	const startMin = parseTime(draft.start);
	const endMin = parseTime(draft.end);
	if (startMin !== task.startMin || endMin !== task.endMin) {
		patch.startMin = startMin;
		patch.endMin = endMin;
	}
	return patch;
}

export interface CascadePreview {
	/** Minutes later tasks will move (new end - old end). */
	delta: number;
	/** Number of other tasks on the task's day that would move. */
	count: number;
}

/**
 * Client-side preview of the server's cascade rule (CONTRACT.md): tasks on the same day starting at or
 * after the old end shift by `newEnd - oldEnd`. Returns null when nothing would move.
 */
export function previewCascade(
	task: Task,
	sameDayTasks: readonly Task[],
	newEndMin: Minutes
): CascadePreview | null {
	if (Number.isNaN(newEndMin)) return null;
	const delta = newEndMin - task.endMin;
	if (delta === 0) return null;
	const count = sameDayTasks.filter(
		(t) => t.id !== task.id && t.day === task.day && t.startMin >= task.endMin
	).length;
	return count > 0 ? { delta, count } : null;
}
