/** 58:15, or 1:02:03 from an hour on. */
export function formatTime(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** 'S:\\01 - jingles\\x\\Name~3.mp3' -> name 'Name', folder '01 - jingles / x'. */
export function splitPath(path: string): { name: string; folder: string } {
  if (/^https?:/.test(path)) return { name: `Live: ${path.split('/').pop()}`, folder: path };
  const parts = path.replace(/^\/Volumes\/Caribou\/Scorpio\//, '').split(/[\\/]+/).filter(Boolean);
  if (/^[A-Z]:$/i.test(parts[0] ?? '')) parts.shift();
  const file = parts.pop() ?? '';
  // ~3 is the number of seconds at which the next track may start.
  return { name: file.replace(/(~\d+(\.\d+)?)?\.\w{2,4}$/, ''), folder: parts.join(' / ') };
}

/** 'Name~3.mp3': the next track starts 3 seconds before the end of this one. */
export const leadSeconds = (path: string) => Number(/~(\d+(\.\d+)?)\.\w+$/.exec(path)?.[1] ?? 0);

const ZONE = 'Europe/Brussels';
export const clock = (ms: number) => new Date(ms).toLocaleTimeString('en-GB', { timeZone: ZONE });
export const day = (ms: number) =>
  new Date(ms).toLocaleDateString('en-GB', { timeZone: ZONE, weekday: 'long', day: 'numeric', month: 'long' });
