// Kickoff Valley — boot and game loop. One job: run the game (screens, loop, clicks, shots).
import { VIEW } from './config.js';
import { attachInput, createInput, pollInput } from './input.js';
import { drawFrame } from './render.js';
import { stageShot } from './shots.js';
import { SCREEN_FULLTIME, SCREEN_PLAY, SCREEN_TITLE, createMatch, restartMatch, startMatch, stepMatch } from './match.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;
const shot = params.get('shot');
const match = createMatch(seed);
const input = createInput();
// Test hook: lets a play-test read the live match state (screen, score, clock).
window.__match = match;

function announce(text) {
  statusEl.textContent = text;
}

function onConfirm() {
  if (match.screen === SCREEN_TITLE) {
    startMatch(match);
    announce('Kick-off! Space passes, J shoots, Shift sprints.');
  } else if (match.screen === SCREEN_FULLTIME) {
    restartMatch(match);
    startMatch(match);
    announce('Rematch! Kick-off!');
  }
}

attachInput(input, canvas, onConfirm);

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

// Shot mode (?shot=kickoff&seed=7): stage a deterministic scene, draw one frozen frame.
if (shot) {
  const staged = stageShot(shot, match);
  match.screen = staged.screen;
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  drawFrame(ctx, match);
  window.__ready = true;
} else {
  announce('Kickoff Valley. Press Enter to kick off.');
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const frameInput = pollInput(input);
    match.lastMouse = frameInput.mouse;
    if (match.screen === SCREEN_TITLE) {
      if (frameInput.click) onConfirm();
      match.crowd.time += dt;
    } else if (match.screen === SCREEN_FULLTIME) {
      if (frameInput.click) onConfirm();
      match.crowd.time += dt;
    } else if (match.screen === SCREEN_PLAY) {
      stepMatch(match, frameInput, dt);
    }
    canvas.width = VIEW.width;
    canvas.height = VIEW.height;
    drawFrame(ctx, match);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
