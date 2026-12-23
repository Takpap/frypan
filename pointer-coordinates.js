// Unified pointer coordinate mapping for Douyin interactive content
export function pointerToCanvasUV(e, canvas) {
  if (typeof e.canvasX === 'number' && typeof e.canvasY === 'number' && canvas.width > 0 && canvas.height > 0) {
    return {
      u: Math.max(0, Math.min(1, e.canvasX / canvas.width)),
      v: Math.max(0, Math.min(1, e.canvasY / canvas.height)),
    };
  }
  const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
  const w = rect && rect.width > 0 ? rect.width : (window.innerWidth || 1);
  const h = rect && rect.height > 0 ? rect.height : (window.innerHeight || 1);
  const left = rect ? rect.left : 0;
  const top = rect ? rect.top : 0;
  const cx = typeof e.clientX === 'number' ? e.clientX : 0;
  const cy = typeof e.clientY === 'number' ? e.clientY : 0;
  return {
    u: Math.max(0, Math.min(1, (cx - left) / w)),
    v: Math.max(0, Math.min(1, (cy - top) / h)),
  };
}

export function pointerToHudXY(e, canvas, hudW, hudH) {
  const { u, v } = pointerToCanvasUV(e, canvas);
  return { x: u * hudW, y: v * hudH, u, v };
}

export function hitRect(x, y, r) {
  return !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
