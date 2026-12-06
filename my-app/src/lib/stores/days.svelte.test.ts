import { describe, expect, it, vi } from 'vitest';
import type { ApiClient } from '$lib/api/client';
import { planningDay, type DayPlan } from '$lib/domain/day';
import { DayStore } from './days.svelte';

const ready = (day: string): DayPlan => ({
	day,
	stage: 'ready',
	readyAt: '2026-12-05T08:00:00Z',
	tasks: []
});

function fakeApi(overrides: Partial<ApiClient> = {}): ApiClient {
	return {
		listDays: vi.fn(async (from: string, to: string) =>
			from === to ? [planningDay(from)] : [planningDay(from), planningDay(to)]
		),
		setDayStage: vi.fn(async (day: string) => ready(day)),
		getDayReview: vi.fn(),
		getOverdueDays: vi.fn(async () => ({ days: ['2026-12-01'] })),
		...overrides
	} as unknown as ApiClient;
}

describe('DayStore', () => {
	it('loads plans and defaults unknown days to planning', async () => {
		const api = fakeApi({ listDays: vi.fn(async () => [ready('2026-12-06')]) });
		const store = new DayStore(api, () => '2026-12-06');
		await store.load('2026-12-06', '2026-12-12');
		expect(store.plan('2026-12-06').stage).toBe('ready');
		expect(store.plan('2026-12-07')).toEqual(planningDay('2026-12-07'));
	});

	it('queries overdue days before the local today', async () => {
		const api = fakeApi();
		let today = '2026-12-06';
		const store = new DayStore(api, () => today);
		await store.refreshOverdue();
		today = '2026-12-07';
		await store.refreshOverdue();
		expect(api.getOverdueDays).toHaveBeenNthCalledWith(1, '2026-12-06');
		expect(api.getOverdueDays).toHaveBeenNthCalledWith(2, '2026-12-07');
		expect(store.overdue).toEqual(['2026-12-01']);
	});

	it('refreshes only cached days, spanning the affected range', async () => {
		const api = fakeApi({
			listDays: vi.fn(async () => [planningDay('2026-12-06'), planningDay('2026-12-08')])
		});
		const store = new DayStore(api, () => '2026-12-06');
		await store.load('2026-12-06', '2026-12-12');
		vi.mocked(api.listDays).mockClear();
		await store.refresh(['2026-12-08', '2026-12-30', '2026-12-06']);
		expect(api.listDays).toHaveBeenCalledWith('2026-12-06', '2026-12-08');
		expect(api.getOverdueDays).toHaveBeenCalled();
	});

	it('skips the plan request when no affected day is cached', async () => {
		const api = fakeApi();
		const store = new DayStore(api, () => '2026-12-06');
		await store.refresh(['2026-12-30']);
		expect(api.listDays).not.toHaveBeenCalled();
		expect(api.getOverdueDays).toHaveBeenCalled();
	});

	it('stores the plan returned by a stage change', async () => {
		const api = fakeApi();
		const store = new DayStore(api, () => '2026-12-06');
		const plan = await store.setStage('2026-12-05', 'ready');
		expect(plan?.stage).toBe('ready');
		expect(store.plan('2026-12-05').stage).toBe('ready');
		expect(api.setDayStage).toHaveBeenCalledWith('2026-12-05', 'ready');
	});

	it('records stage errors instead of throwing', async () => {
		const api = fakeApi({
			setDayStage: vi.fn(async () => {
				throw new Error('Day has no tasks');
			})
		});
		const store = new DayStore(api, () => '2026-12-06');
		expect(await store.setStage('2026-12-05', 'ready')).toBeNull();
		expect(store.error).toBe('Day has no tasks');
		store.dismissError();
		expect(store.error).toBeNull();
	});
});
