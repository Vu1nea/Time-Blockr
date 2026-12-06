import { json } from '@sveltejs/kit';
import { handle, readJson } from '$lib/server/http/handle';
import { getTaskService } from '$lib/server/services';
import type { RequestHandler } from './$types';

export const PATCH: RequestHandler = ({ params, request }) =>
	handle(async () => json(getTaskService().update(params.id, await readJson(request))));

export const DELETE: RequestHandler = ({ params }) =>
	handle(() => {
		getTaskService().delete(params.id);
		return json({ ok: true });
	});
