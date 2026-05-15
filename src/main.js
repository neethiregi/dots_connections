// Entry point. Wires together: camera (+ mic) -> hand tracker -> gestures ->
// shape + filters + optional dandelion burst on blow.

import { createHandTracker } from "./hands.js";
import { createGestureState, updateGestures } from "./gestures.js";
import { Shape, drawCursor } from "./shape.js";
import { FILTERS, seedPaletteFor } from "./filters.js";
import { createBlowDetector } from "./blow.js";
import { DandelionSwarm } from "./dandelion.js";
import { setDotCount, setStatus, hideOverlay, onStart } from "./ui.js";

const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let cssWidth = 0;
let cssHeight = 0;

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cssWidth = window.innerWidth;
  cssHeight = window.innerHeight;
  canvas.width = Math.round(cssWidth * dpr);
  canvas.height = Math.round(cssHeight * dpr);
  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${cssHeight}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

const shape = new Shape();
const gestureState = createGestureState();
const swarm = new DandelionSwarm();

let filterIndex = 0;
let tracker = null;
/** @type {ReturnType<typeof createBlowDetector> | null} */
let blowDetector = null;

/**
 * Must run synchronously inside the Start-button handler *before* the first
 * `await`, otherwise the AudioContext stays suspended and blow detection never
 * receives samples (browser autoplay / gesture policy).
 */
let gestureAudioContext = null;
function primeAudioFromUserGesture() {
  gestureAudioContext ??= new AudioContext();
  void gestureAudioContext.resume();
}

setDotCount(0);

function triggerDandelionBurst() {
  if (shape.count < 2) return;
  const pts = shape.points.map((p) => ({ x: p.x, y: p.y }));
  const bbox = shape.bbox();
  swarm.burst(pts, bbox, seedPaletteFor(FILTERS[filterIndex]));
  shape.clear();
}

async function openCameraStream() {
  const videoOpts = {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    facingMode: "user",
  };
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: videoOpts,
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
  } catch (firstErr) {
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: videoOpts,
        audio: false,
      });
    } catch {
      throw firstErr;
    }
  }
}

onStart(async () => {
  primeAudioFromUserGesture();

  setStatus("");
  let stream;
  try {
    stream = await openCameraStream();
    video.srcObject = stream;
    await video.play();
  } catch (err) {
    setStatus(
      "Couldn't access the camera. Check the browser permission and reload.",
    );
    throw err;
  }

  blowDetector = createBlowDetector(stream, gestureAudioContext);
  setStatus("");
  try {
    await gestureAudioContext?.resume();
    await blowDetector.resume();
  } catch {
    /* mic-only failure is OK */
  }

  setStatus("");
  try {
    tracker = await createHandTracker();
  } catch (err) {
    setStatus("Failed to load the hand tracking model. " + err.message);
    throw err;
  }

  setStatus("");
  hideOverlay();
  requestAnimationFrame(loop);
});

function loop(now) {
  ctx.clearRect(0, 0, cssWidth, cssHeight);

  let landmarks = null;
  if (tracker) {
    const res = tracker.detect(video, now);
    if (res) landmarks = res.landmarks;
  }

  const ev = updateGestures(
    gestureState,
    landmarks,
    now,
    cssWidth,
    cssHeight,
  );

  if (ev.clear) {
    shape.clear();
  }
  if (ev.placeDot && ev.tip) {
    shape.addPoint(ev.tip.x, ev.tip.y);
  }
  if (ev.pinchEdge) {
    filterIndex = (filterIndex + 1) % FILTERS.length;
  }

  if (blowDetector?.update(now)) {
    triggerDandelionBurst();
  }

  swarm.tick(now);

  shape.draw(ctx, FILTERS[filterIndex]);
  swarm.draw(ctx);
  setDotCount(shape.count);

  if (ev.tip) {
    drawCursor(
      ctx,
      ev.tip.x,
      ev.tip.y,
      ev.dwellProgress,
      ev.pinching,
      ev.openPalm,
    );
  }

  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (e) => {
  if (e.key === "r" || e.key === "R") {
    shape.clear();
  } else if (e.key === "d" || e.key === "D") {
    triggerDandelionBurst();
  } else if (e.key === " " || e.key === "Spacebar") {
    e.preventDefault();
    filterIndex = (filterIndex + 1) % FILTERS.length;
  }
});
