/**
 * Shared HTTP helpers for API routes: one error mapper and one body parser.
 * Routes stay thin: `handle(async () => json(service.op(...)))`.
 */
import { json } from '@sveltejs/kit';
import { NotFoundError, ValidationError } from '../tasks/errors';

/** Map a thrown error to a JSON `{ message }` response. Unknown errors become 500. */
export function errorResponse(err: unknown): Response {
	if (err instanceof ValidationError) return json({ message: err.message }, { status: 400 });
	if (err instanceof NotFoundError) return json({ message: err.message }, { status: 404 });
	console.error(err);
	return json({ message: 'Internal server error' }, { status: 500 });
}

/** Run a route body, converting domain errors into HTTP responses. */
export async function handle(fn: () => Response | Promise<Response>): Promise<Response> {
	try {
		return await fn();
	} catch (err) {
		return errorResponse(err);
	}
}

/** Parse the request body as JSON; malformed JSON is a ValidationError (400). */
export async function readJson(request: Request): Promise<unknown> {
	try {
		return await request.json();
	} catch {
		throw new ValidationError('Request body must be valid JSON');
	}
}
