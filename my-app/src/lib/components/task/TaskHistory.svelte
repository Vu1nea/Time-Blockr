<script lang="ts">
	import FigureLabel from '$lib/components/ui/FigureLabel.svelte';
	import type { TaskHistory } from '$lib/domain/task';
	import { formatTimeRange, formatTimestamp } from '$lib/format';
	import { getAppContext } from '$lib/stores/context';
	import { historyRows } from './history';

	/** `version` changes (e.g. after a save) re-fetch the history. */
	let { taskId, version = 0 }: { taskId: number; version?: number } = $props();

	const { tasks } = getAppContext();

	const history: Promise<TaskHistory> = $derived.by(() => {
		void version;
		return tasks.history(taskId);
	});
</script>

<section aria-labelledby="history-{taskId}" class="flex flex-col gap-3">
	<FigureLabel as="h3" id="history-{taskId}">History</FigureLabel>
	{#await history}
		<p class="text-small text-faint">Loading history…</p>
	{:then h}
		{@const rows = historyRows(h)}
		{#if rows.length === 0}
			<p class="text-small text-faint">No time changes or logs yet.</p>
		{:else}
			<ol class="flex flex-col">
				{#each rows as row (row.key)}
					<li class="flex items-start gap-3 border-t border-(--edge-fine) py-2 first:border-t-0">
						<FigureLabel class="w-16 shrink-0 pt-0.5 {row.kind === 'log' ? 'text-body' : ''}"
							>{row.label}</FigureLabel
						>
						<div class="flex min-w-0 flex-1 flex-col gap-0.5">
							{#if row.kind === 'time'}
								<p class="text-small text-body tabular-nums">
									<span class="text-muted">{formatTimeRange(row.from[0], row.from[1])}</span>
									<span aria-label="to">→</span>
									{formatTimeRange(row.to[0], row.to[1])}
								</p>
							{:else}
								{#each row.changes as change (change)}
									<p class="truncate text-small text-body">{change}</p>
								{:else}
									<p class="text-small text-muted">
										{row.unlog ? 'Marked as not done' : 'Logged without changes'}
									</p>
								{/each}
								{#if row.note}
									<p class="text-small text-muted">“{row.note}”</p>
								{/if}
							{/if}
						</div>
						<time class="shrink-0 pt-0.5 figure-caption" datetime={row.at}
							>{formatTimestamp(row.at)}</time
						>
					</li>
				{/each}
			</ol>
		{/if}
	{:catch err}
		<p class="text-small text-faint">History unavailable ({err.message}).</p>
	{/await}
</section>
