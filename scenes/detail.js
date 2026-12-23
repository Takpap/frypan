import { HUD_W, HUD_H, COL } from '../core.js';
import { pointerToHudXY, hitRect } from '../pointer-coordinates.js';

const DRAG_FULL = 140; // in HUD_W=720 coordinate space

export function createDetailScene(core, audio) {
  let active = false;
  let drag = null;
  let layout = { top: 245, bottom: 100, left: 36, right: 36 };
  let resetBtnRect = null;
  let retryBtnRect = null;

  function computeRects() {
    resetBtnRect = {
      x: HUD_W - layout.right - 132,
      y: layout.top + 8,
      w: 132,
      h: 88,
    };
    retryBtnRect = {
      x: (HUD_W - 320) / 2,
      y: HUD_H * 0.54,
      w: 320,
      h: 96,
    };
  }

  function updateSafeArea(safeArea) {
    if (!safeArea) {
      computeRects();
      return;
    }
    const vw = Math.max(1, window.innerWidth || HUD_W);
    const vh = Math.max(1, window.innerHeight || HUD_H);
    const sx = HUD_W / vw;
    const sy = HUD_H / vh;
    layout = {
      top: Math.max(240, Math.round((safeArea.top || 0) * sy) + 140),
      bottom: Math.max(80, Math.round((safeArea.bottom || 0) * sy) + 24),
      left: Math.max(32, Math.round((safeArea.left || 0) * sx) + 16),
      right: Math.max(32, Math.round((safeArea.right || 0) * sx) + 16),
    };
    computeRects();
  }

  function onPointerDown(e) {
    if (!active) return;
    if (audio) audio.unlock();
    const p = pointerToHudXY(e, core.canvas, HUD_W, HUD_H);
    const snap = core.getSnapshot();

    if (snap.showResultCard) {
      if (hitRect(p.x, p.y, retryBtnRect)) {
        if (audio) audio.playTap();
        core.reset();
      }
      return;
    }

    if (hitRect(p.x, p.y, resetBtnRect)) {
      if (audio) audio.playTap();
      drag = null;
      core.reset();
      return;
    }

    if (drag || snap.state === 'over') return;
    drag = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y };
    if (snap.state === 'ready' && audio) audio.playTap();
    core.startIfReady();
  }

  function onPointerMove(e) {
    if (!active || !drag || e.pointerId !== drag.id) return;
    const p = pointerToHudXY(e, core.canvas, HUD_W, HUD_H);
    drag.x = p.x;
    drag.y = p.y;
  }

  function onPointerUp(e) {
    if (drag && e.pointerId === drag.id) drag = null;
  }

  function mount(safeArea) {
    active = true;
    drag = null;
    updateSafeArea(safeArea);
    core.canvas.addEventListener('pointerdown', onPointerDown);
    core.canvas.addEventListener('pointermove', onPointerMove);
    core.canvas.addEventListener('pointerup', onPointerUp);
    core.canvas.addEventListener('pointercancel', onPointerUp);
  }

  function unmount() {
    active = false;
    drag = null;
    core.canvas.removeEventListener('pointerdown', onPointerDown);
    core.canvas.removeEventListener('pointermove', onPointerMove);
    core.canvas.removeEventListener('pointerup', onPointerUp);
    core.canvas.removeEventListener('pointercancel', onPointerUp);
  }

  function getTargetTilt() {
    const snap = core.getSnapshot();
    if (snap.state === 'clear' || snap.state === 'over' || !drag) return [0, 0];
    const x = (drag.x - drag.x0) / DRAG_FULL;
    const y = (drag.y - drag.y0) / DRAG_FULL;
    const m = Math.hypot(x, y);
    return m > 1 ? [x / m, y / m] : [x, y];
  }

  function drawHud(ctx) {
    const snap = core.getSnapshot();
    const topY = layout.top;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    // Timer
    ctx.fillStyle = COL.fg;
    ctx.font = '700 76px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(snap.time.toFixed(2), HUD_W / 2, topY);

    // Pan progress
    ctx.fillStyle = COL.sub;
    ctx.font = '600 30px "PingFang SC","Microsoft YaHei",sans-serif';
    const pct = Math.round(snap.progress * 100);
    ctx.fillText(`${snap.panIdx + 1}/${snap.panCount} ${snap.panName} · ${pct}%`, HUD_W / 2, topY + 86);

    // Reset pill button (sleek icon + label, >=88px hit rect)
    if (resetBtnRect && !snap.showResultCard) {
      const bx = resetBtnRect.x;
      const by = resetBtnRect.y + 12;
      const bw = resetBtnRect.w;
      const bh = 64;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 252, 247, 0.92)';
      ctx.strokeStyle = 'rgba(180, 166, 148, 0.75)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 32);
      else ctx.rect(bx, by, bw, bh);
      ctx.fill();
      ctx.stroke();

      // Draw crisp circular refresh icon
      const icx = bx + 36;
      const icy = by + bh / 2;
      const ir = 12;
      ctx.strokeStyle = '#4a4036';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(icx, icy, ir, -Math.PI * 0.65, Math.PI * 0.95);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(icx - 2, icy - ir - 5);
      ctx.lineTo(icx + 5, icy - ir + 1);
      ctx.lineTo(icx - 3, icy - ir + 5);
      ctx.stroke();

      ctx.fillStyle = '#3d342c';
      ctx.font = '600 26px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('重来', bx + 58, icy + 1);
      ctx.restore();
    }

    // Bottom drag hint when ready
    if (snap.state === 'ready') {
      const hintY = HUD_H - layout.bottom - 56;
      ctx.fillStyle = 'rgba(247, 243, 237, 0.85)';
      const pillW = 460, pillH = 56, pillX = (HUD_W - pillW) / 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(pillX, hintY, pillW, pillH, 28);
      else ctx.rect(pillX, hintY, pillW, pillH);
      ctx.fill();
      ctx.fillStyle = COL.fg;
      ctx.font = '600 26px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText('向任意方向拖动倾斜煎锅', HUD_W / 2, hintY + pillH / 2);
    }

    // Result overlay card
    if (snap.showResultCard) {
      ctx.fillStyle = 'rgba(43, 37, 32, 0.45)';
      ctx.fillRect(0, 0, HUD_W, HUD_H);

      const cardW = 540, cardH = 440;
      const cardX = (HUD_W - cardW) / 2;
      const cardY = HUD_H * 0.34;
      ctx.fillStyle = COL.panel;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(cardX, cardY, cardW, cardH, 32);
      else ctx.rect(cardX, cardY, cardW, cardH);
      ctx.fill();

      ctx.textBaseline = 'top';
      ctx.fillStyle = COL.sub;
      ctx.font = '600 30px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText('三口锅全部涂匀！', HUD_W / 2, cardY + 42);

      ctx.fillStyle = COL.fg;
      ctx.font = '700 72px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(`${snap.elapsed.toFixed(2)} 秒`, HUD_W / 2, cardY + 100);

      if (Number.isFinite(snap.bestTime)) {
        ctx.fillStyle = snap.isNewRecord ? COL.accent : COL.sub;
        ctx.font = '600 30px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.fillText(
          `${snap.isNewRecord ? '新纪录' : '最佳成绩'}  ${snap.bestTime.toFixed(2)} 秒`,
          HUD_W / 2,
          cardY + 196
        );
      }

      if (retryBtnRect) {
        ctx.fillStyle = COL.accent;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(retryBtnRect.x, retryBtnRect.y, retryBtnRect.w, retryBtnRect.h, 24);
        else ctx.rect(retryBtnRect.x, retryBtnRect.y, retryBtnRect.w, retryBtnRect.h);
        ctx.fill();

        ctx.fillStyle = COL.accentFg;
        ctx.font = '700 34px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText('再玩一次', retryBtnRect.x + retryBtnRect.w / 2, retryBtnRect.y + retryBtnRect.h / 2);
      }
    }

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
