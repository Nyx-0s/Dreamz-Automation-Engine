import { OPTIMAL_IST_WINDOWS } from './academy.mjs';
import { publishPost } from './connectors.mjs';
import { addLog, updateDb } from './store.mjs';

let timer = null;

export function nextOptimalSlotIso(platform, dayOffset = 0) {
  const key = platform.startsWith('linkedin') ? 'linkedin' : platform;
  const slots = OPTIMAL_IST_WINDOWS[key] || ['10:00', '18:00'];
  const slot = slots[Math.floor(Math.random() * slots.length)];
  const [hh, mm] = slot.split(':').map(Number);

  // Convert IST (UTC+5:30) target into UTC timestamp reliably
  const now = new Date();
  const istNowMs = now.getTime() + 330 * 60 * 1000;
  const istNow = new Date(istNowMs);

  const targetIst = new Date(Date.UTC(
    istNow.getUTCFullYear(),
    istNow.getUTCMonth(),
    istNow.getUTCDate() + dayOffset,
    hh,
    mm,
    0,
    0
  ));
  let targetUtcMs = targetIst.getTime() - 330 * 60 * 1000;
  if (targetUtcMs <= Date.now() + 60_000) {
    targetUtcMs += 24 * 60 * 60 * 1000;
  }
  return new Date(targetUtcMs).toISOString();
}

export async function runSchedulerTick(reason = 'auto') {
  const dueItems = [];
  let settingsSnapshot = null;

  updateDb((db) => {
    settingsSnapshot = { ...db.settings };
    if (!db.settings.schedulerEnabled && reason === 'auto') return;
    const now = Date.now();
    for (const item of db.contentQueue) {
      if (item.status === 'scheduled' && item.scheduledFor && new Date(item.scheduledFor).getTime() <= now) {
        dueItems.push({ ...item });
      }
    }
  });

  if (dueItems.length === 0) return { processed: 0, results: [] };

  const results = [];
  for (const item of dueItems) {
    const res = await publishPost(item, settingsSnapshot);
    results.push({ id: item.id, platform: item.platform, ...res });
    updateDb((db) => {
      const target = db.contentQueue.find((q) => q.id === item.id);
      if (target) {
        target.status = res.ok ? 'published' : 'failed';
        target.publishedAt = res.ok ? new Date().toISOString() : null;
        target.lastResult = res.message;
        target.externalId = res.externalId || target.externalId || null;
        if (res.intentUrl) target.intentUrl = res.intentUrl;
      }
      addLog(db, res.ok ? 'info' : 'error', 'scheduler', `[${item.platform}] ${item.title}: ${res.message}`, { itemId: item.id, mode: res.mode });
    });
  }

  return { processed: results.length, results };
}

export function startScheduler() {
  if (timer) return;
  timer = setInterval(() => {
    runSchedulerTick('auto').catch((err) => {
      console.error('[scheduler] Tick error:', err.message);
    });
  }, 60_000);
  timer.unref?.();
}

export function stopScheduler() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
