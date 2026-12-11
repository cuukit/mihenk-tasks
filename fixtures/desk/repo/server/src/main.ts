import { createServer } from 'node:http';
import { createApp } from './app.ts';

const port = Number(process.env.PORT ?? 4331);

createServer(createApp({ seed: true })).listen(port, () => {
  console.log(`Desk API listening on http://localhost:${port}`);
});
