import type { Task } from '$lib/domain/task';
import type { IconName } from '$lib/icons';
import type { AppContext } from '$lib/stores/context';

export interface LogAction {
	label: 'Log' | 'Unlog';
	icon: IconName;
	/** Resolves once the action has started (Log opens its dialog) or finished (Unlog). */
	run: () => Promise<unknown> | void;
}

/**
 * The one log/unlog toggle used by every surface that offers it (task block, edit modal):
 * an unlogged task opens the log dialog; a logged one is unlogged immediately.
 */
export function logAction(
	task: Task,
	{ tasks, dialogs }: Pick<AppContext, 'tasks' | 'dialogs'>
): LogAction {
	return task.loggedAt === null
		? { label: 'Log', icon: 'log', run: () => dialogs.openLog(task.id) }
		: { label: 'Unlog', icon: 'unlog', run: () => tasks.unlog(task.id) };
}
