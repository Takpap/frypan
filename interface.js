'use strict';

const help = document.querySelector('#help');
const result = document.querySelector('#result');
const bestLabel = document.querySelector('#best');
const shareButton = document.querySelector('#share');
const shareStatus = document.querySelector('#share-status');
const bestKey = 'frypanButter.best';

document.querySelector('.howto-open').addEventListener('click', () => help.showModal());
help.addEventListener('click', event => {
  const bounds = help.getBoundingClientRect();
  if (event.target === help && (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom)) help.close();
});

let bestTime = Infinity;
try {
  const savedBest = Number(localStorage.getItem(bestKey));
  if (savedBest > 0 && Number.isFinite(savedBest)) bestTime = savedBest;
} catch {
  // The current session can still track records when storage is unavailable.
}

result.record = (time, format) => {
  const newRecord = time < bestTime;
  if (newRecord) {
    bestTime = time;
    try { localStorage.setItem(bestKey, String(bestTime)); } catch {}
  }
  bestLabel.textContent = `${newRecord ? '新纪录' : '最佳成绩'}  ${format(bestTime)}`;
  shareStatus.textContent = '';
};

result.addEventListener('cancel', event => event.preventDefault());
shareButton.addEventListener('click', async () => {
  shareButton.disabled = true;
  try {
    const { text, canvas } = result.shareContent();
    if (navigator.share) {
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      const files = blob ? [new File([blob], 'frypan-butter.png', { type: blob.type })] : [];
      try {
        await navigator.share(navigator.canShare?.({ files }) ? { text, files } : { text });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      shareStatus.textContent = '成绩已复制';
    } catch {
      shareStatus.textContent = text;
    }
  } finally {
    shareButton.disabled = false;
  }
});
