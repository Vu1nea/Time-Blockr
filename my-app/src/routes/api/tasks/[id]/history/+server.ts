import { json } from '@sveltejs/kit';
import { handle } from '$lib/server/http/handle';
import { getTaskService } from '$lib/server/services';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ params }) =>
	handle(() => json(getTaskService().history(params.id)));
