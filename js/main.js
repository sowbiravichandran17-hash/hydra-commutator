import { InputManager } from "./input.js";
import { Game } from "./game.js";

const canvas = document.getElementById("game-canvas");
const workspace = document.getElementById("workspace");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayMessage = document.getElementById("overlay-message");
const statusDot = document.getElementById("status-dot");
const boardHint = document.querySelector(".board-hint");
const hudState = document.getElementById("hud-state");
const hudLevel = document.getElementById("hud-level");
const hudTimer = document.getElementById("hud-timer");
const hudDcFlow = document.getElementById("hud-dc-flow");
const hudObjective = document.getElementById("hud-objective");
const hudObjectiveBar = document.getElementById("hud-objective-bar");
const hudFeedback = document.getElementById("hud-feedback");

const btnStart = document.getElementById("btn-start");
const btnContinue = document.getElementById("btn-continue");
const btnOverlayReset = document.getElementById("btn-overlay-reset");
const btnMute = document.getElementById("btn-mute");
const btnPause = document.getElementById("btn-pause");
const btnReset = document.getElementById("btn-reset");
const btnToggleGuide = document.getElementById("btn-toggle-guide");
const btnClosePanel = document.getElementById("btn-close-panel");

const navPlay = document.getElementById("nav-play");
const navInstructions = document.getElementById("nav-instructions");
const navReset = document.getElementById("nav-reset");

const input = new InputManager(window);

function updateHud(state, fps, stats) {
  hudState.textContent = state.toUpperCase();
  if (stats && typeof stats.level === "number" && hudLevel) {
    hudLevel.textContent = String(stats.level).padStart(2, "0");
    if (boardHint) {
      boardHint.textContent =
        stats.level <= 1
          ? "Level 01 · Calm Delta (Training)"
          : `Level ${String(stats.level).padStart(2, "0")} · Split Aqueduct Lanes (Advanced)`;
    }
  }
  if (stats && typeof stats.objectivePercent === "number" && hudObjective && hudObjectiveBar) {
    hudObjective.textContent = `${stats.objectivePercent}%`;
    hudObjectiveBar.style.width = `${stats.objectivePercent}%`;
    hudObjective.style.color = stats.objectivePercent === 100 ? "#34d399" : "#38bdf8";
  }
  if (stats && typeof stats.timeRemaining === "number" && hudTimer) {
    hudTimer.textContent = `${stats.timeRemaining.toFixed(1)}s`;
    hudTimer.style.color =
      stats.timeRemaining <= 5
        ? "#f87171"
        : stats.timeRemaining <= 15
        ? "#fbbf24"
        : "#38bdf8";
  }
  if (stats && stats.dcStatus && hudDcFlow) {
    const dc = stats.dcStatus;
    hudDcFlow.textContent = `${dc.statusLabel} ${dc.currentAmps.toFixed(1)}A`;
    hudDcFlow.style.color = dc.continuous ? "#34d399" : "#fbbf24";
  }

  const isRunning = state === "running";
  statusDot.classList.toggle("running", isRunning);
  overlay.classList.toggle("hidden", isRunning);
  btnPause.disabled = state !== "running" && state !== "paused";
  btnPause.textContent = isRunning ? "Pause" : "Resume";
  const isVictory = state === "victory";
  btnStart.hidden = isVictory;
  btnContinue.hidden = !isVictory;
  btnStart.textContent =
    state === "paused"
      ? "Resume Game"
      : state === "timeout"
      ? "Retry Level"
      : "Start Game";

  if (state === "paused") {
    overlayTitle.textContent = "Simulation Paused";
    overlayMessage.textContent = "Review node positions or resume when ready.";
  } else if (state === "victory") {
    const lvl = String(stats?.level ?? 1).padStart(2, "0");
    const amps = stats?.dcStatus ? stats.dcStatus.currentAmps.toFixed(1) : "0.0";
    overlayTitle.textContent = `Level ${lvl} Complete!`;
    overlayMessage.textContent = `Continuous DC flow achieved (${amps}A) with ${stats.timeRemaining.toFixed(1)}s remaining.`;
  } else if (state === "timeout") {
    overlayTitle.textContent = "Time Expired";
    overlayMessage.textContent = "The aqueduct timed out before continuous DC flow was established.";
  } else if (state === "ready") {
    overlayTitle.textContent = "Hydra Commutator";
    overlayMessage.textContent = "Position your nodes, balance power channels, and outmaneuver the grid.";
  }
}

function showFeedback(message, isActive) {
  if (!hudFeedback) return;
  hudFeedback.textContent = message;
  hudFeedback.style.color =
    isActive === true ? "#34d399" : isActive === false ? "#fbbf24" : "#38bdf8";
}

const game = new Game(canvas, input, updateHud, showFeedback);

function setInstructionPanelVisible(visible) {
  workspace.classList.toggle("panel-hidden", !visible);
  navInstructions.classList.toggle("active", visible);
  navInstructions.setAttribute("aria-expanded", String(visible));
  btnToggleGuide.textContent = visible ? "Hide Guide" : "Show Guide";
  // Resize canvas after layout grid changes
  requestAnimationFrame(() => game.resize());
}

function toggleInstructionPanel() {
  const isHidden = workspace.classList.contains("panel-hidden");
  setInstructionPanelVisible(isHidden);
}

btnStart.addEventListener("click", () => game.start());
btnContinue.addEventListener("click", () => game.continueNextLevel());
btnOverlayReset.addEventListener("click", () => game.reset());
btnMute.addEventListener("click", () => {
  const muted = game.sound.toggleMute();
  btnMute.textContent = muted ? "Sound: Off" : "Sound: On";
  if (!muted && game.state === "running") {
    game.sound.updateRotorAmbient(true, game.environment.speedMultiplier);
  }
});
btnPause.addEventListener("click", () => game.togglePause());
btnReset.addEventListener("click", () => game.reset());
navReset.addEventListener("click", () => game.reset());

navPlay.addEventListener("click", () => {
  if (game.state !== "running") {
    game.start();
  }
});

navInstructions.addEventListener("click", toggleInstructionPanel);
btnToggleGuide.addEventListener("click", toggleInstructionPanel);
btnClosePanel.addEventListener("click", () => setInstructionPanelVisible(false));

window.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    game.togglePause();
  } else if (event.code === "KeyR") {
    game.reset();
    showFeedback("Board reset to initial switch states", null);
  } else if (event.code === "Tab" || event.code === "ArrowRight" || event.code === "KeyE") {
    event.preventDefault();
    game.selectContactStep(event.shiftKey ? -1 : 1);
  } else if (event.code === "ArrowLeft" || event.code === "KeyQ") {
    event.preventDefault();
    game.selectContactStep(-1);
  } else if (event.code === "ArrowUp") {
    event.preventDefault();
    game.selectContactStep(-1);
  } else if (event.code === "ArrowDown") {
    event.preventDefault();
    game.selectContactStep(1);
  } else if (event.code === "Digit1") {
    game.selectContactArray(0);
  } else if (event.code === "Digit2") {
    game.selectContactArray(1);
  } else if (event.code === "Digit3") {
    game.selectContactArray(2);
  } else if (event.code === "Enter" || event.code === "KeyF") {
    event.preventDefault();
    game.flipSelectedContact();
  }
});
