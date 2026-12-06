import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient } from './client';

function mockFetch(status: number, body: unknown) {
	return vi.fn(
		async () =>
			new Response(body === undefined ? null : JSON.stringify(body), {
				status,
				headers: { 'content-type': 'application/json' }
			})
	);
}

describe('api client', () => {
	it('builds list query and parses JSON', async () => {
		const f = mockFetch(200, []);
		const api = createApiClient(f);
		await expect(api.listTasks('2026-12-06', '2026-12-12')).resolves.toEqual([]);
		expect(f).toHaveBeenCalledWith('/api/tasks?from=2026-12-06&to=2026-12-12', {
			method: 'GET',
			headers: undefined,
			body: undefined
		});
	});

	it('sends JSON bodies for mutations', async () => {
		const f = mockFetch(200, { task: {}, affected: [] });
		await createApiClient(f).updateTask(3, { startMin: 60, endMin: 120 });
		expect(f).toHaveBeenCalledWith('/api/tasks/3', {
			method: 'PATCH',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ startMin: 60, endMin: 120 })
		});
	});

	it('calls the day endpoints', async () => {
		const f = mockFetch(200, { days: [] });
		const api = createApiClient(f);
		await api.listDays('2026-12-06', '2026-12-12');
		await api.setDayStage('2026-12-06', 'ready');
		await api.getDayReview('2026-12-06');
		await expect(api.getOverdueDays('2026-12-06')).resolves.toEqual({ days: [] });
		const calls = f.mock.calls as unknown as [string, RequestInit][];
		expect(calls.map(([url, init]) => [init.method, url])).toEqual([
			['GET', '/api/days?from=2026-12-06&to=2026-12-12'],
			['PUT', '/api/days/2026-12-06/stage'],
			['GET', '/api/days/2026-12-06/review'],
			['GET', '/api/days/overdue?before=2026-12-06']
		]);
		expect(calls[1][1].body).toBe(JSON.stringify({ stage: 'ready' }));
	});

	it('surfaces server error messages', async () => {
		const api = createApiClient(mockFetch(400, { message: 'title required' }));
		await expect(api.createTask({} as never)).rejects.toEqual(new ApiError('title required', 400));
	});

	it('falls back to a generic message for non-JSON errors', async () => {
		const f = vi.fn(async () => new Response('not found', { status: 404 }));
		await expect(createApiClient(f).getHistory(1)).rejects.toMatchObject({
			status: 404,
			message: 'Request failed (404)'
		});
	});

	it('maps network failures to ApiError', async () => {
		const f = vi.fn(async () => {
			throw new TypeError('fetch failed');
		});
		await expect(createApiClient(f).deleteTask(1)).rejects.toMatchObject({ status: 0 });
	});
});
