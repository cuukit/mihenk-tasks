import { AppError } from './errors.js';

export function parseRequestUrl(req) {
  const url = new URL(req.url, 'http://localhost');
  // Last value wins for repeated parameters.
  const query = Object.fromEntries(url.searchParams.entries());
  return { pathname: url.pathname, query };
}

export async function readJsonBody(req, limitBytes) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limitBytes) {
      throw new AppError(413, 'PAYLOAD_TOO_LARGE', `Body exceeds ${limitBytes} bytes`);
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (raw.trim() === '') return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    throw new AppError(400, 'INVALID_JSON', 'Body is not valid JSON');
  }
}
