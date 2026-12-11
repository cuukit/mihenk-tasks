// Every error a client can see is an AppError. The HTTP layer turns it into
//   { "error": { "code": "...", "message": "...", "details": [...] } }
// with the status below. Anything else becomes a 500 INTERNAL_ERROR.

export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = this.constructor.name;
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message, details = []) {
    super(400, 'VALIDATION_ERROR', message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'A valid X-API-Key header is required') {
    super(401, 'UNAUTHORIZED', message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'This API key may not perform this action') {
    super(403, 'FORBIDDEN', message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Not found') {
    super(404, 'NOT_FOUND', message);
  }
}

export class MethodNotAllowedError extends AppError {
  constructor(allowed) {
    super(405, 'METHOD_NOT_ALLOWED', `Allowed: ${allowed.join(', ')}`);
    this.allowed = allowed;
  }
}

export class ConflictError extends AppError {
  constructor(code, message, details) {
    super(409, code, message, details);
  }
}

// 422: the request is well formed but the business rules refuse it.
export class UnprocessableError extends AppError {
  constructor(code, message, details) {
    super(422, code, message, details);
  }
}

export function toErrorResponse(err) {
  if (err instanceof AppError) {
    const error = { code: err.code, message: err.message };
    if (err.details && err.details.length > 0) error.details = err.details;
    return { status: err.status, body: { error } };
  }
  return {
    status: 500,
    body: { error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } },
  };
}
