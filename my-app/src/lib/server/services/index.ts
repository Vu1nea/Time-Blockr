import { getDb } from '../db/connection';
import { createDayService, type DayService } from './DayService';
import { createTaskService, type TaskService } from './TaskService';

export { TaskService, createTaskService, type TaskServiceDeps } from './TaskService';
export { DayService, createDayService, type DayServiceDeps, type OverdueDays } from './DayService';

let appService: TaskService | undefined;
let appDayService: DayService | undefined;

/** App-wide TaskService backed by the lazily-opened app database. */
export function getTaskService(): TaskService {
	appService ??= createTaskService(getDb());
	return appService;
}

/** App-wide DayService backed by the same app database. */
export function getDayService(): DayService {
	appDayService ??= createDayService(getDb());
	return appDayService;
}
