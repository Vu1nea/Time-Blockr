import { getDb } from '../db/connection';
import { createTaskService, type TaskService } from './TaskService';

export { TaskService, createTaskService, type TaskServiceDeps } from './TaskService';

let appService: TaskService | undefined;

/** App-wide TaskService backed by the lazily-opened app database. */
export function getTaskService(): TaskService {
	appService ??= createTaskService(getDb());
	return appService;
}
