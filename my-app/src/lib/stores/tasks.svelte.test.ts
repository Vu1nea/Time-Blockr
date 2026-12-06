import { describe, expect, it, vi } from 'vitest';
import type { ApiClient } from '$lib/api/client';
import type { Task } from '$lib/domain/task';
import { TaskStore } from './tasks.svelte';

const task = (id: number, day: string, startMin: number, endMin: number): Task => ({
	id,
	day,
	title: `t${id}`,
	description: '',
	color: 'blue',
	startMin,
	endMin,
	loggedAt: null,
	createdAt: '',
	updatedAt: ''
});

function fakeApi(overrides: Partial<ApiClient> = {}): ApiClient {
	return {
		listTasks: vi.fn(async () => []),
		createTask: vi.fn(),
		updateTask: vi.fn(),
		deleteTask: vi.fn(async () => ({ ok: true as const })),
		logTask: vi.fn(),
		getHistory: vi.fn(),
		...overrides
	} as ApiClient;
}

describe('TaskStore', () => {
	it('loads and groups tasks by day sorted by start', async () => {
		const store = new TaskStore(
			fakeApi({
				listTasks: vi.fn(async () => [
					task(2, 'a', 600, 660),
					task(1, 'a', 60, 120),
					task(3, 'b', 0, 30)
				])
			})
		);
		await store.load('a', 'b');
		expect(store.tasksOn('a').map((t) => t.id)).toEqual([1, 2]);
		expect(store.tasksOn('b').map((t) => t.id)).toEqual([3]);
		expect(store.error).toBeNull();
	});

	it('upserts every affected task after an update', async () => {
		const store = new TaskStore(
			fakeApi({
				updateTask: vi.fn(async () => ({
					task: task(1, 'a', 60, 150),
					affected: [task(2, 'a', 630, 690)]
				}))
			})
		);
		store.upsertMany([task(1, 'a', 60, 120), task(2, 'a', 600, 660)]);
		await store.update(1, { startMin: 60, endMin: 150 });
		expect(store.get(1)?.endMin).toBe(150);
		expect(store.get(2)?.startMin).toBe(630);
	});

	it('records errors instead of throwing', async () => {
		const store = new TaskStore(
			fakeApi({
				listTasks: vi.fn(async () => {
					throw new Error('Request failed (404)');
				})
			})
		);
		await store.load('a', 'b');
		expect(store.error).toBe('Request failed (404)');
		expect(store.loading).toBe(false);
	});

	it('removes deleted tasks', async () => {
		const store = new TaskStore(fakeApi());
		store.upsertMany([task(1, 'a', 0, 60)]);
		await store.remove(1);
		expect(store.get(1)).toBeUndefined();
	});

	it('notifies mutation listeners with the days before and after', async () => {
		const store = new TaskStore(
			fakeApi({
				updateTask: vi.fn(async () => ({
					task: task(1, 'b', 60, 120),
					affected: [task(2, 'c', 0, 30)]
				}))
			})
		);
		store.upsertMany([task(1, 'a', 60, 120), task(2, 'c', 0, 30)]);
		const listener = vi.fn();
		const off = store.onMutate(listener);
		await store.update(1, { day: 'b' });
		expect(listener).toHaveBeenCalledWith(['a', 'b', 'c']);
		await store.remove(1);
		expect(listener).toHaveBeenLastCalledWith(['b']);
		off();
		await store.remove(2);
		expect(listener).toHaveBeenCalledTimes(2);
	});

	it('does not notify listeners when a mutation fails', async () => {
		const store = new TaskStore(
			fakeApi({
				createTask: vi.fn(async () => {
					throw new Error('nope');
				})
			})
		);
		const listener = vi.fn();
		store.onMutate(listener);
		expect(await store.create({} as never)).toBeNull();
		expect(store.error).toBe('nope');
		expect(listener).not.toHaveBeenCalled();
	});
});
