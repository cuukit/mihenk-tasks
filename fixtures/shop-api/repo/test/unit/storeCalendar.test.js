import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixedClock } from '../../src/clock.js';
import { ValidationError } from '../../src/http/errors.js';
import { createStoreCalendar, daysBetween, isDay, nextDay, offsetMinutes, parseDayRange } from '../../src/util/storeCalendar.js';

test('offsetMinutes reads the zone offset at an instant', () => {
  assert.equal(offsetMinutes('America/New_York', new Date('2026-01-15T12:00:00Z')), -300);
  assert.equal(offsetMinutes('America/New_York', new Date('2026-07-15T12:00:00Z')), -240);
  assert.equal(offsetMinutes('Asia/Kolkata', new Date('2026-01-15T12:00:00Z')), 330);
  assert.equal(offsetMinutes('UTC', new Date('2026-01-15T12:00:00Z')), 0);
});

test('days are YYYY-MM-DD and roll over months and years', () => {
  assert.equal(isDay('2026-02-28'), true);
  assert.equal(isDay('2026-2-28'), false);
  assert.equal(isDay('yesterday'), false);
  assert.equal(nextDay('2026-02-28'), '2026-03-01');
  assert.equal(nextDay('2026-12-31'), '2027-01-01');
  assert.deepEqual(daysBetween('2026-02-27', '2026-03-01'), ['2026-02-27', '2026-02-28', '2026-03-01']);
});

test('parseDayRange defaults both ends and reports bad fields', () => {
  assert.deepEqual(parseDayRange({}, '2026-03-01'), { from: '2026-03-01', to: '2026-03-01' });
  assert.deepEqual(parseDayRange({ from: '2026-02-01' }, '2026-03-01'), { from: '2026-02-01', to: '2026-03-01' });
  assert.throws(
    () => parseDayRange({ from: 'x', to: 'y' }, '2026-03-01'),
    (err) => err instanceof ValidationError && err.details.map((d) => d.field).join() === 'from,to',
  );
  assert.throws(() => parseDayRange({ from: '2026-01-01', to: '2026-12-31' }, '2026-03-01', { maxDays: 31 }), ValidationError);
});

test('the store calendar maps instants to store days', () => {
  const calendar = createStoreCalendar({ timeZone: 'America/New_York', clock: fixedClock('2026-01-20T12:00:00Z') });
  assert.equal(calendar.dayOf('2026-01-21T04:59:59.000Z'), '2026-01-20');
  assert.equal(calendar.dayOf('2026-01-21T05:00:00.000Z'), '2026-01-21');
  assert.equal(calendar.today(), '2026-01-20');
  assert.deepEqual(calendar.span('2026-01-20'), {
    start: new Date('2026-01-20T05:00:00.000Z'),
    end: new Date('2026-01-21T05:00:00.000Z'),
  });
  assert.equal(calendar.within('2026-01-20T05:00:00.000Z', '2026-01-20', '2026-01-20'), true);
  assert.equal(calendar.within('2026-01-21T05:00:00.000Z', '2026-01-19', '2026-01-20'), false);
});

test('a zone east of UTC starts its day the evening before', () => {
  const calendar = createStoreCalendar({ timeZone: 'Asia/Kolkata', clock: fixedClock('2026-01-20T12:00:00Z') });
  assert.equal(calendar.dayOf('2026-01-19T18:30:00.000Z'), '2026-01-20');
  assert.deepEqual(calendar.span('2026-01-20').start, new Date('2026-01-19T18:30:00.000Z'));
});
