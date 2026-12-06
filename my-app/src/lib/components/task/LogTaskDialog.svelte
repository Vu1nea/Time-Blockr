<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import FigureLabel from '$lib/components/ui/FigureLabel.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import Modal from '$lib/components/ui/Modal.svelte';
	import TextArea from '$lib/components/ui/TextArea.svelte';
	import Toggle from '$lib/components/ui/Toggle.svelte';
	import type { Task } from '$lib/domain/task';
	import { addDays } from '$lib/domain/time';
	import { formatDayLong, formatTimeRange } from '$lib/format';
	import { getAppContext } from '$lib/stores/context';
	import FormError from '$lib/components/ui/FormError.svelte';
	import TaskForm from './TaskForm.svelte';
	import { diffContent, draftFromTask, type DraftField, type TaskDraft } from './draft';

	let { task }: { task: Task } = $props();

	const { tasks, dialogs } = getAppContext();
	const FIELDS: readonly DraftField[] = ['description', 'day', 'color'];
	const formId = 'log-task';

	// svelte-ignore state_referenced_locally
	let draft = $state<TaskDraft>(draftFromTask(task));
	let pushToNextDay = $state(false);
	let note = $state('');
	let pending = $state(false);
	let error = $state<string | null>(null);

	const nextDay = $derived(addDays(task.day, 1));

	async function confirm(d: TaskDraft) {
		const changes = diffContent(task, d);
		if (pushToNextDay) delete changes.day;
		pending = true;
		const logged = await tasks.log(task.id, {
			changes,
			pushToNextDay,
			note: note.trim() || undefined
		});
		pending = false;
		if (logged) dialogs.closeAll();
		else error = tasks.error;
	}
</script>

<Modal open onclose={dialogs.closeAll} title="Log “{task.title}”">
	{#snippet eyebrow()}
		<FigureLabel
			>{formatDayLong(task.day)} · {formatTimeRange(task.startMin, task.endMin)}</FigureLabel
		>
	{/snippet}

	<p class="mb-5 text-body">Any changes before logging?</p>

	<TaskForm
		id={formId}
		bind:draft
		fields={FIELDS}
		disabled={{ day: pushToNextDay }}
		dayHint={pushToNextDay ? `Moves to ${formatDayLong(nextDay)}` : undefined}
		onsubmit={confirm}
	>
		<div class="rounded-chip border border-(--edge-fine) px-3 py-3">
			<Toggle
				id="{formId}-push"
				label="Push to next day"
				description="Move this block to {formatDayLong(nextDay)}, same time"
				bind:checked={pushToNextDay}
			/>
		</div>
		<TextArea
			id="{formId}-note"
			label="Note"
			bind:value={note}
			rows={2}
			placeholder="Optional log note"
		/>
	</TaskForm>
	<FormError message={error} />

	{#snippet footer()}
		<div class="ml-auto flex gap-2">
			<Button size="sm" variant="ghost" onclick={dialogs.closeAll}>Cancel</Button>
			<Button size="sm" variant="primary" type="submit" form={formId} disabled={pending}>
				<Icon name="check" size="sm" />Log task
			</Button>
		</div>
	{/snippet}
</Modal>
