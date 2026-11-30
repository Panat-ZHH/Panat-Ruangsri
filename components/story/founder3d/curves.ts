// Shared timing for the Founder & CEO chapter (tiny, no three.js – imported by the director and the scene).
// Pin travel 0→1: Wendico owns the first half, the hard purple→blue wipe snaps between .44 and .56,
// WendApply owns the rest.
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const expoInOut = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2);
export const WIPE_START = 0.44;
export const WIPE_LENGTH = 0.12;
export const wipeAt = (progress: number) => expoInOut(clamp01((progress - WIPE_START) / WIPE_LENGTH));
