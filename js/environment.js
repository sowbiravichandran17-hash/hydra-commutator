import { CONFIG } from "./config.js";

/**
 * Braided delta aqueduct environment with interconnected water channels,
 * stone masonry, silt islands, and animated mechanical structures.
 * All coordinates are defined in normalized [0..1] space so the layout
 * scales cleanly with any canvas size.
 */
export class AqueductEnvironment {
  constructor() {
    this.speedMultiplier = 1;
    // Interconnected braided channels (list of polyline points in [0..1])
    this.channels = [
      // Main western inflow -> central basin
      { width: 0.095, flowSpeed: 0.18, points: [[0.0, 0.50], [0.16, 0.49], [0.34, 0.50], [0.50, 0.50]] },
      // Central basin -> eastern outflow
      { width: 0.095, flowSpeed: 0.18, points: [[0.50, 0.50], [0.68, 0.50], [0.84, 0.51], [1.0, 0.50]] },

      // Upper braided loop
      { width: 0.062, flowSpeed: 0.15, points: [[0.14, 0.49], [0.24, 0.28], [0.40, 0.19], [0.58, 0.20], [0.76, 0.30], [0.86, 0.51]] },
      // Upper-mid diagonal connector
      { width: 0.044, flowSpeed: 0.16, points: [[0.24, 0.28], [0.36, 0.35], [0.50, 0.50]] },
      { width: 0.044, flowSpeed: 0.16, points: [[0.50, 0.50], [0.63, 0.35], [0.76, 0.30]] },

      // Lower braided loop
      { width: 0.062, flowSpeed: 0.15, points: [[0.14, 0.49], [0.25, 0.72], [0.42, 0.81], [0.60, 0.80], [0.77, 0.70], [0.86, 0.51]] },
      // Lower-mid diagonal connector
      { width: 0.044, flowSpeed: 0.16, points: [[0.25, 0.72], [0.37, 0.64], [0.50, 0.50]] },
      { width: 0.044, flowSpeed: 0.16, points: [[0.50, 0.50], [0.64, 0.64], [0.77, 0.70]] },

      // Secondary outer spillway feeders (top & bottom)
      { width: 0.036, flowSpeed: 0.12, points: [[0.40, 0.0], [0.40, 0.19]] },
      { width: 0.036, flowSpeed: 0.12, points: [[0.60, 1.0], [0.60, 0.80]] },
    ];

    // Mechanical waterwheels placed inside active channels
    this.waterwheels = [
      { x: 0.29, y: 0.23, angle: -0.35, radius: 20, speed: 1.4 },
      { x: 0.71, y: 0.25, angle: 0.42, radius: 20, speed: -1.3 },
      { x: 0.31, y: 0.77, angle: 0.40, radius: 20, speed: 1.35 },
      { x: 0.71, y: 0.75, angle: -0.45, radius: 20, speed: -1.25 },
    ];

    // Geared mechanical rotors distributed throughout the aqueduct
    this.rotors = [
      { x: 0.07, y: 0.50, radius: 22, teeth: 10, speed: 0.9, phase: 0 },
      { x: 0.93, y: 0.50, radius: 22, teeth: 10, speed: -0.9, phase: 0.3 },
      { x: 0.49, y: 0.31, radius: 18, teeth: 8, speed: 1.25, phase: 0.2 },
      { x: 0.50, y: 0.69, radius: 18, teeth: 8, speed: -1.25, phase: 0.5 },
      { x: 0.17, y: 0.34, radius: 16, teeth: 8, speed: -1.1, phase: 0.1 },
      { x: 0.83, y: 0.35, radius: 16, teeth: 8, speed: 1.1, phase: 0.4 },
    ];

    // Stone & brass sluice gates spanning key junctions
    this.sluiceGates = [
      { x: 0.19, y: 0.495, angle: Math.PI / 2, span: 56 },
      { x: 0.81, y: 0.505, angle: Math.PI / 2, span: 56 },
      { x: 0.50, y: 0.195, angle: 0, span: 44 },
      { x: 0.50, y: 0.805, angle: 0, span: 44 },
    ];

    // Silt/moss delta islands between braided channels
    this.islands = [
      { x: 0.35, y: 0.40, rx: 0.042, ry: 0.024, rot: 0.2 },
      { x: 0.65, y: 0.40, rx: 0.040, ry: 0.022, rot: -0.25 },
      { x: 0.35, y: 0.60, rx: 0.040, ry: 0.022, rot: -0.18 },
      { x: 0.65, y: 0.60, rx: 0.042, ry: 0.024, rot: 0.22 },
      { x: 0.49, y: 0.31, rx: 0.055, ry: 0.032, rot: 0.05 },
      { x: 0.50, y: 0.69, rx: 0.055, ry: 0.032, rot: -0.04 },
    ];

    // Brass aqueduct pipes connecting outer junctions
    this.pipes = [
      [[0.40, 0.19], [0.50, 0.195], [0.58, 0.20]],
      [[0.42, 0.81], [0.50, 0.805], [0.60, 0.80]],
    ];

    // Pre-seeded foliage clusters so islands feel organic without flickering
    this.foliage = [
      { x: 0.33, y: 0.40, r: 7 }, { x: 0.36, y: 0.39, r: 5 },
      { x: 0.64, y: 0.40, r: 6 }, { x: 0.67, y: 0.41, r: 5 },
      { x: 0.34, y: 0.60, r: 6 }, { x: 0.36, y: 0.61, r: 4 },
      { x: 0.64, y: 0.59, r: 7 }, { x: 0.66, y: 0.61, r: 5 },
      { x: 0.47, y: 0.31, r: 8 }, { x: 0.51, y: 0.30, r: 6 }, { x: 0.53, y: 0.32, r: 5 },
      { x: 0.48, y: 0.69, r: 7 }, { x: 0.52, y: 0.68, r: 6 },
      { x: 0.11, y: 0.16, r: 10 }, { x: 0.14, y: 0.19, r: 7 },
      { x: 0.88, y: 0.17, r: 11 }, { x: 0.85, y: 0.20, r: 6 },
      { x: 0.10, y: 0.83, r: 10 }, { x: 0.13, y: 0.80, r: 7 },
      { x: 0.89, y: 0.84, r: 10 }, { x: 0.86, y: 0.81, r: 6 },
    ];
  }

