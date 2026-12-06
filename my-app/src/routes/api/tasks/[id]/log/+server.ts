import { json } from '@sveltejs/kit';
import { handle, readJson } from '$lib/server/http/handle';
import { getTaskService } from '$lib/server/services';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ params, request }) =>
	handle(async () => json(getTaskService().log(params.id, await readJson(request))));

/** Unlog: clears the logged state and records an `unlog` entry. */
export const DELETE: RequestHandler = ({ params }) =>
	handle(() => json(getTaskService().unlog(params.id)));
