# zaracloud-monitor

What is happening inside zaracloud right now: its clock, the current track and the coming events. The studio uses it to know when to start. Public and read-only.

- https://monitor.radioscorpio.be: the live radio
- https://monitor.radioscorpio.be/?instance=zara: the test cluster

The page comes from GitHub Pages; `/ws` goes through the Cloudflare tunnel of the cluster to port 6789 of zaracloud.

- **Clock** (`src/clock.ts`): the time in the pod, corrected for the network delay. Not the time of this computer.
- **"Next one starts in"**: the end of the track minus the `~` number in its file name (`Name~4.mp3`: 4 seconds before the end), or earlier when an event cuts in on time.
- **"after the track"**: that event waits until the current track is done.

`npm run dev` runs it locally with the live feed. A push to `main` tests, builds and publishes.
