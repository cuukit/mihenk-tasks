import { MethodNotAllowedError, NotFoundError } from './errors.js';

// A deliberately small router: literal segments and `:param` segments only.
export class Router {
  constructor() {
    this.routes = [];
  }

  add(method, pattern, options, handler) {
    if (typeof options === 'function') {
      handler = options;
      options = {};
    }
    const { regex, names } = compile(pattern);
    this.routes.push({ method, pattern, regex, names, handler, ...options });
    return this;
  }

  get(pattern, options, handler) {
    return this.add('GET', pattern, options, handler);
  }

  post(pattern, options, handler) {
    return this.add('POST', pattern, options, handler);
  }

  put(pattern, options, handler) {
    return this.add('PUT', pattern, options, handler);
  }

  patch(pattern, options, handler) {
    return this.add('PATCH', pattern, options, handler);
  }

  delete(pattern, options, handler) {
    return this.add('DELETE', pattern, options, handler);
  }

  match(method, pathname) {
    const allowed = [];
    for (const route of this.routes) {
      const m = route.regex.exec(pathname);
      if (!m) continue;
      if (route.method !== method) {
        allowed.push(route.method);
        continue;
      }
      const params = {};
      route.names.forEach((name, i) => {
        params[name] = decodeURIComponent(m[i + 1]);
      });
      return { route, params };
    }
    if (allowed.length > 0) throw new MethodNotAllowedError(allowed);
    throw new NotFoundError(`No route for ${method} ${pathname}`);
  }
}

function compile(pattern) {
  const names = [];
  const source = pattern
    .split('/')
    .map((segment) => {
      if (segment.startsWith(':')) {
        names.push(segment.slice(1));
        return '([^/]+)';
      }
      return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return { regex: new RegExp(`^${source}/?$`), names };
}
