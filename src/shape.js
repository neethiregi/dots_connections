// Shape: a sequence of dots that auto-close into a filled polygon.
//
// Once 3+ points exist the polygon is rendered with the current filter
// (clipped to its outline). Below 3 points only the dots and edges are
// drawn, so the user sees the in-progress sketch.
//
// drawCursor is also exported here because it shares the same canvas/scale.

export class Shape {
  constructor() {
    /** @type {{x:number,y:number}[]} */
    this.points = [];
  }

  addPoint(x, y) {
    this.points.push({ x, y });
  }

  clear() {
    this.points = [];
  }

  get count() {
    return this.points.length;
  }

  bbox() {
    if (this.points.length === 0) {
      return { x: 0, y: 0, w: 0, h: 0 };
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of this.points) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    // Slight padding so patterns extend cleanly past the polygon edge.
    const pad = 4;
    return {
      x: minX - pad,
      y: minY - pad,
      w: maxX - minX + pad * 2,
      h: maxY - minY + pad * 2,
    };
  }

  tracePolygonPath(ctx) {
    const pts = this.points;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
  }

  draw(ctx, filter) {
    if (this.points.length >= 3) {
      ctx.save();
      this.tracePolygonPath(ctx);
      ctx.clip();
      filter.drawInto(ctx, this.points, this.bbox());
      ctx.restore();

      // Subtle outline so the shape edge reads even on busy patterns.
      ctx.save();
      this.tracePolygonPath(ctx);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(255, 252, 245, 0.42)";
      ctx.stroke();
      ctx.restore();
    } else if (this.points.length === 2) {
      // just a line so the user sees what's accumulating
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.points[0].x, this.points[0].y);
      ctx.lineTo(this.points[1].x, this.points[1].y);
      ctx.stroke();
      ctx.restore();
    }

    this._drawDots(ctx);
  }

  _drawDots(ctx) {
    ctx.save();
    for (let i = 0; i < this.points.length; i++) {
      const p = this.points[i];
      // outer halo
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
      ctx.fill();
      // inner dot
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      // first dot gets a ring to mark the start
      if (i === 0 && this.points.length >= 2) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

/**
 * Draw the fingertip cursor with a dwell progress ring.
 * Called every frame while a hand is visible.
 */
export function drawCursor(ctx, x, y, dwellProgress, pinching, openPalm) {
  ctx.save();

  const baseR = 14;
  const ringR = 22;

  // soft glow
  const grad = ctx.createRadialGradient(x, y, 0, x, y, ringR + 8);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.28)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, ringR + 8, 0, Math.PI * 2);
  ctx.fill();

  // background ring (track)
  ctx.beginPath();
  ctx.arc(x, y, ringR, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
  ctx.stroke();

  // dwell progress arc
  if (dwellProgress > 0) {
    ctx.beginPath();
    ctx.arc(
      x,
      y,
      ringR,
      -Math.PI / 2,
      -Math.PI / 2 + dwellProgress * Math.PI * 2,
    );
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#ffffff";
    ctx.lineCap = "round";
    ctx.stroke();
  }

  // center dot
  ctx.beginPath();
  ctx.arc(x, y, baseR * 0.32, 0, Math.PI * 2);
  ctx.fillStyle = pinching
    ? "#ffd400"
    : openPalm
      ? "#7affb0"
      : "#ffffff";
  ctx.fill();

  // pinch indicator: extra outline
  if (pinching) {
    ctx.beginPath();
    ctx.arc(x, y, ringR + 6, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255, 212, 0, 0.85)";
    ctx.stroke();
  }

  ctx.restore();
}
