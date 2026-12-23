import { HUD_W, HUD_H, COL } from '../core.js';
import { pointerToHudXY } from '../pointer-coordinates.js';

export function createFeedScene(core, audio) {
  let active = false;
  let tapTiltX = 0;
  let tapTiltY = 0;
  let tapTimer = 0;
  let downPos = null;
  let layout = { top: 225, bottom: 260, left: 40, right: 40 };

  function updateSafeArea(safeArea) {
    if (!safeArea) return;
    const vw = Math.max(1, window.innerWidth || HUD_W);
    const vh = Math.max(1, window.innerHeight || HUD_H);
    const sx = HUD_W / vw;
    const sy = HUD_H / vh;
    layout = {
      top: Math.max(220, Math.round((safeArea.top || 0) * sy) + 125),
      bottom: Math.max(240, Math.round((safeArea.bottom || 0) * sy) + 24),
      left: Math.max(36, Math.round((safeArea.left || 0) * sx) + 20),
      right: Math.max(36, Math.round((safeArea.right || 0) * sx) + 20),
    };
  }

  function onPointerDown(e) {
    if (!active) return;
    if (audio) audio.unlock();
    const p = pointerToHudXY(e, core.canvas, HUD_W, HUD_H);
    downPos = { id: e.pointerId, x: p.x, y: p.y };
  }

  function onPointerUp(e) {
    if (!active || !downPos || e.pointerId !== downPos.id) return;
    const p = pointerToHudXY(e, core.canvas, HUD_W, HUD_H);
    const dist = Math.hypot(p.x - downPos.x, p.y - downPos.y);
    downPos = null;
    // Feed only accepts independent single taps
    if (dist > 36) return;

    const snap = core.getSnapshot();
    if (snap.state === 'over') {
      core.reset();
      return;
    }
    core.startIfReady();
    if (audio) audio.playTap();
    // Tilt toward tapped spot relative to pan center
    let dx = (p.x - HUD_W * 0.5) / (HUD_W * 0.32);
    let dy = (p.y - HUD_H * 0.48) / (HUD_H * 0.22);
    const m = Math.hypot(dx, dy);
    if (m < 0.15) {
      // If tapped near center, give a gentle swirl impulse
      const angle = (performance.now() * 0.004) % (Math.PI * 2);
      dx = Math.cos(angle) * 0.75;
      dy = Math.sin(angle) * 0.75;
    } else if (m > 1) {
      dx /= m;
      dy /= m;
    }
    tapTiltX = dx;
    tapTiltY = dy;
    tapTimer = 0.55;
  }

  function onPointerCancel(e) {
    if (downPos && e.pointerId === downPos.id) downPos = null;
  }

  function mount(safeArea) {
    active = true;
    downPos = null;
    updateSafeArea(safeArea);
    core.canvas.addEventListener('pointerdown', onPointerDown);
    core.canvas.addEventListener('pointerup', onPointerUp);
    core.canvas.addEventListener('pointercancel', onPointerCancel);
  }

  function unmount() {
    active = false;
    downPos = null;
    tapTimer = 0;
    tapTiltX = 0;
    tapTiltY = 0;
    core.canvas.removeEventListener('pointerdown', onPointerDown);
    core.canvas.removeEventListener('pointerup', onPointerUp);
    core.canvas.removeEventListener('pointercancel', onPointerCancel);
  }

  function getTargetTilt(dt) {
    if (tapTimer > 0) {
      tapTimer = Math.max(0, tapTimer - dt);
      const k = Math.min(1, tapTimer / 0.25);
      return [tapTiltX * k, tapTiltY * k];
    }
    return [0, 0];
  }

  function drawHud(ctx) {
    const snap = core.getSnapshot();
    const topY = layout.top;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    // Title
    ctx.fillStyle = COL.fg;
    ctx.font = '700 44px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('煎锅黄油', HUD_W / 2, topY);

    // Timer
    ctx.font = '700 72px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(snap.time.toFixed(2), HUD_W / 2, topY + 58);

    // Pan progress
    ctx.fillStyle = COL.sub;
    ctx.font = '600 30px "PingFang SC","Microsoft YaHei",sans-serif';
    const pct = Math.round(snap.progress * 100);
    ctx.fillText(`${snap.panIdx + 1}/${snap.panCount} ${snap.panName} · ${pct}%`, HUD_W / 2, topY + 142);

    // Subtle tap hint above bottom safe area
    const hintY = HUD_H - layout.bottom - 52;
    ctx.fillStyle = 'rgba(247, 243, 237, 0.85)';
    const pillW = 460, pillH = 56, pillX = (HUD_W - pillW) / 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(pillX, hintY, pillW, pillH, 28);
    else ctx.rect(pillX, hintY, pillW, pillH);
    ctx.fill();

    ctx.fillStyle = COL.fg;
    ctx.font = '600 26px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('轻点锅面倾斜煎锅，涂匀黄油', HUD_W / 2, hintY + pillH / 2);

    ctx.restore();
  }

  return {
    mount,
    unmount,
    updateSafeArea,
    getTargetTilt,
    drawHud,
  };
}
