/**
 * Reactive task store. Components read state here and call these methods; they never fetch.
 */
import { SvelteMap } from 'svelte/reactivity';
import type { ApiClient } from '$lib/api/client';
import type {
	IsoDay,
	LogTaskInput,
	NewTaskInput,
	Task,
	TaskHistory,
	UpdateTaskInput
} from '$lib/domain/task';
import { StoreBase } from './store-base.svelte';

/** Called after every successful mutation with the days whose tasks changed (before and after). */
export type TaskMutationListener = (days: IsoDay[]) => void;

export class TaskStore extends StoreBase {
	readonly #api: ApiClient;
	readonly #tasks = new SvelteMap<number, Task>();
	readonly #listeners = new Set<TaskMutationListener>();

	/** Tasks grouped by day, each list sorted by start time. */
	readonly byDay = $derived.by(() => {
		const groups: Record<IsoDay, Task[]> = {};
		for (const task of this.#tasks.values()) (groups[task.day] ??= []).push(task);
		for (const list of Object.values(groups))
			list.sort((a, b) => a.startMin - b.startMin || a.id - b.id);
		return groups;
	});

	constructor(api: ApiClient) {
		super();
		this.#api = api;
	}

	get(id: number): Task | undefined {
		return this.#tasks.get(id);
	}

	tasksOn(day: IsoDay): Task[] {
		return this.byDay[day] ?? [];
	}

	upsertMany(tasks: readonly Task[]): void {
		for (const t of tasks) this.#tasks.set(t.id, t);
	}

	/** Subscribe to successful mutations (e.g. to refresh day-level state). Returns an unsubscribe. */
	onMutate(listener: TaskMutationListener): () => void {
		this.#listeners.add(listener);
		return () => {
			this.#listeners.delete(listener);
		};
	}

	/** Replace the cache with tasks in [from, to]. Stale responses from superseded loads are ignored. */
	load(from: IsoDay, to: IsoDay): Promise<void> {
		return this.loadLatest(
			() => this.#api.listTasks(from, to),
			(tasks) => {
				this.#tasks.clear();
				this.upsertMany(tasks);
			}
		);
	}

	create(input: NewTaskInput): Promise<Task | null> {
		return this.#mutate(async () => {
			const task = await this.#api.createTask(input);
			return { task, days: this.#commit([task]) };
		});
	}

	update(id: number, input: UpdateTaskInput): Promise<Task | null> {
		return this.#mutate(async () => {
			const { task, affected } = await this.#api.updateTask(id, input);
			return { task, days: this.#commit([task, ...affected]) };
		});
	}

	remove(id: number): Promise<boolean | null> {
		return this.#mutate(async () => {
			await this.#api.deleteTask(id);
			const day = this.#tasks.get(id)?.day;
			this.#tasks.delete(id);
			return { task: true, days: day ? [day] : [] };
		});
	}

	log(id: number, input: LogTaskInput): Promise<Task | null> {
		return this.#mutate(async () => {
			const { task, affected } = await this.#api.logTask(id, input);
			return { task, days: this.#commit([task, ...affected]) };
		});
	}

	unlog(id: number): Promise<Task | null> {
		return this.#mutate(async () => {
			const { task, affected } = await this.#api.unlogTask(id);
			return { task, days: this.#commit([task, ...affected]) };
		});
	}

	/** History is read-through (not cached); errors propagate to the caller's await block. */
	history(id: number): Promise<TaskHistory> {
		return this.#api.getHistory(id);
	}

	/** Upsert tasks; returns every day they were on before or are on now. */
	#commit(tasks: readonly Task[]): IsoDay[] {
		const days = new Set<IsoDay>();
		for (const t of tasks) {
			const previous = this.#tasks.get(t.id);
			if (previous) days.add(previous.day);
			days.add(t.day);
		}
		this.upsertMany(tasks);
		return [...days];
	}

	/** Run a mutation via `run`, then tell listeners which days changed. */
	async #mutate<T>(fn: () => Promise<{ task: T; days: IsoDay[] }>): Promise<T | null> {
		const result = await this.run(fn);
		if (!result) return null;
		for (const listener of this.#listeners) listener(result.days);
		return result.task;
	}
}
