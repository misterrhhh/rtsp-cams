# RTSP Cameras in React with Low Delay

This starter project is set up for the lowest practical browser latency:

`RTSP cameras -> MediaMTX -> WebRTC -> React dashboard`

The React app does **not** read RTSP directly. MediaMTX pulls each RTSP feed and exposes a browser-friendly WebRTC player page, which the dashboard embeds for each tile.

## Why this shape

- Browsers do not natively play RTSP.
- HLS is easier, but usually adds seconds of delay.
- MediaMTX can proxy RTSP and expose WebRTC/WHEP for sub-second playback.
- This version assumes one RTSP stream per camera to keep setup simple.

MediaMTX docs used for this setup:

- Read streams over WebRTC/WHEP: https://mediamtx.org/docs/usage/read
- Embed streams in a website: https://mediamtx.org/docs/usage/embed-streams-in-a-website
- WebRTC connectivity and codec notes: https://mediamtx.org/docs/usage/webrtc-specific-features
- Docker install and configuration overrides: https://mediamtx.org/docs/kickoff/install and https://mediamtx.org/docs/usage/configuration

## Recommended topology

If one computer converts the RTSP feeds and a different computer shows the dashboard, use this layout:

- Computer A runs MediaMTX and receives the 10 RTSP camera feeds.
- Computer B opens the React dashboard in the browser.
- Computer B connects to Computer A over the LAN for the browser-ready feeds.

Example:

- Computer A IP: `192.168.1.50`
- Camera RTSP URL: `rtsp://192.168.1.201:554/stream1`
- Browser-ready feed URL: `http://192.168.1.50:8889/cam01`

In that setup, `127.0.0.1` is wrong for WebRTC host discovery. Use the LAN IP of Computer A instead.

## Quick start

### Option A: Native Windows run

This is the easiest option if `docker` is not installed.

1. Copy `.env.example` to `.env`.
2. Replace every `CAM##_RTSP` value with your real camera URLs.
3. Set `WEBRTC_ADDITIONAL_HOSTS` to the LAN IP or hostname of the machine running MediaMTX.
4. Set `VITE_MEDIAMTX_BASE_URL` to that same machine and port, for example `http://192.168.1.50:8889`.
5. If the dashboard runs on another computer, make sure that computer can reach port `8889` on the MediaMTX machine.

Example:

```env
WEBRTC_ADDITIONAL_HOSTS=192.168.1.50
VITE_MEDIAMTX_BASE_URL=http://192.168.1.50:8889
CAM01_RTSP=rtsp://admin:password@192.168.1.201:554/stream1
```

6. Install MediaMTX for Windows:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-mediamtx.ps1
```

7. Start MediaMTX:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\start-mediamtx.ps1
```

8. In a second terminal, install frontend dependencies and start the React app:

```bash
npm install
npm run dev
```

9. Open the app at `http://localhost:5173` on the computer that will display the dashboard.

### Option B: Docker

If Docker Desktop is installed, you can still use Compose instead.

1. Copy `.env.example` to `.env`.
2. Fill in the same camera values as above.
3. Start MediaMTX:

```bash
docker compose up -d mediamtx
```

4. Start the frontend:

```bash
npm install
npm run dev
```

## Frontend config

Edit `public/cameras.json` to control the labels and stream path names shown in the dashboard.

Example:

```json
{
  "id": "cam01",
  "name": "Front Gate",
  "group": "Perimeter",
  "path": "cam01"
}
```

Those path names must match the MediaMTX path names created by the environment variables in `docker-compose.yml` or `scripts/start-mediamtx.ps1`:

- `MTX_PATHS_CAM01_SOURCE` -> `cam01`

## Performance notes

- Keep cameras on H.264 whenever possible. Browser codec support is best there.
- Use GOP/keyframe interval around 1 second on the cameras if configurable.
- Disable audio on the camera if you do not need it.
- If playback is smooth locally but not remotely, your `WEBRTC_ADDITIONAL_HOSTS` or `VITE_MEDIAMTX_BASE_URL` value is probably wrong.
- Ten full-resolution streams at once can still be heavy, so keep each camera bitrate reasonable.

## Useful URLs

- MediaMTX browser player for one stream:
  - `http://192.168.1.50:8889/cam01`
- MediaMTX WHEP endpoint for one stream:
  - `http://192.168.1.50:8889/cam01/whep`
- RTSP path exposed by MediaMTX:
  - `rtsp://192.168.1.50:8554/cam01`
