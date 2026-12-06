/**
 * Typed HTTP client for the task and day API (see ./CONTRACT.md). The only module that calls `fetch`.
 */
import type { DayPlan, DayReview, DayStage } from '$lib/domain/day';
import type {
	IsoDay,
	LogTaskInput,
	MutationResult,
	NewTaskInput,
	Task,
	TaskHistory,
	UpdateTaskInput
} from '$lib/domain/task';

export class ApiError extends Error {
	constructor(
		message: string,
		readonly status: number
	) {
		super(message);
		this.name = 'ApiError';
	}
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export function createApiClient(
	fetchFn: typeof fetch = (...args) => fetch(...args),
	base = '/api'
) {
	async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
		let res: Response;
		try {
			res = await fetchFn(`${base}${path}`, {
				method,
				headers: body === undefined ? undefined : { 'content-type': 'application/json' },
				body: body === undefined ? undefined : JSON.stringify(body)
			});
		} catch {
			throw new ApiError('Network unavailable', 0);
		}
		const data: unknown = await res.json().catch(() => undefined);
		if (!res.ok) {
			const message =
				data && typeof data === 'object' && 'message' in data && typeof data.message === 'string'
					? data.message
					: `Request failed (${res.status})`;
			throw new ApiError(message, res.status);
		}
		return data as T;
	}

	return {
		listTasks: (from: IsoDay, to: IsoDay) =>
			request<Task[]>('GET', `/tasks?${new URLSearchParams({ from, to })}`),
		createTask: (input: NewTaskInput) => request<Task>('POST', '/tasks', input),
		updateTask: (id: number, input: UpdateTaskInput) =>
			request<MutationResult>('PATCH', `/tasks/${id}`, input),
		deleteTask: (id: number) => request<{ ok: true }>('DELETE', `/tasks/${id}`),
		logTask: (id: number, input: LogTaskInput) =>
			request<MutationResult>('POST', `/tasks/${id}/log`, input),
		unlogTask: (id: number) => request<MutationResult>('DELETE', `/tasks/${id}/log`),
		getHistory: (id: number) => request<TaskHistory>('GET', `/tasks/${id}/history`),
		listDays: (from: IsoDay, to: IsoDay) =>
			request<DayPlan[]>('GET', `/days?${new URLSearchParams({ from, to })}`),
		setDayStage: (day: IsoDay, stage: DayStage) =>
			request<DayPlan>('PUT', `/days/${day}/stage`, { stage }),
		getDayReview: (day: IsoDay) => request<DayReview>('GET', `/days/${day}/review`),
		getOverdueDays: (before: IsoDay) =>
			request<{ days: IsoDay[] }>('GET', `/days/overdue?${new URLSearchParams({ before })}`)
	};
}

export type ApiClient = ReturnType<typeof createApiClient>;
