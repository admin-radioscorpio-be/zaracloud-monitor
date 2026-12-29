import { useEffect, useState } from 'react';
import { ServerClock } from './clock';
import { leadSeconds } from './format';

export interface FeedEvent {
  timestamp_utc: number;
  unique_id: number;
  /** now 1: cuts in at that time. 0: starts when the current track is done. */
  event: { name: string; fichero?: string; now: number };
}
/** Times in ms on the clock of the server. nextAt: when zaracloud starts the next one; null for a live stream. */
export interface Track { file: string; startedAt: number; nextAt: number | null }
export interface Feed {
  connected: boolean;
  message: string;
  track: Track | null;
  events: FeedEvent[] | null;
  /** All planned events; the server only sends the first 50. */
  total: number;
}

interface TrackMessage { utc: number; messages?: string; track: string; start_time: number; file_duration: number | null }
type Message =
  | TrackMessage & { status: 'playing'; remaining_time: number | null }
  | TrackMessage & { status: 'start' }
  | { status: 'event_status'; utc: number; events: FeedEvent[]; event_meta: { size: number } }
  | { status: 'time_update'; utc: number };

const EMPTY: Feed = { connected: false, message: '', track: null, events: null, total: 0 };
/** The server sends the time every second, so this long without anything means the line is dead. */
const SILENT = 15_000;

export function apply(feed: Feed, data: Message): Feed {
  switch (data.status) {
    case 'playing':
    case 'start': {
      const startedAt = data.start_time * 1000;
      // During a crossfade two tracks play: show the newest.
      if (feed.track && startedAt < feed.track.startedAt) return feed;
      const endsAt = data.status === 'playing'
        ? data.remaining_time === null ? null : (data.utc + data.remaining_time) * 1000
        : data.file_duration === null ? null : startedAt + data.file_duration * 1000;
      const nextAt = endsAt === null ? null : endsAt - leadSeconds(data.track) * 1000;
      return { ...feed, message: data.messages ?? '', track: { file: data.track, startedAt, nextAt } };
    }
    case 'event_status':
      return { ...feed, events: data.events, total: data.event_meta.size };
    default:
      return feed;
  }
}

/** The live feed. Keeps trying for as long as the page is open. */
export function useFeed(clock: ServerClock, host: string): Feed {
  const [feed, setFeed] = useState(EMPTY);

  useEffect(() => {
    let socket: WebSocket | undefined;
    let timer: number | undefined;
    let pinger: number | undefined;
    let tries = 0;
    let stopped = false;

    const retry = () => {
      window.clearTimeout(timer);
      window.clearInterval(pinger);
      if (socket) { socket.onopen = socket.onmessage = socket.onclose = null; socket.close(); socket = undefined; }
      if (stopped) return;
      setFeed(old => ({ ...old, connected: false, track: null }));
      timer = window.setTimeout(connect, Math.min(1000 * ++tries, 5000));
    };
    const watch = () => { window.clearTimeout(timer); timer = window.setTimeout(retry, SILENT); };
    const connect = () => {
      const line = socket = new WebSocket(`${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${host}/ws`);
      const ping = () => { if (line.readyState === WebSocket.OPEN) line.send(String(performance.now())); };
      watch();
      line.onopen = () => { ping(); pinger = window.setInterval(ping, 5000); };
      line.onclose = retry;
      line.onmessage = ({ data }: MessageEvent<string>) => {
        const now = performance.now();
        tries = 0;
        watch();
        if (data.startsWith('Echo: ')) { clock.roundTrip(now - Number(data.slice(6))); return; }
        try {
          const message = JSON.parse(data) as Message;
          clock.message(message.utc * 1000, now);
          setFeed(old => {
            const next = apply(old, message);
            return next.connected ? next : { ...next, connected: true };
          });
        } catch { /* not for us */ }
      };
    };
    connect();
    return () => { stopped = true; retry(); };
  }, [clock, host]);

  return feed;
}

/** The time in the pod as whole seconds (in ms), changing exactly when a second starts there. */
export function useSecond(clock: ServerClock): number | null {
  const [second, setSecond] = useState<number | null>(null);
  useEffect(() => {
    let timer: number;
    const tick = () => {
      const time = clock.at(performance.now());
      // A timer may fire a hair early: then it already is the next second.
      if (time !== null) setSecond(Math.floor((time + 5) / 1000) * 1000);
      timer = window.setTimeout(tick, time === null ? 100 : 1000 - ((time + 5) % 1000) + 5);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [clock]);
  return second;
}
