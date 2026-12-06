import { describe, expect, it, vi } from 'vitest';
import { NotFoundError, ValidationError } from '../tasks/errors';
import { errorResponse, handle, readJson } from './handle';

describe('errorResponse', () => {
	it('maps domain errors to status codes with a JSON message', async () => {
		const bad = errorResponse(new ValidationError('nope'));
		expect(bad.status).toBe(400);
		expect(await bad.json()).toEqual({ message: 'nope' });
		expect(errorResponse(new NotFoundError('gone')).status).toBe(404);
	});

	it('hides unexpected errors behind a 500', async () => {
		const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
		const res = errorResponse(new Error('secret'));
		expect(res.status).toBe(500);
		expect(await res.json()).toEqual({ message: 'Internal server error' });
		spy.mockRestore();
	});
});

describe('handle / readJson', () => {
	it('passes through successful responses', async () => {
		const res = await handle(() => new Response('ok'));
		expect(await res.text()).toBe('ok');
	});

	it('turns malformed JSON into a 400', async () => {
		const req = new Request('http://x', { method: 'POST', body: '{oops' });
		const res = await handle(async () => {
			await readJson(req);
			return new Response('unreachable');
		});
		expect(res.status).toBe(400);
	});
});
