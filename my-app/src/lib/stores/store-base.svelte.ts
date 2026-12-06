/**
 * Shared async/error handling for data stores: one `error` slot shown unobtrusively, a `loading`
 * flag for cache-replacing loads, and helpers that record failures instead of throwing.
 */

export function messageOf(err: unknown): string {
	return err instanceof Error ? err.message : 'Something went wrong';
}

export abstract class StoreBase {
	#loadToken = 0;

	loading = $state(false);
	/** Last error message, shown unobtrusively; cleared by the next successful call or `dismissError`. */
	error = $state<string | null>(null);

	dismissError(): void {
		this.error = null;
	}

	/**
	 * Run a cache-replacing load. Only the latest call applies its result or error; responses from
	 * superseded loads are ignored.
	 */
	protected async loadLatest<T>(fetch: () => Promise<T>, apply: (value: T) => void): Promise<void> {
		const token = ++this.#loadToken;
		this.loading = true;
		try {
			const value = await fetch();
			if (token !== this.#loadToken) return;
			apply(value);
			this.error = null;
		} catch (err) {
			if (token === this.#loadToken) this.error = messageOf(err);
		} finally {
			if (token === this.#loadToken) this.loading = false;
		}
	}

	/** Run a mutation, recording any error; resolves to null on failure. */
	protected async run<T>(fn: () => Promise<T>): Promise<T | null> {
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
