# Hand-Gesture Shape Filter

A single-page web experience: drop dots in the air with your index fingertip,
they connect into a closed shape, pinch to cycle vintage translucent filters,
and blow into the microphone to scatter the shape like dandelion seeds.

## Run

You need a tiny static server because the browser only allows the camera and
the MediaPipe WASM to load over `http://` (not the `file://` protocol).

Pick whichever you have:

```bash
# Node
npx serve .

# Python 3
python -m http.server 8000
```

Then open the URL it prints (e.g. `http://localhost:3000` or
`http://localhost:8000`) and click **Enable camera & microphone & start**.
If you deny the microphone, the app still runs — press **D** to trigger the
same scatter effect.

## Gestures

- **Hold** your index fingertip still for ~½ second to drop a dot. A small
  ring fills around the fingertip cursor as confirmation.
- **Pinch** thumb + index together to cycle to the next filter.
- **Open palm** (5 fingers extended) for ~½ second, or press **R**, to clear
  all dots.
- **Blow** toward the mic (sustained puff). With at least two dots drawn, the
  stroke bursts into translucent seeds that float away; the shape is cleared.
  Press **D** to fire the same burst without audio.

## Filters

Ten translucent vintage-inspired presets in [`src/filters.js`](src/filters.js).
Gradients stay soft and see-through; layers combine dense ornamental geometry
(radial arc ticks, nested rings, eight-point stars, offset lattices, fine grids,
lacework halftone, quatrefoil) with organic waves, ripples, and meander bands.
Each preset defines a `seedPalette` tint for dandelion fluff.

Blow detection lives in [`src/blow.js`](src/blow.js); particles in
[`src/dandelion.js`](src/dandelion.js).

## Tuning

Gesture thresholds live at the top of [`src/gestures.js`](src/gestures.js):

- `PINCH_PX` – pixel distance between thumb & index tips that counts as a pinch
- `DWELL_MS` – how long to hold still to drop a dot
- `DWELL_RADIUS` – how much the fingertip can wander while dwelling
- `PALM_CLEAR_MS` – how long an open palm must be held to clear

## Tech

- [MediaPipe Tasks – Hand Landmarker](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker) (WASM, loaded from CDN)
- Plain HTML / ES-module JS / Canvas2D — no build step

## Browser support

Chrome and Edge work best. Safari is OK but the WASM cold-start is slower.
The page needs camera permission (and microphone if you want blow-to-scatter).
If you've previously denied either, reset permissions in your browser's site
settings.
