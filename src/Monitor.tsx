import { Fragment, useState } from 'react';
import { ServerClock } from './clock';
import { useFeed, useSecond, type FeedEvent, type Track } from './feed';
import { instanceOf } from './instance';
import { clock as clockTime, day, formatTime, splitPath } from './format';

export function Monitor() {
  const [clock] = useState(() => new ServerClock());
  const [{ host, test }] = useState(() => instanceOf(window.location.search, window.location.host));
  const { connected, message, track, events, total } = useFeed(clock, host);
  const now = useSecond(clock);

  return (
    <div className="monitor">
      <header>
        <h1>Zaracloud Monitor</h1>
        <span className={`chip ${connected ? 'good' : 'live'}`} role="status">{connected ? 'Connected' : 'Connecting…'}</span>
        {test && <span className="chip test">Test cluster (zara)</span>}
        <span className="date">{now === null ? '' : day(now)}</span>
      </header>
      <main>
        {message && <p className="notice">{message}</p>}
        <div className="now">
          <section className="card big" aria-label="Time in zaracloud">
            <p className="label">Time in Zaracloud</p>
            <p className="figures">{now === null ? '--:--:--' : clockTime(now)}</p>
          </section>
          <NowPlaying track={track} nextAt={nextStart(track, events)} now={now} />
        </div>
        <Events events={events} total={total} now={now} />
      </main>
    </div>
  );
}

/** When the current track makes way: at its own end (minus the ~ in its name), or earlier for an event that cuts in. */
export function nextStart(track: Track | null, events: FeedEvent[] | null): number | null {
  if (!track) return null;
  const cuts = (events ?? []).filter(({ event }) => event.now === 1).map(e => e.timestamp_utc * 1000).filter(at => at > track.startedAt);
  const next = Math.min(track.nextAt ?? Infinity, ...cuts);
  return next === Infinity ? null : next;
}

function NowPlaying({ track, nextAt, now }: { track: Track | null; nextAt: number | null; now: number | null }) {
  const left = nextAt !== null && now !== null ? (nextAt - now) / 1000 : null;
  const { name, folder } = splitPath(track?.file ?? '');
  return (
    <section className="card playing" aria-label="Now playing">
      <div className="track">
        <p className="label">Now playing</p>
        <h2>{track ? name : 'No track playing'}</h2>
        <p className="soft">{folder}</p>
      </div>
      <div className="big">
        <p className="label">Next one starts in</p>
        <p className={`figures${left !== null && left < 20 ? ' soon' : ''}`}>{left === null ? '-:--' : formatTime(left)}</p>
      </div>
      {track && nextAt !== null && now !== null &&
        <progress max={nextAt - track.startedAt} value={Math.max(0, now - track.startedAt)} aria-label="Played" />}
    </section>
  );
}

function Events({ events, total, now }: { events: FeedEvent[] | null; total: number; now: number | null }) {
  const coming = (events ?? []).filter(({ timestamp_utc }) => now === null || timestamp_utc * 1000 >= now);
  return (
    <section className="card list">
      <h2 className="title">Coming events <span className="soft">{events && `${coming.length} of ${total}`}</span></h2>
      <div className="table">
        <table>
          <thead><tr><th>Time</th><th className="narrow">In</th><th>What</th><th>Folder</th><th className="narrow">Starts</th></tr></thead>
          <tbody>
            {coming.map((item, i) => {
              const at = item.timestamp_utc * 1000;
              const { name, folder } = splitPath(item.event.fichero ?? item.event.name);
              const newDay = i === 0 ? now !== null && day(at) !== day(now) : day(at) !== day(coming[i - 1].timestamp_utc * 1000);
              return (
                <Fragment key={`${item.unique_id}-${item.timestamp_utc}`}>
                  {newDay && <tr className="day"><th colSpan={5} scope="rowgroup">{day(at)}</th></tr>}
                  <tr>
                    <td className="narrow time">{clockTime(at)}</td>
                    <td className="narrow time soft">{now !== null && i < 5 ? formatTime((at - now) / 1000) : ''}</td>
                    <td>{name}</td>
                    <td className="soft">{folder}</td>
                    <td className="narrow soft">{name.startsWith('Announce:') ? '' : item.event.now === 1 ? 'on time' : 'after the track'}</td>
                  </tr>
                </Fragment>
              );
            })}
            {!coming.length && <tr><td colSpan={5} className="soft">{events ? 'No coming events' : 'Waiting for the events…'}</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
