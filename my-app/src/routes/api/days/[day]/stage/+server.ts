import { json } from '@sveltejs/kit';
import { handle, readJson } from '$lib/server/http/handle';
import { getDayService } from '$lib/server/services';
import type { RequestHandler } from './$types';

/** `{ stage: 'ready' }` snapshots the day's tasks as its plan; `{ stage: 'planning' }` discards it. */
export const PUT: RequestHandler = ({ params, request }) =>
	handle(async () => json(getDayService().setStage(params.day, await readJson(request))));
