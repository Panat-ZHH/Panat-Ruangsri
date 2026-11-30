// Wendico case – the WebGL W (plain three.js, loaded lazily by components/story/founder/wendico-director.tsx).
// The three rounded strokes of the Wendico mark (public/story/founder/wendico-logo.webp) as glossy purple
// capsules, plus a thin lime orbit (the lime of the wendico.ch buttons). Orthographic camera in stage pixels, so
// the director's pose (centre + height in px) maps 1:1 and the W can never leave the stage.
// Scroll turns the mark and briefly pulls the strokes apart between beats; it reassembles on every beat.
// Renders only while visible; DPR capped (1.75, low power 1.25); falls back to 2D on context loss / slow frames.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type Options = { canvas: HTMLCanvasElement; lowPower: boolean; onFallback: () => void };

const SPAN = 0.18; // beat length in pin travel (matches the director)
// Logo space of wendico-logo.webp (480 × 297, y down) → mark units (height ≈ 3.2 units incl. stroke radius).
const pt = (x: number, y: number) => new THREE.Vector3((x - 250) / 92, -(y - 142) / 92, 0);
const MARK_HEIGHT = 3.25;

function capsuleBetween(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, dir.length(), 10, 28), material);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return mesh;
}

export function createWendicoScene({ canvas, lowPower, onFallback }: Options) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !lowPower, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const dprCap = lowPower ? 1.25 : 1.75;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04).texture;
  scene.environment = env;
  room.dispose();
  pmrem.dispose();

  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -2000, 2000);
  camera.position.set(0, 0, 1000);
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(-4, 6, 8);
  scene.add(key, new THREE.HemisphereLight(0xffffff, 0x160828, 0.55));

  const disposables: { dispose: () => void }[] = [env];
  const track = <T extends { dispose: () => void }>(item: T) => { disposables.push(item); return item; };

  const light = track(new THREE.MeshPhysicalMaterial({ color: 0xa451ff, roughness: 0.24, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.16, emissive: 0x3b0a80, emissiveIntensity: 0.32 }));
  const deep = track(new THREE.MeshPhysicalMaterial({ color: 0x5e12b4, roughness: 0.3, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.2, emissive: 0x24054d, emissiveIntensity: 0.4 }));
  const lime = track(new THREE.MeshStandardMaterial({ color: 0xd8f566, roughness: 0.4, emissive: 0x7d9a10, emissiveIntensity: 0.4 }));

  const holder = new THREE.Group(); // positioned in stage px
  const mark = new THREE.Group(); // mark units
  holder.add(mark);
  const r = 0.34;
  const strokes = [
    capsuleBetween(pt(60, 42), pt(196, 238), r, light),
    capsuleBetween(pt(196, 238), pt(440, 42), r, deep),
    capsuleBetween(pt(250, 42), pt(386, 238), r, light),
  ];
  strokes[1].position.z = -0.42;
  strokes.forEach((m) => { track(m.geometry); mark.add(m); });
  const home = strokes.map((m) => m.position.clone());
  const drift = [new THREE.Vector3(-0.35, 0.18, 0.9), new THREE.Vector3(0, -0.22, -1.1), new THREE.Vector3(0.38, 0.12, 1.3)];

  const ring = new THREE.Mesh(track(new THREE.TorusGeometry(2.45, 0.03, 10, 140)), lime);
  const ringDot = new THREE.Mesh(track(new THREE.SphereGeometry(0.12, 20, 14)), lime);
  ring.add(ringDot);
  ringDot.position.set(2.45, 0, 0);
  const ringTilt = new THREE.Group();
  ringTilt.rotation.set(1.2, 0.2, 0);
  ringTilt.add(ring);
  mark.add(ringTilt);
  scene.add(holder);

  let w = 1, h = 1;
  let target = { cx: 0, cy: 0, h: 0, p: 0, enter: 0 };
  const cur = { cx: 0, cy: 0, h: 0, p: 0 };
  let primed = false;
  let px = 0, py = 0, ex = 0, ey = 0;
  let visible = false, dead = false, frame = 0, last = performance.now(), clock = 0;
  let sampled = 0, slow = 0;

  const resize = () => {
    w = canvas.clientWidth || 1; h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(w, h, false);
    camera.left = 0; camera.right = w; camera.top = 0; camera.bottom = -h;
    camera.updateProjectionMatrix();
  };

  const draw = (dt: number) => {
    clock += dt;
    const k = primed ? Math.min(1, dt * 7) : 1;
    primed = true;
    cur.cx += (target.cx - cur.cx) * k;
    cur.cy += (target.cy - cur.cy) * k;
    cur.h += (target.h - cur.h) * k;
    cur.p += (target.p - cur.p) * k;
    ex += (px - ex) * Math.min(1, dt * 3);
    ey += (py - ey) * Math.min(1, dt * 3);
    const p = cur.p;

    holder.position.set(cur.cx, -cur.cy, 0);
    const arrive = 0.82 + 0.18 * target.enter;
    holder.scale.setScalar(Math.max(0.001, (cur.h / MARK_HEIGHT) * arrive));
    // scroll turns the mark: a slow swing with one full turn of the orbit over the pin
    mark.rotation.set(-0.16 + Math.sin(p * Math.PI * 3) * 0.12 + ey * 0.12, -0.5 + Math.sin(p * Math.PI * 2) * 0.55 + ex * 0.25 + Math.sin(clock * 0.5) * 0.05, 0.03);
    // between beats the strokes separate slightly, on each beat they lock back into the logo
    const between = (1 - Math.cos(2 * Math.PI * (p / SPAN - 0.5))) / 2;
    const apart = p > 0.9 ? 0 : between * between;
    strokes.forEach((m, i) => m.position.copy(home[i]).addScaledVector(drift[i], apart));
    ring.rotation.z = p * Math.PI * 4 + clock * 0.25;
    renderer.render(scene, camera);
  };

  const loop = (now: number) => {
    frame = 0;
    if (!visible || dead) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (sampled < 90) { sampled++; if (dt > 0.034) slow++; if (sampled === 90 && slow > 60) { fallback(); return; } }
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

  return {
    setPose(cx: number, cy: number, height: number, p: number, enter: number) {
      target = { cx, cy, h: height, p, enter };
      if (!primed) draw(0);
    },
    setPointer(x: number, y: number) { px = x; py = y; },
    setVisible(v: boolean) { visible = v; if (v) start(); else stop(); },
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
