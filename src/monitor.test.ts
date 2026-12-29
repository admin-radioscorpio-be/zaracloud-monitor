import { expect, test } from 'vitest';
import { nextStart } from './Monitor';
import { apply, type FeedEvent } from './feed';
import { ServerClock } from './clock';
import { instanceOf } from './instance';
import { formatTime, splitPath } from './format';

const ev = (t: number, now: number) => ({ timestamp_utc: t, unique_id: t, event: { name: 'x', now } }) as FeedEvent;
const play = (track: string, d: number | null) => apply({ connected: true, message: '', track: null, events: null, total: 0 }, { status: 'start', utc: 1000, track, start_time: 1000, file_duration: d }).track;
test('the ~ in the name decides', () => {
  expect(nextStart(play('/a/London (Live)~4.mp3', 600), null)).toBe(1596_000);
  expect(nextStart(play('/a/AM~0.5.wav', 10), null)).toBe(1009_500);
  expect(nextStart(play('/a/No indicator.mp3', 600), null)).toBe(1600_000);
});
test('an on-time event cuts in, a waiting one does not', () => {
  expect(nextStart(play('/a/x~4.mp3', 600), [ev(1100, 0), ev(1300, 1)])).toBe(1300_000);
  expect(nextStart(play('/a/x~4.mp3', 600), [ev(1100, 0), ev(1700, 1)])).toBe(1596_000);
  expect(nextStart(play('http://icecast.icecast/studio', null), [ev(5000, 1)])).toBe(5000_000);
  expect(nextStart(play('http://icecast.icecast/studio', null), [])).toBe(null);
});
test('the clock follows the server, not the delay of each message', () => {
  const clock = new ServerClock();
  clock.roundTrip(40);
  // The server is 5000 ms ahead; messages take 20 ms, and now and then a lot longer.
  for (let i = 0; i < 120; i++) clock.message(i * 1000 + 5000, i * 1000 + (i % 7 === 3 ? 180 : 20));
  expect(clock.at(200_000)).toBeCloseTo(205_000, 0);
});
test('the clock starts again after a big jump', () => {
  const clock = new ServerClock();
  clock.message(1000, 0);
  clock.message(61_000, 1000);
  expect(clock.at(2000)).toBe(62_000);
});
test('only known instances', () => {
  expect(instanceOf('', 'monitor.radioscorpio.be')).toEqual({ host: 'monitor.radioscorpio.be', test: false });
  expect(instanceOf('?instance=zara', 'x').host).toBe('zara.radioscorpio.be');
  expect(instanceOf('?instance=evil.example', 'own').host).toBe('own');
});
test('names and times', () => {
  expect(splitPath('S:\\\\01 - jingles\\\\2016\\\\Jingle Avond JN.seq')).toEqual({ name: 'Jingle Avond JN', folder: '01 - jingles / 2016' });
  expect(splitPath('http://icecast.icecast/studio').name).toBe('Live: studio');
  expect([formatTime(5), formatTime(3723), formatTime(-3)]).toEqual(['0:05', '1:02:03', '0:00']);
});
