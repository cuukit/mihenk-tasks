export function sendJson(res, status, body, headers = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    ...headers,
  });
  res.end(payload);
}

export function sendEmpty(res, status, headers = {}) {
  res.writeHead(status, headers);
  res.end();
}

export function sendText(res, status, text, contentType, headers = {}) {
  res.writeHead(status, {
    'content-type': `${contentType}; charset=utf-8`,
    'content-length': Buffer.byteLength(text),
    ...headers,
  });
  res.end(text);
}

// A handler returns { status?, body?, headers? } for JSON, or
// { text, contentType } for anything else.
export function send(res, result) {
  const { status = 200, body, headers } = result;
  if (result.text !== undefined) {
    sendText(res, status, result.text, result.contentType ?? 'text/plain', headers);
  } else if (body === undefined) {
    sendEmpty(res, status, headers);
  } else {
    sendJson(res, status, body, headers);
  }
}
