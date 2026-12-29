import { CONFIG } from "./config.js";
import { AqueductEnvironment } from "./environment.js";
import { CommutatorArrayManager } from "./commutator.js";
import { SoundManager } from "./audio.js";

export class Game {
  constructor(canvas, input, onStateChange = () => {}, onFeedback = () => {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.input = input;
    this.onStateChange = onStateChange;
    this.onFeedback = onFeedback;
    this.environment = new AqueductEnvironment();
    this.commutators = new CommutatorArrayManager();
    this.sound = new SoundManager();

    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this.state = "ready"; // "ready" | "running" | "paused" | "victory" | "timeout"
    this.level = 1;
    this.rafId = null;
    this.lastTimestamp = 0;
    this.elapsedTime = 0;
    this.levelDuration = 90;
    this.timeRemaining = this.levelDuration;
    this.fps = 0;
    this._fpsFrames = 0;
    this._fpsTimer = 0;
    this._hudTimer = 0;

    // Interactive commutator core resting over the central basin
    this.core = {
      angle: 0,
      offsetX: 0,
      offsetY: 0,
      speed: 220,
    };

    this._loop = this._loop.bind(this);
    this.resize = this.resize.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);

    window.addEventListener("resize", this.resize);
    this.canvas.addEventListener("pointermove", this._onPointerMove);
    this.canvas.addEventListener("pointerdown", this._onPointerDown);
    this.resize();
    this._notify();
    this.render();
  }

  _notify() {
    const stats = this.commutators.getStats();
    const dc = stats.dcStatus;
    // Objective progress: 50% for Stage 1 active, 50% for Stage 2 active (100% = continuous flow)
    let objectivePercent = 0;
    if (dc.targets && dc.targets.length > 0) {
      const litTargets = dc.targets.filter((t) => t.active).length;
      objectivePercent = dc.continuous
        ? 100
        : litTargets * 33 + (dc.eastReached ? 34 : 0);
    } else {
      let stagesComplete = 0;
      const westCenterOpen = this.commutators.pathways.some(
        (p) => p.active && ((p.from[0] === "west" && p.to[0] === "center") || (p.from[0] === "center" && p.to[0] === "west"))
      );
      const centerEastOpen = this.commutators.pathways.some(
        (p) => p.active && ((p.from[0] === "center" && p.to[0] === "east") || (p.from[0] === "east" && p.to[0] === "center"))
      );
      if (westCenterOpen) stagesComplete += 1;
      if (centerEastOpen) stagesComplete += 1;
      objectivePercent = dc.continuous ? 100 : stagesComplete * 50;
    }

    this.onStateChange(this.state, this.fps, {
      ...stats,
      level: this.level,
      timeRemaining: this.timeRemaining,
      objectivePercent,
    });
  }

  _getCanvasCoords(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  _onPointerMove(event) {
    const { x, y } = this._getCanvasCoords(event);
    const overContact = this.commutators.handlePointerMove(x, y, this.width, this.height);
    this.canvas.style.cursor = overContact ? "pointer" : "default";
    if (this.state !== "running") {
      this.render();
    }
  }

  _formatFlipFeedback(result) {
    if (result.blockedByEmp) {
      this.sound.playLockedClick();
      return `EMP LOCKED: ${result.array.label} · ${result.contact.label} (${result.contact.lockedRemaining.toFixed(1)}s left)`;
    }
    this.sound.playSwitch(result.contact.active);
    const stateLabel = result.contact.active ? "ON" : "OFF";
    const { activated, deactivated, activePaths, totalPaths } = result.pathDelta;
    let deltaNote = "";
    if (activated > 0) deltaNote = ` (+${activated} path)`;
    else if (deactivated > 0) deltaNote = ` (-${deactivated} path)`;
    return `${result.array.label} · ${result.contact.label} → ${stateLabel}${deltaNote} · ${activePaths}/${totalPaths} DC active`;
  }

  _onPointerDown(event) {
    const { x, y } = this._getCanvasCoords(event);
    const result = this.commutators.handleClick(x, y, this.width, this.height);
    if (result) {
      this._notify();
      this.onFeedback(this._formatFlipFeedback(result), result.contact.active);
      this.render();
    }
  }

  selectContactStep(delta) {
    const result = this.commutators.selectStep(delta);
    if (result) {
      this.onFeedback(`Selected ${result.array.label} · ${result.contact.label}`, null);
      if (this.state !== "running") this.render();
    }
  }

  selectContactArray(index) {
    const result = this.commutators.selectArray(index);
    if (result) {
      this.onFeedback(`Selected ${result.array.label} · ${result.contact.label}`, null);
      if (this.state !== "running") this.render();
    }
  }

  flipSelectedContact() {
    const result = this.commutators.flipSelected(this.width, this.height);
    if (result) {
      this._notify();
      this.onFeedback(this._formatFlipFeedback(result), result.contact.active);
      this.render();
    }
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
    if (this.state === "victory" || this.state === "timeout") {
      this.reset();
    }
    this.state = "running";
    this.lastTimestamp = performance.now();
    this.sound.updateRotorAmbient(true, this.environment.speedMultiplier);
    this._notify();
    this.rafId = requestAnimationFrame(this._loop);
  }

  _endLevel(finalState, message) {
    this.state = finalState;
    this.sound.stopRotorAmbient();
    if (finalState === "victory") {
      this.sound.playFlowComplete();
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this._notify();
    this.onFeedback(message, finalState === "victory");
    this.render();
  }

  pause() {
    if (this.state !== "running") return;
    this.state = "paused";
    this.sound.stopRotorAmbient();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this._notify();
    this.render();
  }

  togglePause() {
    if (this.state === "running") {
      this.pause();
    } else {
      this.start();
    }
  }

  continueNextLevel() {
    this.level += 1;
    this.levelDuration = this.level <= 1 ? 90 : 65;
    this.timeRemaining = this.levelDuration;
    this.environment.setSpeedMultiplier(this.level <= 1 ? 1.0 : 1.65);
    this.commutators.configureLevel(this.level);
    this.core.angle = 0;
    this.core.offsetX = 0;
    this.core.offsetY = 0;
    this.state = "running";
    this.lastTimestamp = performance.now();
    this._notify();
    this.onFeedback(`Level ${String(this.level).padStart(2, "0")} started`, null);
    this.rafId = requestAnimationFrame(this._loop);
  }

  reset() {
    this.elapsedTime = 0;
    this.levelDuration = this.level <= 1 ? 90 : 65;
    this.timeRemaining = this.levelDuration;
    this.environment.setSpeedMultiplier(this.level <= 1 ? 1.0 : 1.65);
    this.core.angle = 0;
    this.core.offsetX = 0;
    this.core.offsetY = 0;
    this.commutators.configureLevel(this.level);
    this.sound.stopRotorAmbient();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.fps = 0;
    this._fpsFrames = 0;
    this._fpsTimer = 0;
    this._hudTimer = 0;
    this.state = "ready";
    this._notify();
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
      this._notify();
    }

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this._loop);
  }

