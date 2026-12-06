/**
 * Which overlay is open. Only one is open at a time; opening one closes the others.
 */
import type { IsoDay, Minutes } from '$lib/domain/task';

export interface CreateRequest {
	day: IsoDay;
	startMin: Minutes;
	/** Character typed into the cell, seeds the title. */
	seed: string;
	anchor: HTMLElement;
}

/** The ready-day popover, anchored to the day's header status control. */
export interface DayMenuRequest {
	day: IsoDay;
	anchor: HTMLElement;
}

export class DialogState {
	create = $state<CreateRequest | null>(null);
	editId = $state<number | null>(null);
	logId = $state<number | null>(null);
	dayMenu = $state<DayMenuRequest | null>(null);
	reviewDay = $state<IsoDay | null>(null);

	openCreate(req: CreateRequest) {
		this.closeAll();
		this.create = req;
	}
	openEdit(id: number) {
		this.closeAll();
		this.editId = id;
	}
	openLog(id: number) {
		this.closeAll();
		this.logId = id;
	}
	openDayMenu(req: DayMenuRequest) {
		this.closeAll();
		this.dayMenu = req;
	}
	openDayReview(day: IsoDay) {
		this.closeAll();
		this.reviewDay = day;
	}
	closeAll = () => {
		this.create = null;
		this.editId = null;
		this.logId = null;
		this.dayMenu = null;
		this.reviewDay = null;
	};
}
