// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
/*
 * Starts the app of the graded branch and opens it in Chromium. Every browser
 * task carries a copy of this file in its hidden tests, byte for byte the one
 * in helpers/ (a hidden folder must be complete by itself).
 *
 *   const app = useApp();
 *   test('…', async (t) => { const page = await app.open(t, '/products'); … });
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { after, before } from 'node:test';
import { chromium } from 'playwright';
import { expect as playwrightExpect } from 'playwright/test';

const START_LIMIT_MS = 90_000;
/** One action or assertion: far above what the app needs, so a busy machine does not fail a right answer. */
const STEP_MS = 10_000;
/** So many failed tests settle the answer; the others fail at once instead of each waiting out its limits. */
const ENOUGH_FAILED = 3;
/** What Node and Vite say of a port that somebody listens on. */
const PORT_TAKEN = /EADDRINUSE|already in use/i;

/** Playwright's assertions, which wait for the page to get there. */
export const expect = playwrightExpect.configure({ timeout: STEP_MS });

/** Types as a fast typist does: keys a few milliseconds apart are nobody's, and would fail an app that serves everybody. */
export const type = (field, text) => field.pressSequentially(text, { delay: 60 });

/** Registers the hooks that start the app before the file's first test and stop it after the last, whatever happened between. */
export function useApp({ env = {} } = {}) {
  let server;
  let browser;
  let url;
  let failed = 0;
  const counted = new WeakSet();

  const start = async () => {
    browser = await chromium.launch();
    for (let again = false; ; again = true) {
      try {
        await startApp();
        return;
      } catch (error) {
        const why = server.running ? error : new Error(`the app stopped while starting:\n${await server.lastWords()}`);
        // Somebody took the port between the question for a free one and the app's start: that says nothing about the app.
        if (again || !PORT_TAKEN.test(server.output)) throw why;
        await server.stop();
      }
    }
  };
  const startApp = async () => {
    const port = await freePort();
    server = startServer(port, env);
    url = `http://localhost:${port}`;
    await answers(url, server);
    // The first visit has the dev server compile every module; no test should pay for it.
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(url, { timeout: START_LIMIT_MS });
    await page.waitForFunction(() => document.getElementById('root')?.childElementCount > 0, undefined, { timeout: START_LIMIT_MS });
    await context.close();
    // Whoever has the port may have answered in the app's place.
    if (!server.running) throw new Error('the app is gone');
  };
  // A file's own `before` may ask the app something, and the runner does not wait for this one first.
  let started;
  const ready = () => (started ??= start());
  before(ready, { timeout: 2 * START_LIMIT_MS });

  after(async () => {
    await browser?.close().catch(() => undefined);
    await server?.stop();
  });

  return {
    /** The app's address, without a slash at the end. */
    get url() {
      return url;
    },
    /**
     * A new visitor (own storage, own history) looking at `path`. `now` is the time the visitor's clock shows, standing
     * still: a test that moves the server's clock moves this one too, or a form that checks dates itself is judged by
     * another day. `options` are Playwright's context options.
     */
    async open(t, path = '/', { now, ...options } = {}) {
      await ready();
      if (failed >= ENOUGH_FAILED) throw new Error(`not run: ${failed} tests failed before it`);
      if (!counted.has(t)) {
        counted.add(t);
        t.after(() => {
          if (!t.passed) failed += 1;
        });
      }
      const context = await browser.newContext({ locale: 'en-US', timezoneId: 'UTC', viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce', ...options });
      t.after(() => context.close());
      context.setDefaultTimeout(STEP_MS);
      if (now !== undefined) await context.clock.setFixedTime(now);
      const page = await context.newPage();
      await page.goto(`${url}${path}`);
      return page;
    },
    /** One request to the app, past the page: `{ status, body, headers }`, the body parsed when it is JSON. */
    async request(method, path, { body, headers = {} } = {}) {
      await ready();
      const response = await fetch(`${url}${path}`, {
        method,
        headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await response.text();
      const json = (response.headers.get('content-type') ?? '').includes('application/json');
      return { status: response.status, headers: response.headers, body: json && text !== '' ? JSON.parse(text) : text };
    },
  };
}

function startServer(port, env) {
  // A process group of its own: npm, the shell it starts and the dev server all stop together.
  const child = spawn('npm', ['run', 'dev'], { env: { ...process.env, ...env, PORT: String(port) }, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  const keep = (chunk) => {
    output = `${output}${chunk}`.slice(-4000);
  };
  child.stdout.on('data', keep);
  child.stderr.on('data', keep);
  const exited = new Promise((resolve) => {
    // not `exit`: what it said last may still be on its way then
    child.once('close', resolve);
    child.once('error', (error) => {
      keep(String(error));
      resolve();
    });
  });
  const signal = (name) => {
    try {
      process.kill(-child.pid, name);
    } catch {
      // already gone
    }
  };
  const within = async (ms) => {
    let patience;
    await Promise.race([exited, new Promise((resolve) => (patience = setTimeout(resolve, ms)))]);
    clearTimeout(patience);
  };
  const kill = () => signal('SIGKILL');
  process.once('exit', kill);
  return {
    get output() {
      return output;
    },
    get running() {
      return child.exitCode === null && child.signalCode === null && child.pid !== undefined;
    },
    /** What it printed, once it has stopped. */
    async lastWords() {
      await within(1000);
      return output;
    },
    async stop() {
      signal('SIGTERM');
      await within(5000);
      kill();
      process.removeListener('exit', kill);
    },
  };
}

/** Resolves when the app answers a page request; throws when it stops or never does. */
async function answers(url, server) {
  const deadline = Date.now() + START_LIMIT_MS;
  while (Date.now() < deadline) {
    if (!server.running) throw new Error('the app is gone');
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(5000), headers: { accept: 'text/html' } });
      await response.arrayBuffer();
      if (response.ok) return;
    } catch {
      // not listening yet
    }
    await wait(100);
  }
  throw new Error(`the app did not answer on ${url}:\n${server.output}`);
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** A port nothing listens on, below those the system hands out by itself: nobody gets it by chance while the app is starting. */
async function freePort() {
  for (let tries = 0; tries < 50; tries += 1) {
    const port = 20_000 + Math.floor(Math.random() * 20_000);
    const free = await new Promise((resolve) => {
      const probe = createServer();
      probe.once('error', () => resolve(false));
      probe.listen(port, () => probe.close(() => resolve(true)));
    });
    if (free) return port;
  }
  throw new Error('no free port between 20000 and 40000');
}
