<script lang="ts">
	import { getAppContext } from '$lib/stores/context';
	import CreateTaskPopover from './CreateTaskPopover.svelte';
	import EditTaskModal from './EditTaskModal.svelte';
	import LogTaskDialog from './LogTaskDialog.svelte';

	/** Mounts whichever task overlay DialogState says is open; keyed so each opening starts fresh. */
	const { tasks, dialogs } = getAppContext();

	const editing = $derived(dialogs.editId === null ? undefined : tasks.get(dialogs.editId));
	const logging = $derived(dialogs.logId === null ? undefined : tasks.get(dialogs.logId));
</script>

{#if dialogs.create}
	{#key dialogs.create}
		<CreateTaskPopover request={dialogs.create} />
	{/key}
{/if}

{#if editing}
	{#key editing.id}
		<EditTaskModal task={editing} />
	{/key}
{/if}

{#if logging}
	{#key logging.id}
		<LogTaskDialog task={logging} />
	{/key}
{/if}
