// Shared capability check for every WebGL / heavy effect in the /panat story (phase 4, owned by p4-motion).
// Same rules as the Software 3D chapter: no heavy fx on ≤ 760px / coarse pointers, prefers-reduced-motion,
// Save-Data, < 4 GB device memory or without WebGL2. Client-only (returns "off" during SSR).
export type FxCapabilities = {
  /** true → you may mount a WebGL scene. */
  allow3D: boolean;
  /** true → weaker machine that still gets WebGL: fewer particles/segments, no antialias, DPR 1.25. */
  lowPower: boolean;
  /** Device pixel ratio to pass to renderer.setPixelRatio (capped at 1.75, 1.25 when lowPower). */
  dpr: number;
  reducedMotion: boolean;
  compact: boolean;
  saveData: boolean;
  /** Why allow3D is false (first failing rule), for debugging. */
  reason: '' | 'ssr' | 'reduced-motion' | 'compact' | 'save-data' | 'memory' | 'no-webgl2';
};

let webgl2Cache: boolean | null = null;
function hasWebGL2() {
  if (webgl2Cache !== null) return webgl2Cache;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    webgl2Cache = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext(); // free the probe context right away
  } catch { webgl2Cache = false; }
  return webgl2Cache;
}

export function fxCapabilities(): FxCapabilities {
  const off = (reason: FxCapabilities['reason'], extra: Partial<FxCapabilities> = {}): FxCapabilities =>
    ({ allow3D: false, lowPower: true, dpr: 1, reducedMotion: false, compact: false, saveData: false, reason, ...extra });
  if (typeof window === 'undefined') return off('ssr');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const compact = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const saveData = !!nav.connection?.saveData;
  const flags = { reducedMotion, compact, saveData };
  if (reducedMotion) return off('reduced-motion', flags);
  if (compact) return off('compact', flags);
  if (saveData) return off('save-data', flags);
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return off('memory', flags);
  if (!hasWebGL2()) return off('no-webgl2', flags);
  const lowPower = (navigator.hardwareConcurrency || 8) <= 4;
  const dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.75);
  return { allow3D: true, lowPower, dpr, ...flags, reason: '' };
}
