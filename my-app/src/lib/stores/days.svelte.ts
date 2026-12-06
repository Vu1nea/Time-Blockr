/**
 * Reactive day-plan store: stage of each visible day and the list of past days that still need
 * logging. Reviews are read-through (fetched when shown, never cached).
 */
import { SvelteMap } from 'svelte/reactivity';
import type { ApiClient } from '$lib/api/client';
import { planningDay, type DayPlan, type DayReview, type DayStage } from '$lib/domain/day';
import type { IsoDay } from '$lib/domain/task';
import { StoreBase } from './store-base.svelte';

export class DayStore extends StoreBase {
	readonly #api: ApiClient;
	readonly #today: () => IsoDay;
	readonly #plans = new SvelteMap<IsoDay, DayPlan>();

	/** Days before today with at least one unlogged task, ascending. */
	overdue = $state<IsoDay[]>([]);

	/** @param today local "today" (e.g. `() => calendar.today`); bounds the overdue query. */
	constructor(api: ApiClient, today: () => IsoDay) {
		super();
		this.#api = api;
		this.#today = today;
	}

	/** The plan for `day`; days not loaded (or never marked ready) are planning. */
	plan(day: IsoDay): DayPlan {
		return this.#plans.get(day) ?? planningDay(day);
	}

	/** Replace the cache with plans for [from, to]. */
	load(from: IsoDay, to: IsoDay): Promise<void> {
		return this.loadLatest(
			() => this.#api.listDays(from, to),
			(plans) => {
				this.#plans.clear();
				this.#upsert(plans);
			}
		);
	}

	/** Re-read the overdue list for the current "today". */
	refreshOverdue(): Promise<IsoDay[] | null> {
		const before = this.#today();
		return this.run(async () => {
			const { days } = await this.#api.getOverdueDays(before);
			this.overdue = days;
			return days;
		});
	}

	/**
	 * Re-read the cached plans among `days` (e.g. after a task mutation) and the overdue list.
	 * Days outside the loaded range are skipped; they load with their week.
	 */
	async refresh(days: readonly IsoDay[]): Promise<void> {
		const sorted = days.filter((d) => this.#plans.has(d)).sort();
		await Promise.all([
			sorted.length > 0 &&
				this.run(async () =>
					this.#upsert(await this.#api.listDays(sorted[0], sorted[sorted.length - 1]))
				),
			this.refreshOverdue()
		]);
	}

	/** Mark a day ready (snapshotting its tasks) or send it back to planning. */
	async setStage(day: IsoDay, stage: DayStage): Promise<DayPlan | null> {
		const plan = await this.run(() => this.#api.setDayStage(day, stage));
		if (plan) {
			this.#upsert([plan]);
			await this.refreshOverdue();
		}
		return plan;
	}

	/** Errors propagate to the caller's await block. */
	review(day: IsoDay): Promise<DayReview> {
		return this.#api.getDayReview(day);
	}

	#upsert(plans: readonly DayPlan[]): void {
		for (const p of plans) this.#plans.set(p.day, p);
	}
}
