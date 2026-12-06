<script lang="ts">
	import IconButton from '$lib/components/ui/IconButton.svelte';
	import { dayLogStatus } from '$lib/domain/day';
	import type { IsoDay } from '$lib/domain/task';
	import { getAppContext } from '$lib/stores/context';
	import {
		CELEBRATION_CLASS,
		celebrationFor,
		dayHeaderStatus,
		dayStatusControl,
		type DayCelebration,
		type StatusSnapshot
	} from './day-status';

	/** The one status control at the right of a day column header (see `dayHeaderStatus`). */
	let { day }: { day: IsoDay } = $props();

	const { tasks, days, calendar, dialogs } = getAppContext();

	const dayTasks = $derived(tasks.tasksOn(day));
	const control = $derived(
		dayStatusControl(
			dayHeaderStatus(dayLogStatus(dayTasks, day, calendar.today), days.plan(day).stage),
			day,
			dayTasks.filter((t) => t.loggedAt === null).length
		)
	);

	let pending = $state(false);

	// One-shot milestone animation when the user's own action finalizes or completes the day.
	let celebration = $state<DayCelebration | null>(null);
	let previous: StatusSnapshot | null = null;
	$effect(() => {
		const next: StatusSnapshot = {
			day,
			status: control?.status ?? 'none',
			settled: !tasks.loading && !days.loading
		};
		const c = celebrationFor(previous, next);
		previous = next;
		if (c) celebration = c;
	});

	/** Take focus when navigation asked for this day (e.g. from the overdue notice). */
	function focusOnRequest(el: HTMLElement) {
		if (calendar.focusRequest !== day) return;
		calendar.focusRequest = null;
		el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		el.focus();
	}

	async function activate(e: MouseEvent & { currentTarget: HTMLButtonElement }) {
		if (!control) return;
		switch (control.action) {
			case 'review':
				return dialogs.openDayReview(day);
			case 'menu':
				// The anchor click toggles: Popover ignores pointerdowns on its anchor.
				if (dialogs.dayMenu?.day === day) return dialogs.closeAll();
				return dialogs.openDayMenu({ day, anchor: e.currentTarget });
			case 'mark-ready':
				pending = true;
				await days.setStage(day, 'ready');
				pending = false;
		}
	}
</script>

{#if control}
	<IconButton
		icon={control.icon}
		label={control.label}
		variant={control.variant}
		size="xs"
		class="-mr-1.5 ml-auto {control.class} {celebration ? CELEBRATION_CLASS[celebration] : ''}"
		data-day-status={day}
		aria-haspopup={control.action === 'menu' ? 'dialog' : undefined}
		aria-expanded={control.action === 'menu' ? dialogs.dayMenu?.day === day : undefined}
		disabled={pending}
		onclick={activate}
		onanimationend={(e: AnimationEvent) => {
			if (e.animationName === 'celebrate-halo') celebration = null;
		}}
		{@attach focusOnRequest}
	/>
{/if}
