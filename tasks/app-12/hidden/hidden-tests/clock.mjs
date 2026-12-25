// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
// Loaded into the app's processes before anything else: lets a test move the clock they read. The time
// comes from the file APP_NOW_FILE names; while that is missing or empty, it is the real time.
import { readFileSync } from 'node:fs';

const RealDate = Date;
const file = process.env.APP_NOW_FILE;

function now() {
  try {
    const text = readFileSync(file, 'utf8').trim();
    if (text !== '') return RealDate.parse(text);
  } catch {
    // no other time was asked for
  }
  return RealDate.now();
}

globalThis.Date = class Date extends RealDate {
  constructor(...args) {
    if (args.length === 0) super(now());
    else super(...args);
  }

  static now() {
    return now();
  }
};

// A formatter called without a date formats the moment it is called.
const { get } = Object.getOwnPropertyDescriptor(Intl.DateTimeFormat.prototype, 'format');
Object.defineProperty(Intl.DateTimeFormat.prototype, 'format', {
  configurable: true,
  get() {
    const format = get.call(this);
    return (date) => format(date === undefined ? now() : date);
  },
});
