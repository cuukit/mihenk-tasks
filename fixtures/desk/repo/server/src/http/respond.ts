import type { ServerResponse } from 'node:http';
import type { ApiErrorBody } from '../../../shared/types.ts';
import { AppError } from '../errors.ts';
import type { Logger } from '../logger.ts';

export function sendJson(res: ServerResponse, status: number, body: unknown): void {
  if (status === 204 || body === undefined) {
    res.writeHead(status);
    res.end();
    return;
  }
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
  });
  res.end(payload);
}

export function sendText(res: ServerResponse, status: number, text: string, headers: Record<string, string> = {}): void {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    ...headers,
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store',
  });
  res.end(text);
}

export function errorBody(error: AppError): ApiErrorBody {
  const body: ApiErrorBody = { error: { code: error.code, message: error.message } };
  if (error.fields) body.error.fields = error.fields;
  return body;
}

export function sendError(res: ServerResponse, error: unknown, logger: Logger): void {
  if (error instanceof AppError) {
    sendJson(res, error.status, errorBody(error));
    return;
  }
  logger.error('Unhandled error', error);
  sendJson(res, 500, {
    error: { code: 'internal_error', message: 'Something went wrong.' },
  } satisfies ApiErrorBody);
}
