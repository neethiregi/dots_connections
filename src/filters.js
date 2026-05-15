// Filter presets — vintage translucent palettes, dense ornamental geometry,
// organic waves, plus `seedPalette` for dandelion particle tints.

function fillGradient(ctx, bbox, stops, type = "linear") {
  let g;
  if (type === "radial") {
    const cx = bbox.x + bbox.w / 2;
    const cy = bbox.y + bbox.h / 2;
    const r = Math.max(bbox.w, bbox.h) * 0.9;
    g = ctx.createRadialGradient(cx, cy, r * 0.015, cx, cy, r);
  } else {
    g = ctx.createLinearGradient(
      bbox.x,
      bbox.y,
      bbox.x + bbox.w,
      bbox.y + bbox.h,
    );
  }
  stops.forEach(([t, color]) => g.addColorStop(t, color));
  ctx.fillStyle = g;
  ctx.fillRect(bbox.x, bbox.y, bbox.w, bbox.h);
}

function centerOf(bbox) {
  return { x: bbox.x + bbox.w / 2, y: bbox.y + bbox.h / 2 };
}

// --- Ornamental geometry ----------------------------------------------------

function drawSunburst(ctx, bbox, rays, color, lineWidth, innerScale = 0.08) {
  const { x: cx, y: cy } = centerOf(bbox);
  const R = Math.hypot(bbox.w, bbox.h) * 0.72;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "butt";
  const step = (Math.PI * 2) / rays;
  for (let i = 0; i < rays; i++) {
    const a = i * step - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(
      cx + Math.cos(a) * (R * innerScale),
      cy + Math.sin(a) * (R * innerScale),
    );
    ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDiamondLattice(ctx, bbox, spacing, color, lineWidth) {
  const { x: x0, y: y0, w, h } = bbox;
  const span = Math.hypot(w, h) * 1.7;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  for (let i = -span; i < span; i += spacing) {
    ctx.beginPath();
    ctx.moveTo(x0 + i, y0 - span);
    ctx.lineTo(x0 + i + span, y0 + span);
    ctx.stroke();
  }
  for (let i = -span; i < span; i += spacing) {
    ctx.beginPath();
    ctx.moveTo(x0 + i, y0 + span);
    ctx.lineTo(x0 + i + span, y0 - span);
    ctx.stroke();
  }
  ctx.restore();
}

/** Extra diamond layer offset by half spacing */
function drawDiamondLatticeOffset(ctx, bbox, spacing, color, lineWidth) {
  ctx.save();
  ctx.translate(spacing * 0.35, spacing * 0.35);
  drawDiamondLattice(ctx, bbox, spacing, color, lineWidth);
  ctx.restore();
}

function drawHexGrid(ctx, bbox, size, color, lineWidth) {
  const w = size * Math.sqrt(3);
  const h = size * 2;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  const rows = Math.ceil(bbox.h / (h * 0.75)) + 4;
  const cols = Math.ceil(bbox.w / w) + 4;
  const startY = bbox.y - h * 2;
  const startX = bbox.x - w * 2;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ox = startX + c * w + (r % 2) * (w / 2);
      const oy = startY + r * (h * 0.75);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 6 + i * (Math.PI / 3);
        const px = ox + size * Math.cos(a);
        const py = oy + size * Math.sin(a);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCircleRosettes(ctx, bbox, spacing, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  const cols = Math.ceil(bbox.w / spacing) + 3;
  const rows = Math.ceil(bbox.h / spacing) + 3;
  for (let row = -2; row < rows; row++) {
    for (let col = -2; col < cols; col++) {
      const cx = bbox.x + col * spacing + (row % 2) * (spacing / 2);
      const cy = bbox.y + row * spacing * 0.866;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawQuatrefoilMesh(ctx, bbox, cell, color, lineWidth) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  const cols = Math.ceil(bbox.w / cell) + 3;
  const rows = Math.ceil(bbox.h / cell) + 3;
  const R = cell * 0.42;
  for (let r = -2; r < rows; r++) {
    for (let c = -2; c < cols; c++) {
      const cx = bbox.x + c * cell;
      const cy = bbox.y + r * cell;
      for (let q = 0; q < 4; q++) {
        const base = (q * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(cx, cy, R, base + 0.06, base + Math.PI / 2 - 0.06);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/** Fine square grid */
function drawSquareGrid(ctx, bbox, spacing, color, lineWidth) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  for (let x = bbox.x - spacing; x <= bbox.x + bbox.w + spacing; x += spacing) {
    ctx.moveTo(x, bbox.y - 2);
    ctx.lineTo(x, bbox.y + bbox.h + 2);
  }
  for (let y = bbox.y - spacing; y <= bbox.y + bbox.h + spacing; y += spacing) {
    ctx.moveTo(bbox.x - 2, y);
    ctx.lineTo(bbox.x + bbox.w + 2, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** Nested circular rings */
function drawConcentricRings(ctx, bbox, count, spacing, color, lineWidth) {
  const { x: cx, y: cy } = centerOf(bbox);
  const maxR = Math.hypot(bbox.w, bbox.h) * 0.62;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  for (let i = 1; i <= count; i++) {
    const R = (i / count) * maxR;
    ctx.beginPath();
    ctx.arc(cx, cy, R + (i % 2) * spacing * 0.12, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Eight-point star outline */
function drawStarBurst(ctx, bbox, R, color, lineWidth) {
  const { x: cx, y: cy } = centerOf(bbox);
  const rays = 8;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  const inner = R * 0.38;
  const outer = R;
  for (let i = 0; i <= rays * 2; i++) {
    const a = (i / (rays * 2)) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? outer : inner;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

/** Halftone dot field */
function drawHalftoneField(ctx, bbox, spacing, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  const cols = Math.ceil(bbox.w / spacing) + 3;
  const rows = Math.ceil(bbox.h / spacing) + 3;
  for (let row = -2; row < rows; row++) {
    for (let col = -2; col < cols; col++) {
      const ox = row % 2 === 0 ? 0 : spacing / 2;
      const cx = bbox.x + col * spacing + ox;
      const cy = bbox.y + row * spacing * 0.866;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Meandering square-wave trails */
function drawMeanderBands(ctx, bbox, amp, period, bandSpacing, color, lw) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "square";
  ctx.lineJoin = "round";
  let row = 0;
  for (
    let y = bbox.y + amp;
    y < bbox.y + bbox.h + amp;
    y += bandSpacing
  ) {
    ctx.beginPath();
    let x = bbox.x;
    let yy = y + (row % 2) * amp * 0.35;
    ctx.moveTo(x, yy);
    let dir = row % 2 === 0 ? 1 : -1;
    while (x < bbox.x + bbox.w) {
      const nx = Math.min(x + period / 2, bbox.x + bbox.w);
      ctx.lineTo(nx, yy);
      x = nx;
      if (x >= bbox.x + bbox.w) break;
      yy += amp * dir;
      dir *= -1;
      ctx.lineTo(x, yy);
    }
    row++;
    ctx.stroke();
  }
  ctx.restore();
}

// --- Organic / wavy ----------------------------------------------------------

function drawSineWaves(ctx, bbox, amp, wavelength, spacing, color, lineWidth, phase = 0) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  for (let y = bbox.y - amp * 3; y < bbox.y + bbox.h + amp * 3; y += spacing) {
    ctx.beginPath();
    for (let x = bbox.x; x <= bbox.x + bbox.w; x += 2) {
      const yy =
        y +
        Math.sin(((x + phase) / wavelength) * Math.PI * 2) * amp +
        Math.sin(((x + phase * 1.7) / (wavelength * 2.3)) * Math.PI * 2) *
          (amp * 0.42) +
        Math.sin(((x + phase * 0.4) / (wavelength * 5.1)) * Math.PI * 2) *
          (amp * 0.18);
      if (x === bbox.x) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawVerticalWaves(ctx, bbox, amp, wavelength, spacing, color, lineWidth, phase = 0) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  for (let x = bbox.x - amp * 3; x < bbox.x + bbox.w + amp * 3; x += spacing) {
    ctx.beginPath();
    for (let y = bbox.y; y <= bbox.y + bbox.h; y += 2) {
      const xx =
        x +
        Math.cos(((y + phase) / wavelength) * Math.PI * 2) * amp +
        Math.sin(((y + phase * 0.9) / (wavelength * 1.7)) * Math.PI * 2) *
          (amp * 0.25);
      if (y === bbox.y) ctx.moveTo(xx, y);
      else ctx.lineTo(xx, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawWavyRipples(ctx, bbox, baseSpacing, count, color, lineWidth) {
  const { x: cx, y: cy } = centerOf(bbox);
  const maxR = Math.hypot(bbox.w, bbox.h) * 0.58;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  for (let i = 1; i <= count; i++) {
    const baseR = (i / count) * maxR;
    ctx.beginPath();
    const segments = 112;
    for (let s = 0; s <= segments; s++) {
      const t = (s / segments) * Math.PI * 2;
      const wobble =
        Math.sin(t * 7 + i * 0.8) * baseSpacing * 0.38 +
        Math.cos(t * 4 - i * 0.55) * baseSpacing * 0.26 +
        Math.sin(t * 11 + i * 1.2) * baseSpacing * 0.12;
      const R = baseR + baseSpacing * i * 0.09 + wobble;
      const px = cx + Math.cos(t) * R;
      const py = cy + Math.sin(t) * R;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawRadialArcTicks(ctx, bbox, rings, ticksPerRing, color, lw) {
  const { x: cx, y: cy } = centerOf(bbox);
  const maxR = Math.hypot(bbox.w, bbox.h) * 0.65;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  for (let r = 1; r <= rings; r++) {
    const R = (r / rings) * maxR;
    const step = (Math.PI * 2) / ticksPerRing;
    for (let i = 0; i < ticksPerRing; i++) {
      const a0 = i * step + r * 0.08;
      const a1 = a0 + step * 0.42;
      ctx.beginPath();
      ctx.arc(cx, cy, R, a0, a1);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Default fluff colours if a preset omits `seedPalette`. */
const DEFAULT_SEED_PALETTE = [
  "rgba(255, 252, 245, 0.94)",
  "rgba(236, 225, 208, 0.9)",
  "rgba(218, 232, 218, 0.88)",
];

export function seedPaletteFor(filter) {
  return filter.seedPalette?.length ? filter.seedPalette : DEFAULT_SEED_PALETTE;
}

// ------- presets ------------------------------------------------------------

export const FILTERS = [
  {
    id: "deco-sunburst",
    name: "Deco Sunburst",
    seedPalette: [
      "rgba(255, 243, 214, 0.95)",
      "rgba(232, 196, 158, 0.92)",
      "rgba(210, 230, 248, 0.88)",
    ],
    drawInto(ctx, _points, bbox) {
      fillGradient(
        ctx,
        bbox,
        [
          [0, "rgba(212, 165, 116, 0.44)"],
          [0.45, "rgba(139, 90, 43, 0.38)"],
          [1, "rgba(61, 44, 38, 0.36)"],
        ],
        "radial",
      );
      drawRadialArcTicks(ctx, bbox, 9, 36, "rgba(250, 243, 224, 0.22)", 0.9);
      drawSunburst(ctx, bbox, 36, "rgba(250, 243, 224, 0.34)", 0.85, 0.06);
      drawSunburst(ctx, bbox, 18, "rgba(80, 56, 42, 0.26)", 1.6, 0.1);
      drawDiamondLattice(ctx, bbox, 34, "rgba(255, 248, 220, 0.26)", 0.85);
      drawDiamondLatticeOffset(ctx, bbox, 34, "rgba(60, 48, 38, 0.14)", 0.55);
      drawConcentricRings(ctx, bbox, 14, 11, "rgba(255, 255, 245, 0.16)", 0.75);
    },
  },
  {
    id: "casbah-lattice",
    name: "Casbah Lattice",
    seedPalette: [
      "rgba(240, 248, 238, 0.93)",
      "rgba(210, 228, 226, 0.9)",
      "rgba(242, 218, 190, 0.9)",
    ],
    drawInto(ctx, _points, bbox) {
      fillGradient(
        ctx,
        bbox,
        [
          [0, "rgba(72, 119, 118, 0.42)"],
          [0.5, "rgba(168, 112, 92, 0.38)"],
          [1, "rgba(212, 184, 140, 0.34)"],
        ],
        "linear",
      );
      drawDiamondLattice(ctx, bbox, 30, "rgba(255, 250, 235, 0.42)", 1);
      drawDiamondLatticeOffset(ctx, bbox, 30, "rgba(44, 62, 58, 0.2)", 0.55);
      drawHexGrid(ctx, bbox, 19, "rgba(253, 241, 216, 0.28)", 0.95);
      drawHexGrid(ctx, bbox, 38, "rgba(38, 52, 50, 0.12)", 0.55);
      drawSquareGrid(ctx, bbox, 22, "rgba(255, 255, 250, 0.14)", 0.45);
      drawHalftoneField(ctx, bbox, 14, 2.2, "rgba(22, 42, 40, 0.18)");
    },
  },
  {
    id: "pond-ripple",
    name: "Pond Ripple",
    seedPalette: [
      "rgba(248, 255, 248, 0.93)",
      "rgba(220, 238, 225, 0.9)",
      "rgba(235, 248, 238, 0.88)",
    ],
    drawInto(ctx, _points, bbox) {
      fillGradient(
        ctx,
        bbox,
        [
          [0, "rgba(143, 175, 143, 0.4)"],
          [0.55, "rgba(107, 142, 124, 0.36)"],
          [1, "rgba(74, 93, 82, 0.4)"],
        ],
        "radial",
      );
      drawWavyRipples(ctx, bbox, 12, 11, "rgba(254, 252, 237, 0.34)", 1.25);
      drawWavyRipples(ctx, bbox, 19, 8, "rgba(36, 54, 42, 0.22)", 0.85);
      drawSineWaves(ctx, bbox, 11, 118, 30, "rgba(255, 255, 245, 0.22)", 1.05, 30);
      drawVerticalWaves(ctx, bbox, 9, 104, 38, "rgba(210, 235, 215, 0.18)", 0.95, 70);
      drawMeanderBands(ctx, bbox, 5, 42, 26, "rgba(255, 255, 250, 0.14)", 0.75);
    },
  },
  {
    id: "velvet-ribbon",
    name: "Velvet Ribbon",
    seedPalette: [
      "rgba(255, 236, 228, 0.93)",
      "rgba(238, 208, 218, 0.9)",
      "rgba(248, 228, 210, 0.88)",
    ],
    drawInto(ctx, _points, bbox) {
      fillGradient(
        ctx,
        bbox,
        [
          [0, "rgba(122, 52, 74, 0.4)"],
          [0.5, "rgba(74, 42, 54, 0.38)"],
          [1, "rgba(178, 148, 108, 0.36)"],
        ],
        "linear",
      );
      drawSineWaves(ctx, bbox, 24, 102, 38, "rgba(236, 212, 168, 0.44)", 2, 0);
      drawSineWaves(ctx, bbox, 14, 68, 22, "rgba(180, 140, 160, 0.32)", 1.25, 62);
      drawVerticalWaves(ctx, bbox, 17, 118, 46, "rgba(255, 240, 245, 0.24)", 1.45, 28);
      drawSineWaves(ctx, bbox, 8, 44, 16, "rgba(90, 50, 68, 0.22)", 0.85, 140);
      drawMeanderBands(ctx, bbox, 4, 36, 22, "rgba(255, 255, 250, 0.12)", 0.55);
    },
  },
  {
    id: "filigree-hex",
    name: "Filigree Hex",
    seedPalette: [
      "rgba(246, 238, 255, 0.94)",
      "rgba(232, 218, 240, 0.9)",
      "rgba(248, 236, 216, 0.88)",
    ],
    drawInto(ctx, _points, bbox) {
      fillGradient(
        ctx,
        bbox,
        [
          [0, "rgba(158, 148, 178, 0.4)"],
          [0.45, "rgba(196, 154, 132, 0.36)"],
          [1, "rgba(214, 188, 124, 0.38)"],
        ],
        "radial",
      );
      drawHexGrid(ctx, bbox, 22, "rgba(42, 38, 52, 0.28)", 1);
      drawHexGrid(ctx, bbox, 44, "rgba(255, 252, 240, 0.14)", 0.5);
      drawCircleRosettes(ctx, bbox, 46, 3.8, "rgba(255, 248, 232, 0.38)");
      drawCircleRosettes(ctx, bbox, 46, 1.4, "rgba(72, 62, 82, 0.22)");
      drawQuatrefoilMesh(ctx, bbox, 48, "rgba(88, 76, 96, 0.24)", 0.95);
      drawQuatrefoilMesh(ctx, bbox, 24, "rgba(255, 255, 250, 0.12)", 0.45);
    },
  },
  {
    id: "groove-swirl",
    name: "Groove Swirl",
    seedPalette: [
      "rgba(255, 234, 210, 0.93)",
      "rgba(230, 210, 248, 0.88)",
      "rgba(210, 238, 248, 0.88)",
    ],
    drawInto(ctx, _points, bbox) {
      fillGradient(
        ctx,
        bbox,
        [
          [0, "rgba(255, 138, 91, 0.38)"],
          [0.4, "rgba(168, 94, 138, 0.36)"],
          [1, "rgba(72, 122, 148, 0.4)"],
        ],
        "linear",
      );
      drawSineWaves(ctx, bbox, 26, 88, 32, "rgba(255, 234, 180, 0.4)", 2.2, 110);
      drawSineWaves(ctx, bbox, 16, 54, 20, "rgba(86, 62, 118, 0.3)", 1.45, 185);
      drawVerticalWaves(ctx, bbox, 19, 76, 40, "rgba(255, 255, 255, 0.22)", 1.65, 72);
      drawSunburst(ctx, bbox, 22, "rgba(255, 255, 255, 0.14)", 0.65, 0.12);
      drawHalftoneField(ctx, bbox, 16, 2.4, "rgba(40, 36, 58, 0.16)");
    },
  },
  {
    id: "persian-star",
    name: "Persian Star",
    seedPalette: [
      "rgba(255, 248, 230, 0.94)",
      "rgba(238, 220, 200, 0.9)",
      "rgba(220, 236, 248, 0.88)",
    ],
    drawInto(ctx, _points, bbox) {
      const { x: cx, y: cy } = centerOf(bbox);
      const R = Math.min(bbox.w, bbox.h) * 0.42;
      fillGradient(
        ctx,
        bbox,
        [
          [0, "rgba(92, 118, 148, 0.38)"],
          [0.5, "rgba(168, 132, 92, 0.36)"],
          [1, "rgba(212, 188, 148, 0.38)"],
        ],
        "linear",
      );
      drawDiamondLattice(ctx, bbox, 26, "rgba(255, 250, 238, 0.34)", 0.75);
      drawStarBurst(ctx, bbox, R * 1.05, "rgba(254, 248, 232, 0.38)", 1.1);
      drawStarBurst(ctx, bbox, R * 0.52, "rgba(54, 48, 62, 0.22)", 0.75);
      drawConcentricRings(ctx, bbox, 16, 9, "rgba(255, 255, 245, 0.18)", 0.65);
      drawCircleRosettes(ctx, bbox, 38, 2.6, "rgba(255, 255, 252, 0.28)");
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 8);
      ctx.translate(-cx, -cy);
      drawSquareGrid(ctx, bbox, 18, "rgba(42, 52, 72, 0.16)", 0.45);
      ctx.restore();
    },
  },
  {
    id: "lacework-dots",
    name: "Lacework Dots",
    seedPalette: [
      "rgba(252, 242, 255, 0.93)",
      "rgba(236, 228, 248, 0.9)",
      "rgba(248, 240, 228, 0.88)",
    ],
    drawInto(ctx, _points, bbox) {
      fillGradient(
        ctx,
        bbox,
        [
          [0, "rgba(138, 112, 148, 0.38)"],
          [0.55, "rgba(188, 148, 138, 0.36)"],
          [1, "rgba(108, 118, 138, 0.38)"],
        ],
        "radial",
      );
      drawHalftoneField(ctx, bbox, 11, 2.8, "rgba(255, 252, 248, 0.42)");
      drawHalftoneField(ctx, bbox, 22, 1.9, "rgba(42, 38, 52, 0.18)");
      drawHexGrid(ctx, bbox, 17, "rgba(255, 255, 252, 0.26)", 0.75);
      drawQuatrefoilMesh(ctx, bbox, 36, "rgba(68, 58, 78, 0.2)", 0.55);
      drawRadialArcTicks(ctx, bbox, 7, 48, "rgba(255, 255, 250, 0.18)", 0.55);
    },
  },
  {
    id: "river-meander",
    name: "River Meander",
    seedPalette: [
      "rgba(248, 252, 255, 0.93)",
      "rgba(220, 236, 248, 0.88)",
      "rgba(232, 248, 238, 0.85)",
    ],
    drawInto(ctx, _points, bbox) {
      fillGradient(
        ctx,
        bbox,
        [
          [0, "rgba(118, 148, 158, 0.38)"],
          [0.45, "rgba(92, 118, 112, 0.36)"],
          [1, "rgba(148, 132, 108, 0.38)"],
        ],
        "linear",
      );
      drawMeanderBands(ctx, bbox, 7, 38, 24, "rgba(252, 254, 255, 0.32)", 1.05);
      drawMeanderBands(ctx, bbox, 5, 52, 34, "rgba(46, 62, 58, 0.16)", 0.65);
      drawSineWaves(ctx, bbox, 13, 126, 34, "rgba(240, 252, 255, 0.26)", 1.35, 45);
      drawVerticalWaves(ctx, bbox, 11, 96, 44, "rgba(220, 248, 238, 0.2)", 1.1, 95);
      drawWavyRipples(ctx, bbox, 18, 6, "rgba(255, 255, 252, 0.14)", 0.65);
    },
  },
  {
    id: "baroque-circle",
    name: "Baroque Circle",
    seedPalette: [
      "rgba(255, 246, 228, 0.94)",
      "rgba(248, 228, 208, 0.9)",
      "rgba(240, 248, 232, 0.85)",
    ],
    drawInto(ctx, _points, bbox) {
      fillGradient(
        ctx,
        bbox,
        [
          [0, "rgba(158, 102, 78, 0.38)"],
          [0.5, "rgba(118, 82, 92, 0.36)"],
          [1, "rgba(188, 158, 118, 0.38)"],
        ],
        "radial",
      );
      drawConcentricRings(ctx, bbox, 22, 8, "rgba(255, 248, 238, 0.28)", 0.85);
      drawRadialArcTicks(ctx, bbox, 12, 52, "rgba(52, 42, 48, 0.18)", 0.55);
      drawSunburst(ctx, bbox, 48, "rgba(255, 252, 245, 0.22)", 0.55, 0.18);
      drawSunburst(ctx, bbox, 24, "rgba(62, 48, 52, 0.16)", 1.05, 0.22);
      drawQuatrefoilMesh(ctx, bbox, 52, "rgba(255, 255, 250, 0.14)", 0.45);
      drawSineWaves(ctx, bbox, 10, 140, 42, "rgba(255, 255, 252, 0.16)", 0.95, 80);
    },
  },
];
