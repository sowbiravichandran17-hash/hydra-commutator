import { CONFIG } from "./config.js";

export class Game {
  constructor(canvas, input, onStateChange = () => {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.input = input;
    this.onStateChange = onStateChange;

    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this.state = "ready"; // "ready" | "running" | "paused"
    this.rafId = null;
    this.lastTimestamp = 0;
    this.elapsedTime = 0;
    this.fps = 0;
    this._fpsFrames = 0;
    this._fpsTimer = 0;

    // Placeholder core entity to confirm the game loop and canvas are active
    this.core = {
      angle: 0,
      offsetX: 0,
      offsetY: 0,
      speed: 220,
    };

    this._loop = this._loop.bind(this);
    this.resize = this.resize.bind(this);

    window.addEventListener("resize", this.resize);
    this.resize();
    this.render();
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (this.state !== "running") {
      this.render();
    }
  }

  start() {
    if (this.state === "running") return;
    this.state = "running";
    this.lastTimestamp = performance.now();
    this.onStateChange(this.state, this.fps);
    this.rafId = requestAnimationFrame(this._loop);
  }

  pause() {
    if (this.state !== "running") return;
    this.state = "paused";
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.onStateChange(this.state, this.fps);
    this.render();
  }

  togglePause() {
    if (this.state === "running") {
      this.pause();
    } else {
      this.start();
    }
  }

  reset() {
    this.elapsedTime = 0;
    this.core.angle = 0;
    this.core.offsetX = 0;
    this.core.offsetY = 0;
    this.fps = 0;
    this._fpsFrames = 0;
    this._fpsTimer = 0;
    this.pause();
    this.state = "ready";
    this.onStateChange(this.state, this.fps);
    this.render();
  }

  _loop(timestamp) {
    if (this.state !== "running") return;

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    const dt = Math.min(Math.max(rawDt, 0), CONFIG.maxDeltaTime);
    this.lastTimestamp = timestamp;

    this._fpsFrames += 1;
    this._fpsTimer += rawDt;
    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._fpsFrames / this._fpsTimer);
      this._fpsFrames = 0;
      this._fpsTimer = 0;
      this.onStateChange(this.state, this.fps);
    }

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this._loop);
  }

  update(dt) {
    this.elapsedTime += dt;
    this.core.angle += CONFIG.core.rotationSpeed * dt;

    let moveX = 0;
    let moveY = 0;
    if (this.input.isDown("KeyA") || this.input.isDown("ArrowLeft")) moveX -= 1;
    if (this.input.isDown("KeyD") || this.input.isDown("ArrowRight")) moveX += 1;
    if (this.input.isDown("KeyW") || this.input.isDown("ArrowUp")) moveY -= 1;
    if (this.input.isDown("KeyS") || this.input.isDown("ArrowDown")) moveY += 1;

    if (moveX !== 0 && moveY !== 0) {
      const inv = 1 / Math.SQRT2;
      moveX *= inv;
      moveY *= inv;
    }

    const halfW = this.width * 0.5 - CONFIG.core.baseRadius - 20;
    const halfH = this.height * 0.5 - CONFIG.core.baseRadius - 20;
    this.core.offsetX = Math.max(-halfW, Math.min(halfW, this.core.offsetX + moveX * this.core.speed * dt));
    this.core.offsetY = Math.max(-halfH, Math.min(halfH, this.core.offsetY + moveY * this.core.speed * dt));
  }

  render() {
    const { ctx, width, height } = this;
    ctx.clearRect(0, 0, width, height);

    this._renderGrid(ctx, width, height);
    this._renderCommutatorCore(ctx, width * 0.5 + this.core.offsetX, height * 0.5 + this.core.offsetY);
  }

  _renderGrid(ctx, width, height) {
    const step = CONFIG.gridSize;
    const cx = width * 0.5;
    const cy = height * 0.5;

    ctx.strokeStyle = CONFIG.colors.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = cx % step; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = cy % step; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    ctx.strokeStyle = CONFIG.colors.axisLine;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, height);
    ctx.moveTo(0, cy);
    ctx.lineTo(width, cy);
    ctx.stroke();
  }

  _renderCommutatorCore(ctx, cx, cy) {
    const { nodes, baseRadius, nodeRadius } = CONFIG.core;
    const pulse = 1 + Math.sin(this.elapsedTime * 2.5) * 0.04;
    const radius = baseRadius * pulse;

    // Outer ambient glow
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 1.6);
    glow.addColorStop(0, CONFIG.colors.coreGlow);
    glow.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Commutator ring
    ctx.strokeStyle = CONFIG.colors.ring;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Orbiting hydra nodes
    for (let i = 0; i < nodes; i += 1) {
      const theta = this.core.angle + (i * Math.PI * 2) / nodes;
      const nx = cx + Math.cos(theta) * radius;
      const ny = cy + Math.sin(theta) * radius;

      ctx.strokeStyle = i % 2 === 0 ? CONFIG.colors.corePrimary : CONFIG.colors.coreSecondary;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      ctx.fillStyle = i % 2 === 0 ? CONFIG.colors.corePrimary : CONFIG.colors.coreSecondary;
      ctx.beginPath();
      ctx.arc(nx, ny, nodeRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center hub
    ctx.fillStyle = "#e2ecf8";
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    window.removeEventListener("resize", this.resize);
  }
}
