import { json } from '@sveltejs/kit';
import { handle } from '$lib/server/http/handle';
import { getDayService } from '$lib/server/services';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) =>
	handle(() =>
		json(getDayService().list(url.searchParams.get('from'), url.searchParams.get('to')))
	);
