/** Which zaracloud to show. Only these names: a link can never point the page at another server. */
export interface Instance { host: string; test: boolean }

const LIVE = (own: string): Instance => ({ host: own, test: false });
const ZARA: Instance = { host: 'zara.radioscorpio.be', test: true };

/** ?instance=zara is the test cluster; pi.radioscorpio.be is its old name. Anything else is the live one. */
export function instanceOf(search: string, own: string): Instance {
  const name = new URLSearchParams(search).get('instance');
  return name === 'zara' || name === 'pi.radioscorpio.be' ? ZARA : LIVE(own);
}
