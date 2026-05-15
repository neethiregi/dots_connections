// “Dandelion clock” burst: seeds drift upward with turbulence and fade.

function polygonCentroid(points) {
  let x = 0;
  let y = 0;
  for (const p of points) {
    x += p.x;
    y += p.y;
  }
  const n = points.length;
  return { x: x / n, y: y / n };
}

function pointInPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const denom = yj - yi || 1e-9;
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / denom + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Points along polygon edges, roughly every `stepPx` pixels */
function samplePolygonEdges(points, stepPx) {
  const out = [];
  const n = points.length;
  if (n < 2) return out;

  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(len / stepPx));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push({
        x: a.x + dx * t + (Math.random() - 0.5) * 2,
        y: a.y + dy * t + (Math.random() - 0.5) * 2,
      });
    }
  }
  return out;
}

/** Random interior samples inside bbox, rejected outside polygon */
function sampleInterior(points, bbox, targetCount) {
  const out = [];
  if (points.length < 3 || bbox.w <= 0 || bbox.h <= 0) return out;

  let tries = 0;
  const maxTries = targetCount * 14;
  while (out.length < targetCount && tries < maxTries) {
    tries++;
    const x = bbox.x + Math.random() * bbox.w;
    const y = bbox.y + Math.random() * bbox.h;
    if (pointInPolygon(x, y, points)) {
      out.push({ x, y });
    }
  }
  return out;
}

function sampleOpenPolyline(points, stepPx) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(len / stepPx));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push({
        x: a.x + dx * t,
        y: a.y + dy * t,
      });
    }
  }
  return out;
}

function pushSeed(arr, pos, centroid, palette) {
  const dx = pos.x - centroid.x;
  const dy = pos.y - centroid.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = dx / len;
  const ny = dy / len;

  const gust = 2.2 + Math.random() * 5.5;
  const chaos = 4.2;

  arr.push({
    x: pos.x,
    y: pos.y,
    vx: nx * gust + (Math.random() - 0.5) * chaos,
    vy: ny * gust + (Math.random() - 0.5) * chaos - 2.4,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.22,
    stem: 7 + Math.random() * 14,
    fluffRx: 2.8 + Math.random() * 5,
    fluffRy: 1.6 + Math.random() * 3,
    life: 1,
    color: palette[(Math.random() * palette.length) | 0],
    wobble: Math.random() * Math.PI * 2,
  });
}

const DEFAULT_SEED_PALETTE = [
  "rgba(255, 252, 245, 0.92)",
  "rgba(240, 228, 210, 0.88)",
  "rgba(220, 235, 220, 0.85)",
];

export class DandelionSwarm {
  constructor() {
    /** @type {object[]} */
    this.particles = [];
    this._lastNow = 0;
  }

  get busy() {
    return this.particles.length > 0;
  }

  /**
   * Explode the current stroke into floating seeds.
   * @param {{x:number,y:number}[]} points
   * @param {{x:number,y:number,w:number,h:number}} bbox from Shape.bbox()
   * @param {string[]} seedPalette rgba strings
   */
  burst(points, bbox, seedPalette) {
    const palette = seedPalette?.length ? seedPalette : DEFAULT_SEED_PALETTE;

    if (points.length >= 3) {
      const centroid = polygonCentroid(points);
      const edge = samplePolygonEdges(points, 6);
      const interiorTarget = Math.min(
        220,
        Math.max(40, Math.floor((bbox.w * bbox.h) / 9000)),
      );
      const interior = sampleInterior(points, bbox, interiorTarget);

      for (const p of edge) pushSeed(this.particles, p, centroid, palette);
      for (const p of interior) pushSeed(this.particles, p, centroid, palette);
    } else if (points.length === 2) {
      const mid = {
        x: (points[0].x + points[1].x) / 2,
        y: (points[0].y + points[1].y) / 2,
      };
      const linePts = sampleOpenPolyline(points, 10);
      for (const p of linePts) pushSeed(this.particles, p, mid, palette);
    } else if (points.length === 1) {
      const p0 = points[0];
      const fake = { x: p0.x + 1, y: p0.y };
      pushSeed(this.particles, p0, fake, palette);
      pushSeed(this.particles, { x: p0.x - 3, y: p0.y + 2 }, fake, palette);
    }

    const cap = 520;
    if (this.particles.length > cap) {
      this.particles.splice(0, this.particles.length - cap);
    }
  }

  /** @param {number} nowMs */
  tick(nowMs) {
    if (!this._lastNow) this._lastNow = nowMs;
    const dt = Math.min(48, Math.max(8, nowMs - this._lastNow));
    this._lastNow = nowMs;

    const drag = Math.pow(0.987, dt / 16.67);
    const buoy = -0.11 * (dt / 16.67);
    const turb = 0.42 * (dt / 16.67);

    for (const p of this.particles) {
      p.vx *= drag;
      p.vy *= drag;
      p.vy += buoy;
      p.wobble += dt * 0.004;
      p.vx += Math.sin(p.wobble) * 0.06 * (dt / 16.67);
      p.vy += Math.cos(p.wobble * 1.3) * 0.05 * (dt / 16.67);
      p.vx += (Math.random() - 0.5) * turb;
      p.vy += (Math.random() - 0.5) * turb;

      p.x += p.vx * (dt / 16.67);
      p.y += p.vy * (dt / 16.67);
      p.angle += p.spin * (dt / 16.67);

      p.life -= (dt / 1000) / 2.85;
    }

    this.particles = this.particles.filter((p) => p.life > 0);
  }

  draw(ctx) {
    for (const p of this.particles) {
      const a = Math.max(0, Math.min(1, p.life));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);

      // parachute (fluff)
      ctx.globalAlpha = a * 0.95;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, -p.stem * 0.35, p.fluffRx, p.fluffRy, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = a * 0.35;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
      ctx.lineWidth = 0.7;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.ellipse(0, -p.stem * 0.35, p.fluffRx * 0.85, p.fluffRy * 0.78, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // stem
      ctx.globalAlpha = a * 0.55;
      ctx.strokeStyle = "rgba(180, 170, 155, 0.85)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -p.stem * 0.15);
      ctx.quadraticCurveTo(1.5, p.stem * 0.35, 0.5, p.stem);
      ctx.stroke();

      ctx.restore();
    }
  }
}
