/**
 * Returns a promise that resolves after `ms` milliseconds.
 * Used to introduce human-like delays between message sends.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Returns a random integer between min and max (inclusive).
 */
export function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Sleeps for a base duration plus a random jitter of ±jitterMs.
 * This simulates more human-like timing.
 */
export async function sleepWithJitter(baseMs: number, jitterMs = 5000): Promise<void> {
  const jitter = randomBetween(-jitterMs, jitterMs);
  const delay = Math.max(1000, baseMs + jitter); // at least 1 second
  await sleep(delay);
}
