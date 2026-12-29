import { InputManager } from "./input.js";
import { Game } from "./game.js";

const canvas = document.getElementById("game-canvas");
const overlay = document.getElementById("overlay");
const statusDot = document.getElementById("status-dot");
const hudState = document.getElementById("hud-state");
const hudFps = document.getElementById("hud-fps");
const btnStart = document.getElementById("btn-start");
const btnPause = document.getElementById("btn-pause");
const btnReset = document.getElementById("btn-reset");

const input = new InputManager(window);

function updateHud(state, fps) {
  hudState.textContent = state.toUpperCase();
  hudFps.textContent = String(fps);

  const isRunning = state === "running";
  statusDot.classList.toggle("running", isRunning);
  overlay.classList.toggle("hidden", isRunning);
  btnPause.disabled = state === "ready";
  btnPause.textContent = isRunning ? "Pause" : "Resume";
  btnStart.textContent = state === "paused" ? "Resume" : "Start";
}

const game = new Game(canvas, input, updateHud);

btnStart.addEventListener("click", () => game.start());
btnPause.addEventListener("click", () => game.togglePause());
btnReset.addEventListener("click", () => game.reset());

window.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    game.togglePause();
  } else if (event.code === "KeyR") {
    game.reset();
  }
});
