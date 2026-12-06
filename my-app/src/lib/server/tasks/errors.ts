/** Input failed validation. Maps to HTTP 400. */
export class ValidationError extends Error {
	override readonly name = 'ValidationError';
}

/** Requested entity does not exist. Maps to HTTP 404. */
export class NotFoundError extends Error {
	override readonly name = 'NotFoundError';
}
