import { json } from '@sveltejs/kit';
import { handle, readJson } from '$lib/server/http/handle';
import { getTaskService } from '$lib/server/services';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) =>
	handle(() =>
		json(getTaskService().list(url.searchParams.get('from'), url.searchParams.get('to')))
	);

export const POST: RequestHandler = ({ request }) =>
	handle(async () => json(getTaskService().create(await readJson(request)), { status: 201 }));
