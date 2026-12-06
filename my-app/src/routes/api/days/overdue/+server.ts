import { json } from '@sveltejs/kit';
import { handle } from '$lib/server/http/handle';
import { getDayService } from '$lib/server/services';
import type { RequestHandler } from './$types';

/** Static segment: SvelteKit matches it before `[day]`. `before` is the client's local today. */
export const GET: RequestHandler = ({ url }) =>
	handle(() => json(getDayService().overdue(url.searchParams.get('before'))));
