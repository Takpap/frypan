import { createCore } from './core.js';
import { createAudio } from './audio.js';
import { createFeedScene } from './scenes/feed.js';
import { createDetailScene } from './scenes/detail.js';

const ready = dy.deferFeedReady();

const canvas = document.getElementById('cv');
const audio = createAudio();
const core = createCore(canvas, audio);
const feedScene = createFeedScene(core, audio);
const detailScene = createDetailScene(core, audio);

let currentSceneName = '';
let currentScene = null;
let visible = true;
let rafId = 0;
let lastTime = performance.now();
let feedReadyReported = false;
let currentSafeArea = null;

function switchScene(sceneName) {
  const target = sceneName === 'detail' ? 'detail' : 'feed';
  if (currentSceneName === target && currentScene) return;
  if (currentScene) currentScene.unmount();
  currentSceneName = target;
  currentScene = target === 'detail' ? detailScene : feedScene;
  currentScene.mount(currentSafeArea);
}

function renderOnce(now) {
  const dt = Math.min(Math.max(0, (now - lastTime) / 1000), 1 / 30);
  lastTime = now;
  const [gx, gy] = currentScene ? currentScene.getTargetTilt(dt) : [0, 0];
  core.step(dt, gx, gy);
  core.render(ctx => {
    if (currentScene) currentScene.drawHud(ctx);
  });
  if (!feedReadyReported) {
    feedReadyReported = true;
    ready();
  }
}

function tick(now) {
  rafId = 0;
  if (!visible) return;
  renderOnce(now);
  rafId = requestAnimationFrame(tick);
}

function startLoop() {
  if (!visible) return;
  if (rafId) return;
  lastTime = performance.now();
  renderOnce(lastTime);
  rafId = requestAnimationFrame(tick);
}

function stopLoop() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
}

function onLifecycle(state) {
  if (!state) return;
  if (state.safeArea) {
    currentSafeArea = state.safeArea;
    if (currentScene) currentScene.updateSafeArea(currentSafeArea);
  }
  if (state.scene) {
    switchScene(state.scene);
  }
  const wasVisible = visible;
  visible = state.visible !== false;
  audio.setVisible(visible);
  if (!visible) {
    stopLoop();
  } else if (!wasVisible || !rafId) {
    core.resize();
    startLoop();
  }
}

if (typeof dy !== 'undefined' && typeof dy.onLifecycleChange === 'function') {
  dy.onLifecycleChange(onLifecycle);
} else {
  switchScene('feed');
  startLoop();
}

window.addEventListener('resize', () => {
  core.resize();
  if (currentScene) currentScene.updateSafeArea(currentSafeArea);
  if (visible) renderOnce(performance.now());
});

canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  stopLoop();
});

canvas.addEventListener('webglcontextrestored', () => {
  core.resize();
  if (visible) startLoop();
});

window.addEventListener('pagehide', e => {
  if (e && e.persisted) return;
  stopLoop();
});
