import { describe, expect, it, vi } from 'vitest';
import type { Task } from '$lib/domain/task';
import { logAction } from './log-action';

const task = (loggedAt: string | null) => ({ id: 7, loggedAt }) as Task;
const deps = () => ({
	tasks: { unlog: vi.fn(async () => null) },
	dialogs: { openLog: vi.fn() }
});

describe('logAction', () => {
	it('opens the log dialog for an unlogged task', () => {
		const d = deps();
		const action = logAction(task(null), d as never);
		expect(action).toMatchObject({ label: 'Log', icon: 'log' });
		action.run();
		expect(d.dialogs.openLog).toHaveBeenCalledWith(7);
		expect(d.tasks.unlog).not.toHaveBeenCalled();
	});

	it('unlogs a logged task directly', () => {
		const d = deps();
		const action = logAction(task('2026-12-06T10:00:00Z'), d as never);
		expect(action).toMatchObject({ label: 'Unlog', icon: 'unlog' });
		action.run();
		expect(d.tasks.unlog).toHaveBeenCalledWith(7);
		expect(d.dialogs.openLog).not.toHaveBeenCalled();
	});
});
