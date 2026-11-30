// Founder & CEO chapter – the WebGL layer (plain three.js, loaded lazily by founder-canvas.tsx).
// Two logo objects in one scene:
//   Wendico   – the three rounded strokes of the purple Wendico mark (public/story/founder/wendico-logo.webp)
//               plus a lime orbit ring (the lime of the wendico.ch buttons).
//   WendApply – the slanted double bar W with its dot (public/story/founder/wendapply-logo-light.webp)
//               plus four status tiles in the colours of the WendApply pipeline (yellow, red, green, white).
// The scroll director feeds `progress` (pin travel 0→1) and `enter` (0→1 while the stage arrives).
// Around progress ≈ .5 the Wendico strokes are knocked out to the left and the WendApply mark slams in from the
// right, with a shock ring at the impact – the same moment the CSS colour field wipes from purple to blue.
// Renders only while visible and only when something moves; DPR capped (1.75, low power 1.25).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { wipeAt } from './curves';

export type FounderScene = {
  setProgress: (progress: number, enter: number) => void;
  setPointer: (x: number, y: number) => void;
  setVisible: (visible: boolean) => void;
  resize: () => void;
  dispose: () => void;
};

type Options = { canvas: HTMLCanvasElement; lowPower: boolean; onFallback: () => void };

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const backOut = (t: number) => { const c1 = 2.2; const c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const expoOut = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));


// Logo space of wendico-logo.webp (480 × 297, y down) → scene units.
const wendicoPoint = (x: number, y: number) => new THREE.Vector3((x - 250) / 92, -(y - 142) / 92, 0);

function capsuleBetween(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const length = dir.length();
  const geometry = new THREE.CapsuleGeometry(radius, length, 10, 28);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return mesh;
}

/** Parallelogram slab with bevelled edges: top edge from x0 to x0 + w at y = top, slanted by `lean` over `h`. */
function slab(x0: number, w: number, top: number, h: number, lean: number, depth: number, material: THREE.Material) {
  const s = new THREE.Shape();
  s.moveTo(x0, top);
  s.lineTo(x0 + w, top);
  s.lineTo(x0 + w + lean, top - h);
  s.lineTo(x0 + lean, top - h);
  s.closePath();
  const geometry = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 4, curveSegments: 4 });
  geometry.translate(0, 0, -depth / 2);
  return new THREE.Mesh(geometry, material);
}

