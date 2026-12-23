// Pooled offline MP3 audio manager (no runtime synthesis, no unpooled new Audio)
function createPool(src, size) {
  const slots = [];
  for (let i = 0; i < size; i++) {
    const a = new Audio(src);
    slots.push(a);
  }
  let idx = 0;
  return {
    play(volume = 0.7) {
      const a = slots[idx];
      idx = (idx + 1) % slots.length;
      try {
        a.volume = volume;
        a.currentTime = 0;
        const p = a.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_) {}
    },
    pauseAll() {
      for (const a of slots) {
        try { a.pause(); } catch (_) {}
      }
    },
  };
}

export function createAudio() {
  const tapPool = createPool('./assets/sfx_tap.mp3', 3);
  const clearPool = createPool('./assets/sfx_clear.mp3', 2);
  const sizzle = new Audio('./assets/sfx_sizzle.mp3');
  sizzle.loop = true;
  sizzle.volume = 0.0;

  let unlocked = false;
  let visible = true;
  let sizzleWanted = false;
  let sizzleVol = 0;

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    if (visible && sizzleWanted) {
      try {
        sizzle.volume = sizzleVol;
        const p = sizzle.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_) {}
    }
  }

  let lastBuzz = 0;
  function buzz(type = 'light', gap = 90) {
    if (!visible) return;
    const now = performance.now();
    if (now - lastBuzz < gap) return;
    lastBuzz = now;
    try {
      if (typeof dy !== 'undefined' && typeof dy.vibrateShort === 'function') dy.vibrateShort({ type });
    } catch (_) {}
  }

  function playTap() {
    if (!visible) return;
    unlock();
    tapPool.play(0.55);
    buzz('light', 60);
  }

  function bump(strength) {
    buzz(strength > 0.6 ? 'medium' : 'light', 140);
  }

  function playClear() {
    if (!visible) return;
    unlock();
    clearPool.play(0.75);
    buzz('heavy', 0);
    setTimeout(() => buzz('medium', 0), 160);
  }

  function setSizzle(active, intensity = 0.5) {
    sizzleWanted = !!active;
    sizzleVol = active ? Math.max(0.08, Math.min(0.42, 0.1 + intensity * 0.32)) : 0;
    if (!visible || !unlocked) return;
    try {
      if (sizzleWanted) {
        sizzle.volume = sizzleVol;
        if (sizzle.paused) {
          const p = sizzle.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } else if (!sizzle.paused) {
        sizzle.pause();
      }
    } catch (_) {}
  }

  function setVisible(v) {
    visible = !!v;
    if (!visible) {
      tapPool.pauseAll();
      clearPool.pauseAll();
      try { if (!sizzle.paused) sizzle.pause(); } catch (_) {}
    } else if (unlocked && sizzleWanted) {
      try {
        sizzle.volume = sizzleVol;
        const p = sizzle.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_) {}
    }
  }

  return {
    unlock,
    playTap,
    playClear,
    bump,
    setSizzle,
    setVisible,
  };
}
