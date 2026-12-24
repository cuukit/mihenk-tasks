import type { ErrorCode } from '../../shared/types.ts';
import type { FieldErrors } from '../../shared/validation.ts';

/** An error the API reports to the caller. Anything else becomes a 500. */
export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly fields?: FieldErrors;

  constructor(status: number, code: ErrorCode, message: string, fields?: FieldErrors) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export class BadRequestError extends AppError {
  constructor(message: string) {
    super(400, 'bad_request', message);
  }
}

export class ValidationError extends AppError {
  constructor(fields: FieldErrors, message = 'Some fields are not valid.') {
    super(400, 'validation_failed', message, fields);
  }
}

export class UnauthenticatedError extends AppError {
  constructor(message = 'Sign in to do this.') {
    super(401, 'unauthenticated', message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string) {
    super(403, 'forbidden', message);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(404, 'not_found', message);
  }
}

export class TransitionError extends AppError {
  constructor(message: string) {
    super(409, 'invalid_transition', message);
  }
}