export function createFounderScene({ canvas, lowPower, onFallback }: Options): FounderScene {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !lowPower, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const dprCap = lowPower ? 1.25 : 1.75;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTexture = pmrem.fromScene(room, 0.04).texture;
  scene.environment = envTexture;
  room.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.set(0, 0, 13);

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-4, 6, 8);
  scene.add(key, new THREE.HemisphereLight(0xffffff, 0x1a1030, 0.6));

  const disposables: { dispose: () => void }[] = [envTexture];
  const track = <T extends { dispose: () => void }>(item: T) => { disposables.push(item); return item; };

  // ── Wendico: three glossy purple strokes ──────────────────────────────────────────────────────────────
  const purpleLight = track(new THREE.MeshPhysicalMaterial({ color: 0xa64dff, roughness: 0.26, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.18, emissive: 0x3b0a80, emissiveIntensity: 0.35 }));
  const purpleDeep = track(new THREE.MeshPhysicalMaterial({ color: 0x5e12b4, roughness: 0.3, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.2, emissive: 0x24054d, emissiveIntensity: 0.4 }));
  const lime = track(new THREE.MeshStandardMaterial({ color: 0xd6f55b, roughness: 0.4, emissive: 0x7d9a10, emissiveIntensity: 0.35 }));

  const wendico = new THREE.Group();
  const strokeRadius = 0.34;
  const strokes = [
    capsuleBetween(wendicoPoint(60, 42), wendicoPoint(196, 238), strokeRadius, purpleLight),
    capsuleBetween(wendicoPoint(196, 238), wendicoPoint(440, 42), strokeRadius, purpleDeep),
    capsuleBetween(wendicoPoint(250, 42), wendicoPoint(386, 238), strokeRadius, purpleLight),
  ];
  strokes[1].position.z = -0.42; // the long stroke runs behind the second leg, like in the logo
  strokes.forEach((m) => { track(m.geometry); wendico.add(m); });
  const strokeHome = strokes.map((m) => ({ pos: m.position.clone(), rot: m.rotation.clone() }));
  const strokeKick = [new THREE.Vector3(-3.2, 1.6, 1.5), new THREE.Vector3(-1.4, -2.6, -2), new THREE.Vector3(-4.2, -0.6, 2.4)];

  const ring = new THREE.Mesh(track(new THREE.TorusGeometry(2.55, 0.035, 10, 120)), lime);
  ring.rotation.set(1.18, 0.22, 0);
  const ringDot = new THREE.Mesh(track(new THREE.SphereGeometry(0.13, 20, 14)), lime);
  ring.add(ringDot);
  ringDot.position.set(2.55, 0, 0);
  wendico.add(ring);
  scene.add(wendico);

  // ── WendApply: slanted double bar W + dot + status tiles ─────────────────────────────────────────────
  const cream = track(new THREE.MeshPhysicalMaterial({ color: 0xf6f2e8, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.25 }));
  const yellow = track(new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.35, emissive: 0x8a6200, emissiveIntensity: 0.25 }));
  const wendapply = new THREE.Group();
  const mark = new THREE.Group();
  const bars = [
    slab(-2.05, 0.92, 1.25, 2.5, 1.18, 0.5, cream),
    slab(-0.3, 0.92, 1.25, 2.5, 1.18, 0.5, cream),
    slab(-0.92, 0.46, 0.2, 1.45, -0.62, 0.42, cream),
  ];
  bars[2].position.set(0.1, 0, -0.05);
  bars.forEach((m) => { track(m.geometry); mark.add(m); });
  const dot = new THREE.Mesh(track(new THREE.SphereGeometry(0.5, 40, 28)), yellow);
  dot.position.set(1.95, 1.05, 0.1);
  mark.add(dot);
  wendapply.add(mark);

  const tileColours = [0xffd23f, 0xff5a4e, 0x3ecf6e, 0xf6f2e8];
  const tileGeo = track(new THREE.BoxGeometry(0.62, 0.62, 0.16));
  const tiles = tileColours.map((c, i) => {
    const mat = track(new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 }));
    const t = new THREE.Mesh(tileGeo, mat);
    // a short vertical pipeline between the text column and the screenshot
    t.position.set(-2.75 + i * 0.12, -1.0 - i * 0.78, 0.5);
    t.rotation.set(0.12, -0.3, 0.05 * (i - 1.5));
    wendapply.add(t);
    return t;
  });
  scene.add(wendapply);

  // ── Impact ring at the collision ──────────────────────────────────────────────────────────────────────
  const shockMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
  const shock = new THREE.Mesh(track(new THREE.RingGeometry(0.92, 1, 96)), shockMat);
  scene.add(shock);

  // ── State ─────────────────────────────────────────────────────────────────────────────────────────────
  let progress = 0;
  let enter = 0;
  let pointerX = 0, pointerY = 0, easedX = 0, easedY = 0;
  let visible = false;
  let frame = 0;
  let last = performance.now();
  let clock = 0;
  let baseX = 2.4, baseY = 0.35, fit = 1;
  let slowFrames = 0, sampled = 0;
  let dead = false;

  const resize = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const halfW = Math.tan(THREE.MathUtils.degToRad(15)) * camera.position.z * camera.aspect;
    fit = clamp(camera.aspect / 1.6, 0.7, 1.1);
    baseX = halfW * 0.46;
    baseY = 0.5;
  };

  const tmp = new THREE.Vector3();
  const draw = (dt: number) => {
    clock += dt;
    easedX += (pointerX - easedX) * Math.min(1, dt * 4);
    easedY += (pointerY - easedY) * Math.min(1, dt * 4);
    const t = wipeAt(progress);
    const arrive = backOut(clamp(enter * 1.4 - 0.2));

    // Wendico: arrives with a snap, floats, gets knocked out by the collision.
    const kick = expoOut(clamp((t - 0.05) / 0.6));
    wendico.visible = t < 0.98;
    wendico.position.set(baseX - kick * 1.2, baseY + Math.sin(clock * 0.9) * 0.06, 0);
    wendico.scale.setScalar(fit * Math.max(0.001, arrive) * (1 - kick * 0.25));
    wendico.rotation.set(-0.12 + easedY * 0.15, -0.35 + Math.sin(clock * 0.5) * 0.18 + easedX * 0.3, 0.04);
    strokes.forEach((m, i) => {
      tmp.copy(strokeKick[i]).multiplyScalar(kick * 2.2);
      m.position.copy(strokeHome[i].pos).add(tmp);
      m.rotation.set(strokeHome[i].rot.x + kick * (i + 1) * 1.3, strokeHome[i].rot.y + kick * 2, strokeHome[i].rot.z + kick * (i - 1) * 1.8);
    });
    ring.rotation.z = clock * 0.55;
    ring.scale.setScalar(Math.max(0.001, 1 - kick * 0.95));

    // WendApply: slams in from the right with overshoot, then hovers.
    const inT = clamp((t - 0.18) / 0.82);
    const slam = backOut(inT);
    wendapply.visible = t > 0.02;
    wendapply.position.set(baseX + 0.15 + (1 - slam) * 7.5, baseY + 0.25 + Math.sin(clock * 0.8 + 1) * 0.05, 0);
    wendapply.scale.setScalar(fit * 0.78 * Math.max(0.001, 0.4 + slam * 0.6));
    wendapply.rotation.set(-0.08 + easedY * 0.14, (1 - slam) * -2.4 - 0.28 + Math.sin(clock * 0.45) * 0.14 + easedX * 0.3, (1 - slam) * 0.5);
    const drop = backOut(clamp((t - 0.55) / 0.45));
    dot.position.y = 1.05 + (1 - drop) * 3.2;
    dot.scale.setScalar(Math.max(0.001, drop));
    tiles.forEach((tile, i) => {
      const k = backOut(clamp((t - 0.6 - i * 0.07) / 0.3));
      tile.scale.setScalar(Math.max(0.001, k));
      tile.position.y = -1.0 - i * 0.78 + Math.sin(clock * 1.3 + i * 0.9) * 0.05 * k;
    });

    // Impact: one ring that expands and fades around the middle of the wipe.
    const s = clamp((t - 0.3) / 0.5);
    shock.visible = s > 0 && s < 1;
    shock.position.set(baseX - 0.4, baseY, 1);
    shock.scale.setScalar(0.3 + expoOut(s) * 5.5);
    shockMat.opacity = (1 - s) * 0.9;

    renderer.render(scene, camera);
  };

  const loop = (now: number) => {
    frame = 0;
    if (!visible || dead) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // Watchdog: if the first ~90 visible frames are mostly slower than 30 fps, give up and fall back to 2D.
    if (sampled < 90) { sampled++; if (dt > 0.034) slowFrames++; if (sampled === 90 && slowFrames > 60) { fallback(); return; } }
    draw(dt);
    frame = requestAnimationFrame(loop);
  };

  const start = () => { if (!frame && visible && !dead) { last = performance.now(); frame = requestAnimationFrame(loop); } };
  const stop = () => { if (frame) cancelAnimationFrame(frame); frame = 0; };

  const onVisibility = () => { if (document.hidden) stop(); else start(); };
  document.addEventListener('visibilitychange', onVisibility);
  const onLost = (e: Event) => { e.preventDefault(); fallback(); };
  canvas.addEventListener('webglcontextlost', onLost);

  function fallback() { if (dead) return; stop(); onFallback(); }

  resize();
  draw(0);

  return {
    setProgress(p, e) { progress = p; enter = e; },
    setPointer(x, y) { pointerX = x; pointerY = y; },
    setVisible(v) { visible = v; if (v) start(); else stop(); },
    resize() { resize(); if (!frame) draw(0); },
    dispose() {
      dead = true;
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
