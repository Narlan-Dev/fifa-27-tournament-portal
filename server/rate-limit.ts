/** Fixed-window counter in memory: enough for one small process. */
export function createRateLimiter(limit: number, windowMs: number, now: () => number = Date.now) {
  const windows = new Map<string, { startedAt: number; count: number }>();

  return {
    /** Takes one use, unless the window is full. */
    allow(key: string) {
      const time = now();
      if (windows.size > 1000) windows.forEach((window, other) => time - window.startedAt >= windowMs && windows.delete(other));

      const current = windows.get(key);
      if (!current || time - current.startedAt >= windowMs) {
        windows.set(key, { startedAt: time, count: 1 });
        return true;
      }
      if (current.count >= limit) return false;
      current.count += 1;
      return true;
    },
    /** Gives back a use that ended up not counting. */
    release(key: string) {
      const current = windows.get(key);
      if (current && current.count > 0) current.count -= 1;
    }
  };
}
