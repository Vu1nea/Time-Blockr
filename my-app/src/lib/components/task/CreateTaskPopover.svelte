<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import FigureLabel from '$lib/components/ui/FigureLabel.svelte';
	import Popover from '$lib/components/ui/Popover.svelte';
	import type { CreateRequest } from '$lib/stores/dialogs.svelte';
	import { formatDayLong } from '$lib/format';
	import { getAppContext } from '$lib/stores/context';
	import FormError from '$lib/components/ui/FormError.svelte';
	import TaskForm from './TaskForm.svelte';
	import { draftToNewTask, emptyDraft, type DraftField, type TaskDraft } from './draft';

	let { request }: { request: CreateRequest } = $props();

	const { tasks, dialogs } = getAppContext();
	const FIELDS: readonly DraftField[] = ['description', 'time', 'color'];
	const formId = 'create-task';

	// Seeded once from the request; the host keys this component by request so a new cell remounts it.
	// svelte-ignore state_referenced_locally
	let draft = $state<TaskDraft>(emptyDraft(request.day, request.startMin, request.seed));
	let pending = $state(false);
	let error = $state<string | null>(null);

	async function submit(d: TaskDraft) {
		pending = true;
		const created = await tasks.create(draftToNewTask(d));
		pending = false;
		if (created) dialogs.closeAll();
		else error = tasks.error;
	}
</script>

<Popover anchor={request.anchor} onclose={dialogs.closeAll} label="New task">
	<div class="mb-3 flex items-baseline justify-between gap-2">
		<h2 class="text-small font-medium text-heading">New block</h2>
		<FigureLabel>{formatDayLong(request.day)}</FigureLabel>
	</div>
	<TaskForm id={formId} bind:draft fields={FIELDS} onsubmit={submit} />
	<FormError message={error} />
	<div class="mt-4 flex justify-end gap-2">
		<Button size="sm" variant="ghost" onclick={dialogs.closeAll}>Cancel</Button>
		<Button size="sm" variant="primary" type="submit" form={formId} disabled={pending}
			>Create</Button
		>
	</div>
</Popover>