  setSpeedMultiplier(multiplier) {
    this.speedMultiplier = Math.max(0.5, multiplier);
  }

  render(ctx, width, height, time) {
    const scale = Math.min(width, height);

    this._renderTerrain(ctx, width, height);
    this._renderChannels(ctx, width, height, scale, time);
    this._renderCentralBasin(ctx, width * 0.5, height * 0.5, scale * 0.145, time);
    this._renderIslands(ctx, width, height, scale);
    this._renderPipes(ctx, width, height);
    this._renderSluiceGates(ctx, width, height);
    this._renderWaterwheels(ctx, width, height, time);
    this._renderRotors(ctx, width, height, time);
  }

  _renderTerrain(ctx, width, height) {
    const bg = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.08,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.75
    );
    bg.addColorStop(0, CONFIG.colors.terrainMid);
    bg.addColorStop(1, CONFIG.colors.terrainBase);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle tactical survey grid overlaid on terrain
    const step = CONFIG.gridSize;
    ctx.strokeStyle = "rgba(186, 240, 247, 0.035)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = (width * 0.5) % step; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = (height * 0.5) % step; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }

  _tracePolyline(ctx, points, width, height) {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0][0] * width, points[0][1] * height);
    for (let i = 1; i < points.length; i += 1) {
      ctx.lineTo(points[i][0] * width, points[i][1] * height);
    }
  }

  _renderChannels(ctx, width, height, scale, time) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Pass 1: Sandy bank / embankment border
    for (const ch of this.channels) {
      this._tracePolyline(ctx, ch.points, width, height);
      ctx.strokeStyle = CONFIG.colors.sandBank;
      ctx.lineWidth = ch.width * scale + 18;
      ctx.stroke();
    }

    // Pass 2: Stone masonry retaining wall
    for (const ch of this.channels) {
      this._tracePolyline(ctx, ch.points, width, height);
      ctx.strokeStyle = CONFIG.colors.stoneDark;
      ctx.lineWidth = ch.width * scale + 9;
      ctx.stroke();
    }

    // Pass 3: Deep water bed
    for (const ch of this.channels) {
      this._tracePolyline(ctx, ch.points, width, height);
      ctx.strokeStyle = CONFIG.colors.waterDeep;
      ctx.lineWidth = ch.width * scale;
      ctx.stroke();
    }

    // Pass 4: Mid-depth flowing water
    for (const ch of this.channels) {
      this._tracePolyline(ctx, ch.points, width, height);
      ctx.strokeStyle = CONFIG.colors.waterMid;
      ctx.lineWidth = ch.width * scale * 0.72;
      ctx.stroke();
    }

    // Pass 5: Bright animated current streaks
    ctx.save();
    for (const ch of this.channels) {
      this._tracePolyline(ctx, ch.points, width, height);
      ctx.strokeStyle = CONFIG.colors.waterLight;
      ctx.lineWidth = ch.width * scale * 0.28;
      ctx.setLineDash([18, 28]);
      ctx.lineDashOffset = -time * 52 * ch.flowSpeed * 4;
      ctx.stroke();

      ctx.strokeStyle = CONFIG.colors.waterRipple;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 42]);
      ctx.lineDashOffset = -time * 68 * ch.flowSpeed * 4;
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderCentralBasin(ctx, cx, cy, radius, time) {
    // Outer stone foundation
    ctx.fillStyle = CONFIG.colors.stoneMid;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const px = cx + Math.cos(a) * (radius + 14);
      const py = cy + Math.sin(a) * (radius + 14);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = CONFIG.colors.stoneLight;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Recessed deep basin water
    const pool = ctx.createRadialGradient(cx, cy, radius * 0.15, cx, cy, radius);
    pool.addColorStop(0, CONFIG.colors.waterLight);
    pool.addColorStop(0.55, CONFIG.colors.waterMid);
    pool.addColorStop(1, CONFIG.colors.waterBed);
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    // Animated concentric ripple inside the basin
    const rippleR = ((time * 24) % radius) * 0.92;
    const rippleAlpha = Math.max(0, 1 - rippleR / radius) * 0.45;
    ctx.strokeStyle = `rgba(186, 240, 247, ${rippleAlpha.toFixed(3)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, rippleR, 0, Math.PI * 2);
    ctx.stroke();

    // Brass aqueduct rim ticks
    ctx.strokeStyle = CONFIG.colors.brassMid;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  _renderIslands(ctx, width, height, scale) {
    for (const isl of this.islands) {
      const ix = isl.x * width;
      const iy = isl.y * height;
      const rx = isl.rx * width;
      const ry = isl.ry * height;

      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(isl.rot);

      // Silt bank rim
      ctx.fillStyle = CONFIG.colors.sandBank;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx + 5, ry + 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Grassy island body
      ctx.fillStyle = CONFIG.colors.islandBase;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Inner highlight ridge
      ctx.fillStyle = CONFIG.colors.islandHighlight;
      ctx.beginPath();
      ctx.ellipse(-rx * 0.12, -ry * 0.14, rx * 0.62, ry * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Moss / foliage tufts
    for (const f of this.foliage) {
      const fx = f.x * width;
      const fy = f.y * height;
      const r = f.r * (scale / 700);
      ctx.fillStyle = CONFIG.colors.moss;
      ctx.beginPath();
      ctx.arc(fx, fy, Math.max(3, r), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = CONFIG.colors.islandHighlight;
      ctx.beginPath();
      ctx.arc(fx - r * 0.25, fy - r * 0.25, Math.max(1.5, r * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _renderPipes(ctx, width, height) {
    ctx.lineCap = "round";
    for (const pipe of this.pipes) {
      this._tracePolyline(ctx, pipe, width, height);
      ctx.strokeStyle = CONFIG.colors.brassDark;
      ctx.lineWidth = 8;
      ctx.stroke();

      ctx.strokeStyle = CONFIG.colors.brassMid;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }

  _renderSluiceGates(ctx, width, height) {
    for (const gate of this.sluiceGates) {
      const gx = gate.x * width;
      const gy = gate.y * height;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(gate.angle);

      // Stone bridge beam
      ctx.fillStyle = CONFIG.colors.stoneMid;
      ctx.strokeStyle = CONFIG.colors.stoneLight;
      ctx.lineWidth = 1.5;
      ctx.fillRect(-gate.span / 2, -6, gate.span, 12);
      ctx.strokeRect(-gate.span / 2, -6, gate.span, 12);

      // Side brass pylons
      ctx.fillStyle = CONFIG.colors.brassMid;
      ctx.fillRect(-gate.span / 2 - 4, -8, 8, 16);
      ctx.fillRect(gate.span / 2 - 4, -8, 8, 16);

      // Center valve wheel
      ctx.fillStyle = CONFIG.colors.brassDark;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = CONFIG.colors.brassLight;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();
    }
  }

  _renderWaterwheels(ctx, width, height, time) {
    for (const wheel of this.waterwheels) {
      const wx = wheel.x * width;
      const wy = wheel.y * height;
      const r = wheel.radius;
      const spin = time * wheel.speed * this.speedMultiplier;

      ctx.save();
      ctx.translate(wx, wy);

      // Subtle foam splash beneath wheel
      ctx.fillStyle = CONFIG.colors.waterFoam;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fill();

      // Rotating paddles
      ctx.rotate(spin);
      ctx.strokeStyle = CONFIG.colors.brassDark;
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i += 1) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();

        ctx.fillStyle = CONFIG.colors.brassMid;
        ctx.save();
        ctx.translate(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88);
        ctx.rotate(a);
        ctx.fillRect(-2, -5, 4, 10);
        ctx.restore();
      }

      // Outer brass rim
      ctx.strokeStyle = CONFIG.colors.brassLight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      // Center iron hub
      ctx.fillStyle = CONFIG.colors.ironDark;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = CONFIG.colors.brassLight;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();
    }
  }

  _renderRotors(ctx, width, height, time) {
    for (const rotor of this.rotors) {
      const rx = rotor.x * width;
      const ry = rotor.y * height;
      const r = rotor.radius;
      const angle = rotor.phase + time * rotor.speed * this.speedMultiplier;

      ctx.save();
      ctx.translate(rx, ry);

      // Soft ground/water shadow beneath rotor housing
      ctx.fillStyle = "rgba(4, 10, 16, 0.42)";
      ctx.beginPath();
      ctx.arc(0, 2, r + 4, 0, Math.PI * 2);
      ctx.fill();

      // Rotating outer gear body
      ctx.save();
      ctx.rotate(angle);

      ctx.fillStyle = CONFIG.colors.ironDark;
      ctx.strokeStyle = CONFIG.colors.brassMid;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const step = (Math.PI * 2) / rotor.teeth;
      for (let i = 0; i < rotor.teeth; i += 1) {
        const a0 = i * step;
        const a1 = a0 + step * 0.28;
        const a2 = a0 + step * 0.56;
        const a3 = a0 + step * 0.84;
        const outer = r + 3.5;
        const inner = r - 1;
        if (i === 0) ctx.moveTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
        else ctx.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
        ctx.lineTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
        ctx.lineTo(Math.cos(a2) * outer, Math.sin(a2) * outer);
        ctx.lineTo(Math.cos(a3) * inner, Math.sin(a3) * inner);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner brass rotor ring
      ctx.strokeStyle = CONFIG.colors.brassLight;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      // Radial spokes
      ctx.strokeStyle = CONFIG.colors.brassMid;
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 4; i += 1) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
        ctx.stroke();
      }

      ctx.restore();

      // Stationary central axle cap
      ctx.fillStyle = CONFIG.colors.brassDark;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = CONFIG.colors.brassLight;
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }
}
