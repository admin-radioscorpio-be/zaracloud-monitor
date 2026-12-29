/**
 * The clock of the zaracloud pod, followed over the network.
 *
 * Every message carries the time it was sent, but arrives a bit later, and not
 * always equally late. So: take the fastest of the last minute (the least
 * delayed), and add the travel time, measured by sending something the server
 * echoes. In between, the time runs on this computer's own steady clock.
 */
const WINDOW = 60;
/** Correct by at most this many ms per message, so the seconds never visibly jump. */
const STEP = 5;

export class ServerClock {
  private samples: number[] = [];
  private trips: number[] = [];
  private offset: number | null = null;

  /** A message that the server sent at `sent` (ms) arrived at `now` (this computer's steady clock). */
  message(sent: number, now: number) {
    this.samples = [...this.samples, sent - now].slice(-WINDOW);
    const target = Math.max(...this.samples) + (this.trips.length ? Math.min(...this.trips) / 2 : 0);
    const change = this.offset === null ? Infinity : target - this.offset;
    if (Math.abs(change) > 250) {
      // First message, or a clock was set: start again from here.
      this.samples = [sent - now];
      this.offset = this.offset === null ? target : sent - now;
    } else {
      this.offset! += Math.max(-STEP, Math.min(STEP, change));
    }
  }

  /** An echo came back after `ms`. */
  roundTrip(ms: number) { this.trips = [...this.trips, ms].slice(-WINDOW / 5); }

  /** The time in the pod, in ms, or null when nothing was received yet. */
  at(now: number): number | null { return this.offset === null ? null : now + this.offset; }
}
