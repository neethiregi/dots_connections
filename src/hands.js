// Thin wrapper around MediaPipe Tasks Vision HandLandmarker.
// Loads the WASM and model from CDN so there's no build step.

import {
  FilesetResolver,
  HandLandmarker,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";

const WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

export async function createHandTracker() {
  const vision = await FilesetResolver.forVisionTasks(WASM_URL);
  const landmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: MODEL_URL,
      delegate: "GPU",
    },
    runningMode: "VIDEO",
    numHands: 1,
    minHandDetectionConfidence: 0.5,
    minHandPresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });

  return {
    /**
     * Run detection for the current video frame.
     * Returns the first hand's normalized landmarks (array of 21 {x, y, z})
     * or null if no hand is visible.
     */
    detect(video, timestampMs) {
      if (!video || video.readyState < 2) return null;
      const result = landmarker.detectForVideo(video, timestampMs);
      if (!result || !result.landmarks || result.landmarks.length === 0) {
        return null;
      }
      return {
        landmarks: result.landmarks[0],
        handedness: result.handedness?.[0]?.[0]?.categoryName ?? "Unknown",
      };
    },
    close() {
      landmarker.close();
    },
  };
}

// Landmark index reference (MediaPipe standard):
// 0  wrist
// 4  thumb tip
// 5  index MCP   8  index tip
// 9  middle MCP 12 middle tip
// 13 ring MCP   16 ring tip
// 17 pinky MCP  20 pinky tip
export const LM = {
  WRIST: 0,
  THUMB_TIP: 4,
  THUMB_IP: 3,
  INDEX_MCP: 5,
  INDEX_PIP: 6,
  INDEX_TIP: 8,
  MIDDLE_MCP: 9,
  MIDDLE_PIP: 10,
  MIDDLE_TIP: 12,
  RING_MCP: 13,
  RING_PIP: 14,
  RING_TIP: 16,
  PINKY_MCP: 17,
  PINKY_PIP: 18,
  PINKY_TIP: 20,
};
