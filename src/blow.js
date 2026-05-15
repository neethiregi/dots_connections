// Detects blowing into the mic. Uses AnalyserNode on the camera stream audio.
//
// Important: `AudioContext` must be created + resumed during the same user
// gesture as the Start click (before any await). Otherwise browsers keep the
// context `suspended` and no samples arrive — pass `audioContextFromGesture`
// from main.js.

export function createBlowDetector(mediaStream, audioContextFromGesture = null) {
  const audioTracks = mediaStream.getAudioTracks();
  if (!audioTracks.length) {
    return {
      resume: async () => {},
      update: () => false,
      close: () => {},
    };
  }

  const audioCtx = audioContextFromGesture || new AudioContext();
  const ownsAudioContext = audioContextFromGesture == null;

  const source = audioCtx.createMediaStreamSource(mediaStream);
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.22;

  source.connect(analyser);

  const timeFloat = new Float32Array(analyser.fftSize);
  const freq = new Uint8Array(analyser.frequencyBinCount);

  /** Noise floor — adapts upward slowly, downward faster when loud */
  let baseline = 0.006;
  let streak = 0;
  let peakStreak = 0;
  let lastFire = 0;
  let resumeNudge = 0;

  const COOLDOWN_MS = 850;
  /** Frames RMS must stay above threshold */
  const RMS_STREAK = 3;
  /** Sharp puff — transient peaks from air hitting capsule */
  const PEAK_STREAK = 2;
  const PEAK_TRIGGER = 0.038;

  function analyzeSamples() {
    analyser.getFloatTimeDomainData(timeFloat);
    let sumSq = 0;
    let peak = 0;
    for (let i = 0; i < timeFloat.length; i++) {
      const v = timeFloat[i];
      const a = Math.abs(v);
      if (a > peak) peak = a;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / timeFloat.length);

    analyser.getByteFrequencyData(freq);
    let bandMean = 0;
    for (let i = 0; i < freq.length; i++) bandMean += freq[i];
    bandMean /= freq.length;

    return { rms, peak, bandMean };
  }

  return {
    async resume() {
      if (audioCtx.state === "suspended") await audioCtx.resume();
    },

    /**
     * @param {number} nowMs performance.now()
     */
    update(nowMs) {
      // Keep trying to run — gesture-primed ctx usually stays running here.
      if (audioCtx.state !== "running") {
        resumeNudge++;
        if (resumeNudge % 15 === 0) void audioCtx.resume();
        return false;
      }
      resumeNudge = 0;

      if (nowMs - lastFire < COOLDOWN_MS) {
        streak = 0;
        peakStreak = 0;
        return false;
      }

      const { rms, peak, bandMean } = analyzeSamples();

      baseline =
        rms > baseline ? baseline * 0.92 + rms * 0.08 : baseline * 0.997 + rms * 0.003;

      const thresh = Math.max(0.013, baseline * 2.35 + 0.007);

      const windy =
        rms > thresh &&
        (bandMean > 1.2 || rms > thresh * 1.05 || peak > PEAK_TRIGGER * 0.85);

      const puff = peak > PEAK_TRIGGER && rms > 0.008;

      streak = windy ? streak + 1 : 0;
      peakStreak = puff ? peakStreak + 1 : 0;

      const fired =
        streak >= RMS_STREAK ||
        peakStreak >= PEAK_STREAK;

      if (fired) {
        lastFire = nowMs;
        streak = 0;
        peakStreak = 0;
        return true;
      }
      return false;
    },

    close() {
      try {
        source.disconnect();
      } catch {
        /* ignore */
      }
      if (ownsAudioContext) {
        audioCtx.close();
      }
    },
  };
}
