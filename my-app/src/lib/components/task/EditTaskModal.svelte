<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import FigureLabel from '$lib/components/ui/FigureLabel.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import Modal from '$lib/components/ui/Modal.svelte';
	import type { Task } from '$lib/domain/task';
	import { formatDuration } from '$lib/domain/time';
	import { formatDayLong, formatTimestamp } from '$lib/format';
	import { getAppContext } from '$lib/stores/context';
	import FormError from './FormError.svelte';
	import TaskForm from './TaskForm.svelte';
	import TaskHistory from './TaskHistory.svelte';
	import {
		diffDraft,
		draftTimes,
		draftFromTask,
		previewCascade,
		type DraftField,
		type TaskDraft
	} from './draft';

	let { task }: { task: Task } = $props();

	const { tasks, dialogs } = getAppContext();
	const FIELDS: readonly DraftField[] = ['description', 'day', 'time', 'color'];
	const formId = 'edit-task';

	// Snapshot of the task when the modal opened; the host keys this component by task id.
	// svelte-ignore state_referenced_locally
	let draft = $state<TaskDraft>(draftFromTask(task));
	let pending = $state(false);
	let confirmingDelete = $state(false);
	let error = $state<string | null>(null);

	const cascade = $derived(previewCascade(task, tasks.tasksOn(task.day), draftTimes(draft).endMin));

	async function save(d: TaskDraft) {
		const patch = diffDraft(task, d);
		if (Object.keys(patch).length === 0) return dialogs.closeAll();
		pending = true;
		const updated = await tasks.update(task.id, patch);
		pending = false;
		if (updated) dialogs.closeAll();
		else error = tasks.error;
	}

	async function remove() {
		if (!confirmingDelete) {
			confirmingDelete = true;
			return;
		}
		pending = true;
		const ok = await tasks.remove(task.id);
		pending = false;
		if (ok) dialogs.closeAll();
		else error = tasks.error;
	}
</script>

<Modal open onclose={dialogs.closeAll} title="Edit block">
	{#snippet eyebrow()}
		<FigureLabel>
			{formatDayLong(task.day)}{#if task.loggedAt}
				· Logged {formatTimestamp(task.loggedAt)}{/if}
		</FigureLabel>
	{/snippet}

	<TaskForm id={formId} bind:draft fields={FIELDS} onsubmit={save}>
		{#if cascade}
			<p
				class="flex items-center gap-2 rounded-chip bg-(--wash-soft) px-3 py-2 text-small text-body"
				role="status"
			>
				<span class="text-muted"><Icon name="clock" size="sm" /></span>
				{cascade.count === 1 ? '1 later task' : `${cascade.count} later tasks`} on this day will shift
				by
				<span class="font-mono text-heading">{formatDuration(cascade.delta)}</span>
			</p>
		{/if}
	</TaskForm>
	<FormError message={error} />

	<div class="mt-6 border-t border-(--edge-fine) pt-5">
		<TaskHistory taskId={task.id} />
	</div>

	{#snippet footer()}
		<Button size="sm" variant="danger" onclick={remove} disabled={pending}>
			<Icon name="trash" size="sm" />{confirmingDelete ? 'Confirm delete' : 'Delete'}
		</Button>
		<div class="ml-auto flex gap-2">
			<Button
				size="sm"
				variant="secondary"
				onclick={() => dialogs.openLog(task.id)}
				disabled={pending}
			>
				<Icon name="log" size="sm" />Log
			</Button>
			<Button size="sm" variant="ghost" onclick={dialogs.closeAll}>Cancel</Button>
			<Button size="sm" variant="primary" type="submit" form={formId} disabled={pending}
				>Save</Button
			>
		</div>
	{/snippet}
</Modal>
