<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Callout from '$lib/components/ui/Callout.svelte';
	import FigureLabel from '$lib/components/ui/FigureLabel.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import Modal from '$lib/components/ui/Modal.svelte';
	import Toggle from '$lib/components/ui/Toggle.svelte';
	import type { OverlapPolicy } from '$lib/domain/schedule';
	import type { Task } from '$lib/domain/task';
	import { formatDuration } from '$lib/domain/time';
	import { formatDayLong, formatTimestamp } from '$lib/format';
	import { getAppContext } from '$lib/stores/context';
	import FormError from '$lib/components/ui/FormError.svelte';
	import { logAction } from './log-action';
	import TaskForm from './TaskForm.svelte';
	import TaskHistory from './TaskHistory.svelte';
	import {
		diffDraft,
		draftFromTask,
		planDraftSchedule,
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
	let shiftLater = $state(true);

	// What saving would do with later tasks shifted (null while the times are unchanged/invalid).
	const dayTasks = $derived(tasks.tasksOn(draft.day));
	const preview = $derived(
		planDraftSchedule(task, dayTasks, draft, { shiftLater: true, overlap: 'keep' })
	);
	const collisions = $derived(shiftLater ? (preview?.collisions ?? []) : []);
	const titleOf = (id: number) => dayTasks.find((t) => t.id === id)?.title ?? 'A task';

	// The overlap prompt belongs to the exact edit it was raised for; editing again dismisses it.
	const editKey = $derived(`${draft.day}|${draft.start}|${draft.end}|${shiftLater}`);
	let promptedFor = $state<string | null>(null);
	const prompting = $derived(promptedFor === editKey && collisions.length > 0);

	const shiftSummary = $derived.by(() => {
		if (!preview?.shifted) return 'No later tasks on this day';
		const n = preview.shifted === 1 ? '1 later task' : `${preview.shifted} later tasks`;
		return `${n} on this day ${shiftLater ? 'will shift' : 'would shift'} by ${formatDuration(preview.delta)}`;
	});

	const logToggle = $derived(logAction(task, { tasks, dialogs }));

	/** Log opens the log dialog; Unlog applies in place and the modal stays open. */
	async function toggleLog() {
		pending = true;
		error = null;
		const result = await logToggle.run();
		pending = false;
		if (result === null) error = tasks.error;
	}

	/** Save; a time change whose shifted tasks would collide asks first (`overlap` = the answer). */
	async function save(d: TaskDraft, overlap?: OverlapPolicy) {
		const patch = diffDraft(task, d);
		if (Object.keys(patch).length === 0) return dialogs.closeAll();
		const timeChanged = patch.startMin !== undefined;
		if (timeChanged && collisions.length > 0 && !overlap) {
			promptedFor = editKey;
			return;
		}
		pending = true;
		const updated = await tasks.update(
			task.id,
			timeChanged ? { ...patch, schedule: { shiftLater, overlap: overlap ?? 'keep' } } : patch
		);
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
		{#if preview}
			<Callout role="group">
				<Toggle
					id="edit-shift-later"
					label="Shift later tasks"
					description={shiftSummary}
					bind:checked={shiftLater}
				/>
			</Callout>
		{/if}
		{#if prompting}
			<Callout tone="attention" role="alert">
				<div class="flex items-start gap-2">
					<span class="mt-0.5 text-attention"><Icon name="alert" size="sm" /></span>
					<div class="flex flex-col gap-1">
						{#each collisions as c (c.taskId)}
							<p>
								<span class="text-heading">{titleOf(c.taskId)}</span> would overlap
								<span class="text-heading">{titleOf(c.withTaskId)}</span>.
							</p>
						{/each}
						<p class="text-muted">
							Place {collisions.length === 1 ? 'it' : 'them'} right after instead?
						</p>
					</div>
				</div>
				<div class="flex flex-wrap gap-2">
					<Button
						size="sm"
						variant="primary"
						{@attach (el: HTMLElement) => el.focus()}
						disabled={pending}
						onclick={() => save(draft, 'place-after')}>Place right after</Button
					>
					<Button
						size="sm"
						variant="secondary"
						disabled={pending}
						onclick={() => save(draft, 'keep')}>Keep overlap</Button
					>
				</div>
			</Callout>
		{/if}
	</TaskForm>
	<FormError message={error} />

	<div class="mt-6 border-t border-(--edge-fine) pt-5">
		<TaskHistory taskId={task.id} version={Date.parse(task.updatedAt)} />
	</div>

	{#snippet footer()}
		<Button size="sm" variant="danger" onclick={remove} disabled={pending}>
			<Icon name="trash" size="sm" />{confirmingDelete ? 'Confirm delete' : 'Delete'}
		</Button>
		<div class="ml-auto flex gap-2">
			<Button size="sm" variant="secondary" onclick={toggleLog} disabled={pending}>
				<Icon name={logToggle.icon} size="sm" />{logToggle.label}
			</Button>
			<Button size="sm" variant="ghost" onclick={dialogs.closeAll}>Cancel</Button>
			<Button size="sm" variant="primary" type="submit" form={formId} disabled={pending}
				>Save</Button
			>
		</div>
	{/snippet}
</Modal>
