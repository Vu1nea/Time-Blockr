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

function messageOf(err: unknown): string {
	return err instanceof Error ? err.message : 'Something went wrong';
}

export class TaskStore {
	readonly #api: ApiClient;
	readonly #tasks = new SvelteMap<number, Task>();
	#loadToken = 0;

	loading = $state(false);
	/** Last error message, shown unobtrusively; cleared by the next successful call or `dismissError`. */
	error = $state<string | null>(null);

	/** Tasks grouped by day, each list sorted by start time. */
	readonly byDay = $derived.by(() => {
		const groups: Record<IsoDay, Task[]> = {};
		for (const task of this.#tasks.values()) (groups[task.day] ??= []).push(task);
		for (const list of Object.values(groups))
			list.sort((a, b) => a.startMin - b.startMin || a.id - b.id);
		return groups;
	});

	constructor(api: ApiClient) {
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

	dismissError(): void {
		this.error = null;
	}

	/** Replace the cache with tasks in [from, to]. Stale responses from superseded loads are ignored. */
	async load(from: IsoDay, to: IsoDay): Promise<void> {
		const token = ++this.#loadToken;
		this.loading = true;
		try {
			const tasks = await this.#api.listTasks(from, to);
			if (token !== this.#loadToken) return;
			this.#tasks.clear();
			this.upsertMany(tasks);
			this.error = null;
		} catch (err) {
			if (token === this.#loadToken) this.error = messageOf(err);
		} finally {
			if (token === this.#loadToken) this.loading = false;
		}
	}

	create(input: NewTaskInput): Promise<Task | null> {
		return this.#run(async () => {
			const task = await this.#api.createTask(input);
			this.upsertMany([task]);
			return task;
		});
	}

	update(id: number, input: UpdateTaskInput): Promise<Task | null> {
		return this.#run(async () => {
			const { task, affected } = await this.#api.updateTask(id, input);
			this.upsertMany([task, ...affected]);
			return task;
		});
	}

	remove(id: number): Promise<boolean | null> {
		return this.#run(async () => {
			await this.#api.deleteTask(id);
			this.#tasks.delete(id);
			return true;
		});
	}

	log(id: number, input: LogTaskInput): Promise<Task | null> {
		return this.#run(async () => {
			const { task, affected } = await this.#api.logTask(id, input);
			this.upsertMany([task, ...affected]);
			return task;
		});
	}

	unlog(id: number): Promise<Task | null> {
		return this.#run(async () => {
			const { task, affected } = await this.#api.unlogTask(id);
			this.upsertMany([task, ...affected]);
			return task;
		});
	}

	/** History is read-through (not cached); errors propagate to the caller's await block. */
	history(id: number): Promise<TaskHistory> {
		return this.#api.getHistory(id);
	}

	/** Run a mutation, recording any error; resolves to null on failure. */
	async #run<T>(fn: () => Promise<T>): Promise<T | null> {
		try {
			const result = await fn();
			this.error = null;
			return result;
		} catch (err) {
			this.error = messageOf(err);
			return null;
		}
	}
}
