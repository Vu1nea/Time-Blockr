import { getContext, setContext } from 'svelte';
import type { CalendarView } from './calendar.svelte';
import type { DayStore } from './days.svelte';
import type { DialogState } from './dialogs.svelte';
import type { TaskStore } from './tasks.svelte';

export interface AppContext {
	tasks: TaskStore;
	days: DayStore;
	calendar: CalendarView;
	dialogs: DialogState;
}

const KEY = Symbol('time-blockr');

export function setAppContext(ctx: AppContext): AppContext {
	return setContext(KEY, ctx);
}

export function getAppContext(): AppContext {
	const ctx = getContext<AppContext | undefined>(KEY);
	if (!ctx) throw new Error('getAppContext() called outside the app shell');
	return ctx;
}
