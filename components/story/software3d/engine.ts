// Software Projects 3D engine (phase 3). SCAFFOLD by the orchestrator – the 3D engine helper owns and
// upgrades this file (camera rail, fly-through, perf). The public API below must stay the same:
//   const engine = await createEngine({ canvas, track, projects, lowPower }); … engine.dispose();
import * as THREE from 'three';
import type { StoryProject } from '@/data/story-projects';
import { SCENE_ORIGIN, DEFAULT_CAMERA_OFFSET, type FrameState, type ProjectScene } from './types';
import { sceneFactories } from './scenes';
import { LAB, clamp01, damp, disposeTree } from './shared';

export type EngineOptions = { canvas: HTMLCanvasElement; track: HTMLElement; projects: StoryProject[]; lowPower: boolean };
export type Engine = { dispose: () => void };

export async function createEngine({ canvas, track, projects, lowPower }: EngineOptions): Promise<Engine> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowPower, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(LAB, 1);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(LAB, 18, 46);
  scene.add(new THREE.HemisphereLight('#ffffff', '#9aa6b0', 1.6));
  const key = new THREE.DirectionalLight('#ffffff', 1.4); key.position.set(4, 6, 8); scene.add(key);
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);

  const textures = new Map<string, Promise<THREE.Texture>>();
  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const loadTexture = (src: string) => {
    let p = textures.get(src);
    if (!p) {
      p = new Promise<THREE.Texture>((resolve) => {
        loader.load(src, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso); resolve(t); },
          undefined, () => { const t = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1); t.needsUpdate = true; resolve(t); });
      });
      textures.set(src, p);
    }
    return p;
  };

  const scenes: (ProjectScene | null)[] = await Promise.all(projects.map(async (project, order) => {
    const factory = sceneFactories[project.slug];
    if (!factory) return null;
    const make = await factory();
    const s = await make({ THREE, project, order, accent: new THREE.Color(project.accent ?? '#ffffff'), loadTexture, lowPower, renderer });
    s.group.position.set(...SCENE_ORIGIN(order));
    scene.add(s.group);
    return s;
  }));

  // Layout cache (no layout reads inside the frame loop).
  let trackTop = 0, trackHeight = 1, vh = window.innerHeight, aspect = 1;
  const measure = () => {
    const rect = track.getBoundingClientRect();
    trackTop = rect.top + window.scrollY; trackHeight = rect.height; vh = window.innerHeight;
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || vh;
    aspect = w / h; camera.aspect = aspect; camera.fov = aspect < 0.8 ? 50 : 35; camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  measure();
  const ro = new ResizeObserver(measure); ro.observe(track); ro.observe(canvas);
  window.addEventListener('resize', measure, { passive: true });

  const pointer = { x: 0, y: 0 }, pointerTarget = { x: 0, y: 0 };
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const onPointer = (e: PointerEvent) => { pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1; pointerTarget.y = -((e.clientY / window.innerHeight) * 2 - 1); };
  if (fine) window.addEventListener('pointermove', onPointer, { passive: true });

  let visible = false;
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) loop(); }, { rootMargin: '10% 0px' });
  io.observe(track);

  const clock = new THREE.Clock();
  let frame = 0, time = 0, smoothSeg = 0;
  const camPos = new THREE.Vector3(), look = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const n = projects.length;
  const state: FrameState = { time: 0, dt: 0, local: 0, presence: 0, pointer, aspect: 1 };

  function loop() {
    if (frame || !visible) return;
    frame = requestAnimationFrame(tick);
  }
  function tick() {
    frame = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05); time += dt;
    const p = clamp01((window.scrollY - trackTop) / Math.max(1, trackHeight - vh));
    const seg = p * n; // 0…n
    smoothSeg = damp(smoothSeg, seg, 8, dt);
    pointer.x = damp(pointer.x, pointerTarget.x, 4, dt); pointer.y = damp(pointer.y, pointerTarget.y, 4, dt);

    // Camera rail: hold on each scene for the middle of its segment, fly between them at the edges.
    const s = Math.min(n - 1, Math.max(0, smoothSeg - 0.5));
    const i0 = Math.floor(s), i1 = Math.min(n - 1, i0 + 1);
    const f = s - i0, e = f * f * (3 - 2 * f);
    a.set(...SCENE_ORIGIN(i0)); b.set(...SCENE_ORIGIN(i1));
    look.lerpVectors(a, b, e);
    camPos.copy(look).add(new THREE.Vector3(...DEFAULT_CAMERA_OFFSET));
    camPos.x += pointer.x * 0.6 + Math.sin(e * Math.PI) * 3; camPos.y += pointer.y * 0.35;
    camera.position.copy(camPos); camera.lookAt(look);

    state.time = time; state.dt = dt; state.aspect = aspect;
    scenes.forEach((sc, i) => {
      if (!sc) return;
      const local = smoothSeg - i;
      const on = local > -0.6 && local < 1.6;
      sc.group.visible = on;
      if (!on) return;
      state.local = local;
      state.presence = clamp01(Math.min((local + 0.35) / 0.5, (1.35 - local) / 0.5));
      sc.update(state);
    });
    renderer.render(scene, camera);
    loop();
  }
  loop();

  return {
    dispose() {
      cancelAnimationFrame(frame); visible = false;
      io.disconnect(); ro.disconnect();
      window.removeEventListener('resize', measure); window.removeEventListener('pointermove', onPointer);
      scenes.forEach((sc) => { if (sc) { sc.dispose(); disposeTree(sc.group); } });
      textures.forEach((p) => p.then((t) => t.dispose()));
      renderer.dispose();
    },
  };
}
