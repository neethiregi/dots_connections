// Pure-ish gesture state machine. Consumes normalized hand landmarks
// (0..1 image-space) plus the canvas size, and emits high-level events
// each frame:
//
//   {
//     tip: { x, y } | null    pixel coords of the index fingertip (already
//                              mirrored to match the on-screen video)
//     placeDot: bool          true on the frame the dwell threshold is met
//     pinchEdge: bool         true on the frame a pinch first registers
//     clear:    bool          true on the frame the open-palm hold completes
//     dwellProgress: 0..1     for drawing the cursor's progress ring
//     pinching: bool          live pinch state (for cursor styling)
//     openPalm: bool          live open-palm state (for cursor styling)
//   }
//
// All thresholds are tunable here.

import { LM } from "./hands.js";

// ---- Tunable constants -----------------------------------------------------

export const PINCH_PX = 42;        // thumb<->index distance for a pinch
export const DWELL_MS = 500;       // hold-still duration to drop a dot
export const DWELL_RADIUS_PX = 28; // wander tolerance while dwelling
export const PALM_CLEAR_MS = 600;  // open-palm hold to clear all dots
export const RE_DWELL_MS = 250;    // cool-down before another dot can drop

// ---------------------------------------------------------------------------

export function createGestureState() {
  return {
    // pinch
    wasPinching: false,
    // dwell
    dwellOriginPx: null,
    dwellStart: 0,
    lastPlacedAt: -Infinity,
    dotPlacedThisDwell: false,
    // open palm
    palmStart: 0,
    paleClearedThisHold: false,
  };
}

function dist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

// A finger is "extended" when its tip is meaningfully farther from the wrist
// than its PIP joint -- robust to hand size & rotation.
function isExtended(landmarks, tipIdx, pipIdx) {
  const w = landmarks[LM.WRIST];
  return dist(landmarks[tipIdx], w) > dist(landmarks[pipIdx], w) * 1.05;
}

function isOpenPalm(landmarks) {
  return (
    isExtended(landmarks, LM.INDEX_TIP, LM.INDEX_PIP) &&
    isExtended(landmarks, LM.MIDDLE_TIP, LM.MIDDLE_PIP) &&
    isExtended(landmarks, LM.RING_TIP, LM.RING_PIP) &&
    isExtended(landmarks, LM.PINKY_TIP, LM.PINKY_PIP) &&
    isExtended(landmarks, LM.THUMB_TIP, LM.THUMB_IP)
  );
}

/**
 * Update the gesture state for one frame.
 *
 * @param {object} state         from createGestureState()
 * @param {Array|null} landmarks normalized landmarks or null (no hand)
 * @param {number} now           performance.now() timestamp in ms
 * @param {number} cssWidth      on-screen canvas width in CSS pixels
 * @param {number} cssHeight     on-screen canvas height in CSS pixels
 */
export function updateGestures(state, landmarks, now, cssWidth, cssHeight) {
  if (!landmarks) {
    // hand disappeared -> reset transient state
    state.wasPinching = false;
    state.dwellOriginPx = null;
    state.dotPlacedThisDwell = false;
    state.palmStart = 0;
    state.paleClearedThisHold = false;
    return {
      tip: null,
      placeDot: false,
      pinchEdge: false,
      clear: false,
      dwellProgress: 0,
      pinching: false,
      openPalm: false,
    };
  }

  // Mirror x because the <video> is flipped horizontally for selfie view.
  const tipNorm = landmarks[LM.INDEX_TIP];
  const thumbNorm = landmarks[LM.THUMB_TIP];
  const tipPx = {
    x: (1 - tipNorm.x) * cssWidth,
    y: tipNorm.y * cssHeight,
  };
  const thumbPx = {
    x: (1 - thumbNorm.x) * cssWidth,
    y: thumbNorm.y * cssHeight,
  };

  // ---- Pinch (edge-triggered) --------------------------------------------
  const pinchDistPx = dist(tipPx, thumbPx);
  const pinching = pinchDistPx < PINCH_PX;
  const pinchEdge = pinching && !state.wasPinching;
  state.wasPinching = pinching;

  // ---- Open-palm clear (held) --------------------------------------------
  const openPalm = isOpenPalm(landmarks);
  let clear = false;
  if (openPalm) {
    if (state.palmStart === 0) state.palmStart = now;
    if (
      !state.paleClearedThisHold &&
      now - state.palmStart >= PALM_CLEAR_MS
    ) {
      clear = true;
      state.paleClearedThisHold = true;
    }
  } else {
    state.palmStart = 0;
    state.paleClearedThisHold = false;
  }

  // ---- Dwell-to-place ----------------------------------------------------
  // Pinching or open-palm should suppress dwell so the user doesn't
  // accidentally drop a dot while doing something else.
  let dwellProgress = 0;
  let placeDot = false;
  const suppressDwell =
    pinching || openPalm || now - state.lastPlacedAt < RE_DWELL_MS;

  if (suppressDwell) {
    state.dwellOriginPx = null;
    state.dotPlacedThisDwell = false;
  } else {
    if (
      state.dwellOriginPx &&
      dist(tipPx, state.dwellOriginPx) < DWELL_RADIUS_PX
    ) {
      const held = now - state.dwellStart;
      dwellProgress = Math.min(1, held / DWELL_MS);
      if (held >= DWELL_MS && !state.dotPlacedThisDwell) {
        placeDot = true;
        state.dotPlacedThisDwell = true;
        state.lastPlacedAt = now;
      }
    } else {
      state.dwellOriginPx = tipPx;
      state.dwellStart = now;
      state.dotPlacedThisDwell = false;
    }
  }

  return {
    tip: tipPx,
    placeDot,
    pinchEdge,
    clear,
    dwellProgress,
    pinching,
    openPalm,
  };
}
