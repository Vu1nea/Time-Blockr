<script lang="ts">
	import type { Task } from '$lib/domain/task';
	import type { BlockBox } from '$lib/components/calendar/layout';
	import Icon from '$lib/components/ui/Icon.svelte';
	import IconButton from '$lib/components/ui/IconButton.svelte';
	import { categoryVar } from '$lib/color';
	import { formatTimeRange } from '$lib/format';
	import { getAppContext } from '$lib/stores/context';
	import { logAction } from './log-action';

	let { task, box }: { task: Task; box: BlockBox } = $props();

	const app = getAppContext();
	const { dialogs } = app;
	const logToggle = $derived(logAction(task, app));

	const range = $derived(formatTimeRange(task.startMin, task.endMin));
	const logged = $derived(task.loggedAt !== null);
	/** Short blocks put the time beside the title instead of below. */
	const compact = $derived(task.endMin - task.startMin < 45);
</script>

<li
	class="group pointer-events-auto absolute z-(--z-block) overflow-hidden rounded-chip
		border-l-(length:--cal-accent-width) border-l-(--cat)
		bg-[color-mix(in_oklab,var(--cat)_var(--tint-cat),var(--color-panel))]
		transition-[background-color,opacity] duration-(--dur-fast) ease-(--ease-out)
		hover:bg-[color-mix(in_oklab,var(--cat)_var(--tint-cat-hover),var(--color-panel))]
		{logged ? 'opacity-(--opacity-logged) hover:opacity-100' : ''}"
	style:--cat={categoryVar(task.color)}
	style:top={box.top}
	style:height={box.height}
	style:left={box.left}
	style:width={box.width}
>
	<button
		type="button"
		class="flex size-full flex-col items-start gap-0.5 px-2 py-1 text-left focus-visible:outline-offset-[-1px]
			{compact ? 'flex-row items-baseline gap-2' : ''}"
		aria-label="Edit {task.title}, {range}{logged ? ', logged' : ''}"
		onclick={() => dialogs.openEdit(task.id)}
	>
		<span
			class="flex max-w-full items-center gap-1 text-small leading-tight font-medium text-heading
				{compact ? 'min-w-[50%] shrink-0' : 'min-w-0'}"
		>
			{#if logged}
				<span class="text-(--cat)"><Icon name="check" size="sm" /></span>
			{/if}
			<span class="truncate">{task.title}</span>
		</span>
		<span class="max-w-full min-w-0 truncate figure-caption text-muted tabular-nums">{range}</span>
	</button>
	<IconButton
		icon={logToggle.icon}
		label="{logToggle.label} {task.title}"
		size="xs"
		class="absolute top-0.5 right-0.5 bg-panel/80 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
		onclick={logToggle.run}
	/>
</li>
