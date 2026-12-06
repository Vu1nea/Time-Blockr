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

export class DialogState {
	create = $state<CreateRequest | null>(null);
	editId = $state<number | null>(null);
	logId = $state<number | null>(null);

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
	closeAll = () => {
		this.create = null;
		this.editId = null;
		this.logId = null;
	};
}