  update(dt) {
    this.elapsedTime += dt;
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    this.core.angle += CONFIG.core.rotationSpeed * dt;
    this.commutators.update(dt, this.width, this.height, (msg, ok) => {
      if (msg.startsWith("EMP WARNING")) this.sound.playEmpWarning();
      else if (msg.startsWith("EMP LOCK")) this.sound.playEmpLock();
      this.onFeedback(msg, ok);
    });

    this._hudTimer += dt;
    if (this._hudTimer >= 0.1) {
      this._hudTimer = 0;
      this._notify();
    }

    // Stop the timer and end the level on win or timeout
    if (this.commutators.dcStatus.continuous) {
      const timeUsed = (this.levelDuration - this.timeRemaining).toFixed(1);
      this._endLevel(
        "victory",
        `DC FLOW STABILIZED in ${timeUsed}s · ${this.commutators.dcStatus.currentAmps.toFixed(1)}A`
      );
      return;
    }
    if (this.timeRemaining <= 0) {
      this._endLevel("timeout", "TIME EXPIRED · Circuit remained open");
      return;
    }

    let moveX = 0;
    let moveY = 0;
    if (this.input.isDown("KeyA")) moveX -= 1;
    if (this.input.isDown("KeyD")) moveX += 1;
    if (this.input.isDown("KeyW")) moveY -= 1;
    if (this.input.isDown("KeyS")) moveY += 1;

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

    this.environment.render(ctx, width, height, this.elapsedTime);
    this.commutators.render(ctx, width, height, this.elapsedTime);
    this._renderCommutatorCore(ctx, width * 0.5 + this.core.offsetX, height * 0.5 + this.core.offsetY);
  }

  _renderCommutatorCore(ctx, cx, cy) {
    const { nodes, baseRadius, nodeRadius } = CONFIG.core;
    const pulse = 1 + Math.sin(this.elapsedTime * 2.5) * 0.04;
    const radius = baseRadius * pulse;

    // Outer ambient glow
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 1.5);
    glow.addColorStop(0, CONFIG.colors.coreGlow);
    glow.addColorStop(1, "rgba(56, 210, 224, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Brass commutator ring
    ctx.strokeStyle = CONFIG.colors.ring;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Orbiting hydra nodes
    for (let i = 0; i < nodes; i += 1) {
      const theta = this.core.angle + (i * Math.PI * 2) / nodes;
      const nx = cx + Math.cos(theta) * radius;
      const ny = cy + Math.sin(theta) * radius;

      ctx.strokeStyle = i % 2 === 0 ? CONFIG.colors.brassLight : CONFIG.colors.coreSecondary;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      ctx.fillStyle = i % 2 === 0 ? CONFIG.colors.corePrimary : CONFIG.colors.coreSecondary;
      ctx.beginPath();
      ctx.arc(nx, ny, nodeRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = CONFIG.colors.brassLight;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    // Center brass/ivory hub
    ctx.fillStyle = CONFIG.colors.brassDark;
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e2ecf8";
    ctx.beginPath();
    ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    window.removeEventListener("resize", this.resize);
    this.canvas.removeEventListener("pointermove", this._onPointerMove);
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
  }
}
