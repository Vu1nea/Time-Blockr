<script lang="ts">
	import Badge from '$lib/components/ui/Badge.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import FigureLabel from '$lib/components/ui/FigureLabel.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import Modal from '$lib/components/ui/Modal.svelte';
	import { categoryVar } from '$lib/color';
	import type { DayReview } from '$lib/domain/day';
	import type { IsoDay } from '$lib/domain/task';
	import { formatDayLong, formatTimeOn } from '$lib/format';
	import { getAppContext } from '$lib/stores/context';
	import { reviewRowView, reviewSummary, type ReviewCell } from './review';

	/** Planned vs final state of every task on `day`. Fetched each time it opens. */
	let { day }: { day: IsoDay } = $props();

	const { days, dialogs } = getAppContext();

	const review: Promise<DayReview> = $derived(days.review(day));
</script>

{#snippet cell(c: ReviewCell | null, empty: string, column: string)}
	{#if c}
		<div
			class="flex min-w-0 flex-col gap-0.5 category-block px-2 py-1.5"
			style:--cat={categoryVar(c.color)}
		>
			<span class="sr-only">{column}:</span>
			<p class="truncate text-small leading-tight font-medium text-heading">
				{#if c.previousTitle}
					<s class="font-normal text-faint">{c.previousTitle}</s>
					<span class="text-faint" aria-label="renamed to">→</span>
				{/if}
				{c.title}
			</p>
			<p class="flex flex-wrap items-baseline gap-x-2 figure-caption text-muted tabular-nums">
				<span>{c.range}</span>
				{#if c.delta}<span class="text-attention normal-case">{c.delta}</span>{/if}
			</p>
			{#if c.note}<p class="text-small text-body">{c.note}</p>{/if}
		</div>
	{:else}
		<div
			class="flex items-center rounded-chip border border-dashed border-(--edge-raised) px-2 py-1.5 text-small text-faint"
		>
			<span class="sr-only">{column}:</span>{empty}
		</div>
	{/if}
{/snippet}

<Modal open onclose={dialogs.closeAll} title="Day review">
	{#snippet eyebrow()}
		<FigureLabel>{formatDayLong(day)}</FigureLabel>
	{/snippet}

	{#await review}
		<p class="text-small text-faint">Loading review…</p>
	{:then { plan, rows }}
		<div class="flex flex-col gap-5">
			{#if plan.stage === 'planning'}
				<Callout role="status">No plan was set for this day — showing what happened.</Callout>
			{:else if plan.readyAt}
				<p class="text-small text-muted">
					Planned at <time datetime={plan.readyAt}>{formatTimeOn(plan.readyAt, day)}</time>
				</p>
			{/if}

			<ul class="flex flex-wrap gap-x-4 gap-y-1 text-small" aria-label="Summary">
				{#each reviewSummary(rows) as s (s.kind)}
					<li class={s.count === 0 ? 'text-faint' : 'text-muted'}>
						<span class="font-medium tabular-nums {s.count === 0 ? '' : 'text-heading'}"
							>{s.count}</span
						>
						{s.label}
					</li>
				{/each}
			</ul>

			{#if rows.length === 0}
				<p class="text-small text-faint">No tasks on this day.</p>
			{:else}
				<div>
					<div class="grid grid-cols-2 gap-2 pb-2" aria-hidden="true">
						<FigureLabel>Planned</FigureLabel>
						<FigureLabel>Actual</FigureLabel>
					</div>
					<ol class="flex flex-col">
						{#each rows.map(reviewRowView) as r (r.key)}
							<li class="flex flex-col gap-2 border-t border-(--edge-fine) py-3">
								<div class="flex items-center justify-between gap-2">
									<Badge tone={r.badge.tone}>{r.badge.label}</Badge>
									{#if r.logged !== null}
										<span
											class="flex items-center gap-1 figure-caption {r.logged ? 'text-body' : ''}"
										>
											{#if r.logged}<Icon name="check" size="sm" />Logged{:else}Not logged{/if}
										</span>
									{/if}
								</div>
								<div class="grid grid-cols-2 gap-2">
									{@render cell(r.planned, r.emptyPlanned, 'Planned')}
									{@render cell(r.actual, r.emptyActual, 'Actual')}
								</div>
							</li>
						{/each}
					</ol>
				</div>
			{/if}
		</div>
	{:catch err}
		<p class="text-small text-faint">Review unavailable ({err.message}).</p>
	{/await}
</Modal>
