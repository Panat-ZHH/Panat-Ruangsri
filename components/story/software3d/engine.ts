// Software Projects 3D engine (phase 3, owned by the 3D engine helper).
// Public API (unchanged):  const engine = await createEngine({ canvas, track, projects, lowPower }); … engine.dispose();
//
// What lives here:
//  • one WebGLRenderer + one THREE.Scene for all five project scenes (types.ts SCENE_ORIGIN layout)
//  • a scroll-scrubbed camera rail: slow dolly/orbit HOLD on each project for the middle of its segment, then a
//    fast eased FLY-THROUGH (forward along −z, lateral swing, slight roll, FOV punch) through a hairline portal
//  • framing by lens shift: the scene origin sits at ~62 % (order 0,2,4) / ~38 % (order 1,3) of the screen width,
//    i.e. beside the DOM text column (layout agreement), without rotating the perspective
//  • connective tissue (phase 4: dark void): sparse twinkling star field instead of the blueprint floor, ruler/rail lines, crosshair marks, hairline tunnel,
//    portals with iridescent shards and mono distance labels ('— 01 → 02')
//  • perf: DPR cap, adaptive quality (DPR 1 → 0.75 → 2D fallback), render only while visible, half-rate when idle,
//    no per-frame allocations, texture pre-upload, async shader compile, context-loss fallback, full dispose
//  • ?sw3d-debug overlay (fps, draw calls, triangles, project, local progress, DPR) + window.__sw3d stats
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { StoryProject } from '@/data/story-projects';
import { SCENE_ORIGIN, SCENE_SPACING, DEFAULT_CAMERA_OFFSET, type FrameState, type ProjectScene } from './types';
import { sceneFactories } from './scenes';
import { VOID, INK, IRIS_STOPS, clamp01, damp, disposeTree, makeMonoLabel } from './shared';

export type EngineOptions = {
  canvas: HTMLCanvasElement;
  track: HTMLElement;
  projects: StoryProject[];
  lowPower: boolean;
  /** Optional: called once when the engine gives up at runtime (context loss, too slow). The engine has already set data-sw3d="off". */
  onFallback?: (reason: 'context-lost' | 'slow') => void;
};
export type Engine = { dispose: () => void };

// ---------------------------------------------------------------------------------------------------------------
// Rail tuning
const HOLD = 0.56; // fraction of a project segment the camera holds on its scene; the rest is the fly-through (phase 5: was .64)
const FLIGHT = 1 - HOLD;
const SHIFT = 0.24; // lens shift in NDC → origin at 62 % / 38 % of the screen width
const BASE_FOV = 35;
const FLOOR_Y = -4.6;
const ENTER_SPAN = 0.35;
const SWING_X = 6.2; // lateral swing of the fly-through (world units)
const SWING_Y = 4.6; // lift of the fly-through
const PORTAL_T = 0.64; // where in the flight the camera passes the portal (in the empty gap, framing the next scene) // extra rail before/after the pinned range while the sticky stage scrolls in/out
const EXIT_SPAN = 0.2;

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type Pose = { pos: THREE.Vector3; tgt: THREE.Vector3; shift: number; fov: number; roll: number; flight: number; gap: number };
const makePose = (): Pose => ({ pos: new THREE.Vector3(), tgt: new THREE.Vector3(), shift: 0, fov: BASE_FOV, roll: 0, flight: 0, gap: -1 });

export async function createEngine({ canvas, track, projects, lowPower, onFallback }: EngineOptions): Promise<Engine> {
  const n = projects.length;
  let visible = false, disposed = false, failed = false, dirty = true;
  let frame = 0, time = 0, smoothSeg = -ENTER_SPAN, first = true, odd = false;
  let lowFx = lowPower;
  let ready = false; // set after warm-up; the loop never runs before setup has finished
  let sampleSum = 0, sampleCount = 0, sampleSkip = 20, lastStamp = 0;
  let fpsAcc = 0, fpsFrames = 0, fpsT = 0, workAcc = 0, workFrames = 0;
  const debug = typeof location !== 'undefined' && /[?&]sw3d-debug\b/.test(location.search);
  const syncGpu = debug && /[?&]sw3d-debug=gpu\b/.test(location.search); // include GPU time in the work ms (gl.finish)
  // Headless/automated browsers throttle rAF by themselves → their frame gaps say nothing about this GPU.
  const adaptive = !(navigator as Navigator & { webdriver?: boolean }).webdriver && !/[?&]sw3d-fixed\b/.test(location.search);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowPower, alpha: false, powerPreference: 'high-performance', stencil: false });
  const dprCap = lowPower ? 1.25 : 1.75;
  const DPR_LEVELS = [Math.min(window.devicePixelRatio || 1, dprCap), 1, 0.75];
  let quality = 0; // index into DPR_LEVELS
  renderer.setPixelRatio(DPR_LEVELS[0]);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(VOID, 1);

  const scene = new THREE.Scene();
  const fog = new THREE.Fog(VOID, 18, 46);
  scene.fog = fog;
  scene.add(new THREE.HemisphereLight('#ffffff', '#8f9ba5', 1.15));
  const key = new THREE.DirectionalLight('#ffffff', 1.25);
  key.position.set(5, 7, 9);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#dfe7ff', 0.55);
  rim.position.set(-6, 2, -6);
  scene.add(rim);
  // Soft studio reflections for the device bodies (one-time PMREM, same idea as the hero).
  let envTarget: THREE.WebGLRenderTarget | null = null;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    envTarget = pmrem.fromScene(room, 0.04);
    room.dispose();
    pmrem.dispose();
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.55;
  } catch { /* reflections are optional */ }

  const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 220);

  // --- textures ------------------------------------------------------------------------------------------------
  const textures = new Map<string, Promise<THREE.Texture>>();
  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const loadTexture = (src: string) => {
    let p = textures.get(src);
    if (!p) {
      p = new Promise<THREE.Texture>((resolve) => {
        loader.load(src, (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = Math.min(8, maxAniso);
          // Upload now (while the chapter is still off-screen) instead of on the first frame that shows it.
          try { renderer.initTexture(t); } catch { /* upload lazily */ }
          resolve(t);
        }, undefined, () => {
          const t = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1);
          t.needsUpdate = true;
          resolve(t);
        });
      });
      textures.set(src, p);
    }
    return p;
  };

  // --- project scenes ------------------------------------------------------------------------------------------
  const origins = projects.map((_, i) => new THREE.Vector3(...SCENE_ORIGIN(i)));
  const scenes: (ProjectScene | null)[] = await Promise.all(projects.map(async (project, order) => {
    const factory = sceneFactories[project.slug];
    if (!factory) return null;
    try {
      const make = await factory();
      const s = await make({ THREE, project, order, accent: new THREE.Color(project.accent ?? '#ffffff'), loadTexture, lowPower, renderer });
      s.group.position.copy(origins[order]);
      scene.add(s.group);
      return s;
    } catch (err) {
      console.warn(`[software 3D] scene "${project.slug}" failed`, err);
      return null;
    }
  }));

  // --- connective tissue (engine-owned) --------------------------------------------------------------------------
  const world = new THREE.Group();
  world.name = 'sw3d-rail';
  scene.add(world);
  const railStart = origins[0].z + 40;
  const railEnd = origins[n - 1].z - 40;
  const railX = (z: number) => {
    // Smooth S-curve through the scene origins' x (used for the floor rail + tunnel centre).
    const f = clamp(-z / SCENE_SPACING, 0, n - 1);
    const i = Math.min(n - 2, Math.floor(f));
    if (n < 2) return origins[0].x;
    const t = f - i;
    const e = t * t * (3 - 2 * t);
    return THREE.MathUtils.lerp(origins[i].x, origins[i + 1].x, e);
  };

  // Star field (phase 4 dark void – replaces the blueprint floor): sparse instanced points around the whole rail,
  // drifting very slowly and twinkling in the vertex shader. One draw call, no per-frame CPU work besides uTime.
  const STARS = lowPower ? 900 : 1700;
  const starGeo = new THREE.BufferGeometry();
  {
    const pos = new Float32Array(STARS * 3), seed = new Float32Array(STARS * 2), tint = new Float32Array(STARS * 3);
    let r = 9137;
    const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
    const iris = IRIS_STOPS.map((c) => new THREE.Color(c));
    const white = new THREE.Color('#e9ebf2'), tmp = new THREE.Color();
    for (let k = 0; k < STARS; k++) {
      const z = railEnd + rnd() * (railStart - railEnd);
      // keep a calm corridor around the hero boxes: push specks outward from the rail centre
      let x = (rnd() * 2 - 1) * 46, y = -10 + rnd() * 34;
      const cx = railX(z);
      if (Math.abs(x - cx) < 9 && y > -6 && y < 7 && rnd() < 0.85) x += (x < cx ? -1 : 1) * (9 + rnd() * 10);
      pos.set([x, y, z], k * 3);
      seed.set([rnd(), rnd()], k * 2);
      const tinted = rnd() < 0.12;
      tmp.copy(white);
      if (tinted) tmp.lerp(iris[Math.floor(rnd() * iris.length)], 0.75);
      tint.set([tmp.r, tmp.g, tmp.b], k * 3);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 2));
    starGeo.setAttribute('aTint', new THREE.BufferAttribute(tint, 3));
  }
  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uFlight: { value: 0 } },
    vertexShader: /* glsl */ `attribute vec2 aSeed; attribute vec3 aTint; uniform float uTime; uniform float uScale; uniform float uFlight;
      varying vec3 vTint; varying float vA;
      void main(){
        vec3 p = position;
        p.y += sin(uTime * 0.07 + aSeed.x * 40.0) * 0.35;
        p.x += cos(uTime * 0.05 + aSeed.y * 30.0) * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float depth = -mv.z;
        float size = mix(1.1, 2.6, aSeed.y * aSeed.y) * (1.0 + uFlight * 0.6);
        gl_PointSize = clamp(size * uScale * 26.0 / max(depth, 1.0), 1.0, 4.0 * uScale);
        float tw = 0.55 + 0.45 * sin(uTime * (0.6 + aSeed.x * 1.4) + aSeed.y * 60.0);
        vA = tw * smoothstep(1.5, 6.0, depth) * (1.0 - smoothstep(70.0, 110.0, depth));
        vTint = aTint;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `varying vec3 vTint; varying float vA;
      void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c);
        float a = (1.0 - smoothstep(0.18, 0.5, d)) * vA * 0.85;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vTint * a, a);
        #include <colorspace_fragment>
      }`,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.renderOrder = -10;
  stars.frustumCulled = false;
  stars.userData.dispose = () => { starGeo.dispose(); starMat.dispose(); };
  world.add(stars);

  // Floor lines: twin rail + ruler ticks + crosshair marks (one draw call).
  {
    const pts: number[] = [];
    const y = FLOOR_Y + 0.002;
    const step = 0.5;
    for (let z = railStart; z > railEnd; z -= step) {
      const x0 = railX(z), x1 = railX(z - step);
      pts.push(x0 - 0.55, y, z, x1 - 0.55, y, z - step, x0 + 0.55, y, z, x1 + 0.55, y, z - step);
    }
    for (let z = Math.floor(railStart); z > railEnd; z -= 1) {
      const x = railX(z), major = z % 5 === 0, len = major ? 0.5 : 0.22;
      pts.push(x + 0.55, y, z, x + 0.55 + len, y, z);
    }
    const cross = (cx: number, cz: number, s: number) => {
      pts.push(cx - s, y, cz, cx + s, y, cz, cx, y, cz - s, cx, y, cz + s);
      const r = s * 0.42;
      for (let k = 0; k < 16; k++) {
        const a0 = (k / 16) * Math.PI * 2, a1 = ((k + 1) / 16) * Math.PI * 2;
        pts.push(cx + Math.cos(a0) * r, y, cz + Math.sin(a0) * r, cx + Math.cos(a1) * r, y, cz + Math.sin(a1) * r);
      }
    };
    for (let z = Math.floor(railStart / 8.5) * 8.5; z > railEnd; z -= 8.5) {
      const x = railX(z);
      cross(x - 9, z, 0.55);
      cross(x + 9, z, 0.55);
    }
    origins.forEach((o) => cross(o.x, o.z, 1.1));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.16, depthWrite: false });
    const lines = new THREE.LineSegments(geo, mat);
    lines.frustumCulled = false;
    lines.renderOrder = -9;
    lines.userData.dispose = () => { geo.dispose(); mat.dispose(); };
    world.add(lines);
  }

  // Hairline tunnel: a sequence of thin gate frames along the rail (+ corner ticks). Faint on holds, present in flight.
  const tunnelMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.04, depthWrite: false });
  {
    const pts: number[] = [];
    const hw = 11.5, top = 8.5, bot = FLOOR_Y;
    const rect = (x: number, z: number) => {
      pts.push(x - hw, bot, z, x - hw, top, z, x - hw, top, z, x + hw, top, z, x + hw, top, z, x + hw, bot, z);
      for (const [cx, cy] of [[-hw, top], [hw, top]] as const) pts.push(x + cx - 0.35, cy, z, x + cx + 0.35, cy, z, x + cx, cy - 0.35, z, x + cx, cy + 0.35, z);
    };
    for (let g = 0; g < n - 1; g++) {
      for (let z = origins[g].z - 10; z > origins[g + 1].z + 16; z -= 4.5) rect(railX(z), z);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const lines = new THREE.LineSegments(geo, tunnelMat);
    lines.frustumCulled = false;
    lines.renderOrder = -8;
    lines.userData.dispose = () => { geo.dispose(); tunnelMat.dispose(); };
    world.add(lines);
  }

  // Portals between scenes: hairline rings + tick marks + iridescent shards + mono distance label.
  const portalRingGeo = (() => {
    const pts: number[] = [];
    const circle = (r: number, seg: number, dash = 0) => {
      for (let k = 0; k < seg; k++) {
        if (dash && k % dash !== 0) continue;
        const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
        pts.push(Math.cos(a0) * r, Math.sin(a0) * r, 0, Math.cos(a1) * r, Math.sin(a1) * r, 0);
      }
    };
    circle(3.4, 128);
    circle(3.62, 128, 2);
    circle(5.2, 160);
    for (let k = 0; k < 72; k++) {
      const a = (k / 72) * Math.PI * 2, l = k % 6 === 0 ? 0.42 : 0.16;
      pts.push(Math.cos(a) * 5.2, Math.sin(a) * 5.2, 0, Math.cos(a) * (5.2 - l), Math.sin(a) * (5.2 - l), 0);
    }
    for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      const cx = Math.cos(a) * 4.3, cy = Math.sin(a) * 4.3;
      pts.push(cx - 0.25, cy, 0, cx + 0.25, cy, 0, cx, cy - 0.25, 0, cx, cy + 0.25, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  })();
  const portalMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0, depthWrite: false });
  const shardGeo = new THREE.BufferGeometry();
  shardGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.5, 0, -0.09, -0.5, 0, 0.11, -0.42, 0], 3));
  shardGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0.5, 1, 0, 0, 1, 0.1], 2));
  const shardMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uColors: { value: IRIS_STOPS.map((c) => new THREE.Color(c)) } },
    vertexShader: /* glsl */ `varying vec2 vUv; varying float vSeed;
      void main(){ vUv = uv; vSeed = instanceMatrix[3].x * 0.37 + instanceMatrix[3].y * 0.61;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform float uTime; uniform float uOpacity; uniform vec3 uColors[6]; varying vec2 vUv; varying float vSeed;
      vec3 band(float t){ t = fract(t) * 6.0; int i = int(floor(t)); float f = fract(t); vec3 a = uColors[0]; vec3 b = uColors[1];
        for (int k = 0; k < 6; k++) { if (k == i) { a = uColors[k]; b = uColors[k == 5 ? 0 : k + 1]; } }
        return mix(a, b, smoothstep(0.0, 1.0, f)); }
      void main(){ vec3 col = band(vUv.y * 0.6 + vSeed + uTime * 0.05); col = mix(col, vec3(1.0), 0.15);
        gl_FragColor = vec4(col, uOpacity);
        #include <colorspace_fragment>
      }`,
  });
  const SHARDS = lowPower ? 14 : 26;
  type Portal = { group: THREE.Group; spin: THREE.Group; label: THREE.Mesh; at: number };
  const portals: Portal[] = [];
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpE = new THREE.Euler();
  for (let g = 0; g < n - 1; g++) {
    const group = new THREE.Group();
    group.visible = false;
    const ring = new THREE.LineSegments(portalRingGeo, portalMat);
    ring.renderOrder = 5;
    group.add(ring);
    const spin = new THREE.Group();
    const shards = new THREE.InstancedMesh(shardGeo, shardMat, SHARDS);
    let seed = 1234 + g * 97;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let k = 0; k < SHARDS; k++) {
      const a = (k / SHARDS) * Math.PI * 2 + rnd() * 0.3;
      const r = 2.3 + rnd() * 3.4;
      tmpP.set(Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.8, -3 + rnd() * 12);
      tmpE.set(rnd() * Math.PI, rnd() * Math.PI, a + Math.PI / 2);
      tmpQ.setFromEuler(tmpE);
      const sc = 0.35 + rnd() * 0.75;
      tmpS.set(sc, sc * (1.2 + rnd()), 1);
      tmpM.compose(tmpP, tmpQ, tmpS);
      shards.setMatrixAt(k, tmpM);
    }
    shards.instanceMatrix.needsUpdate = true;
    shards.renderOrder = 6;
    shards.frustumCulled = false;
    spin.add(shards);
    group.add(spin);
    const label = makeMonoLabel(`— ${projects[g].index} → ${projects[g + 1].index}`, { height: 0.26 });
    const mat = label.material as THREE.MeshBasicMaterial;
    mat.opacity = 0;
    label.position.set(3.65, 3.85, 0);
    label.renderOrder = 7;
    group.add(label);
    world.add(group);
    portals.push({ group, spin, label, at: g + 1 - FLIGHT / 2 + FLIGHT * PORTAL_T });
  }
  // Big station labels on the floor next to each scene ("SCN 01 / 05").
  projects.forEach((p, i) => {
    const l = makeMonoLabel(`SCN ${p.index} / ${String(n).padStart(2, '0')}`, { height: 0.34 });
    (l.material as THREE.MeshBasicMaterial).opacity = 0.42;
    l.rotation.x = -Math.PI / 2;
    l.position.set(origins[i].x + (i % 2 === 0 ? 2.4 : -2.4), FLOOR_Y + 0.01, origins[i].z + 2.6);
    world.add(l);
  });

  // --- layout cache (no layout reads inside the frame loop) --------------------------------------------------------
  let trackTop = 0, trackHeight = 1, vh = window.innerHeight, aspect = 1;
  let dist = 14, baseFov = BASE_FOV, shiftScale = 1;
  let width = 1, height = 1;
  const measure = () => {
    const rect = track.getBoundingClientRect();
    trackTop = rect.top + window.scrollY; trackHeight = rect.height; vh = window.innerHeight;
    width = canvas.clientWidth || window.innerWidth; height = canvas.clientHeight || vh;
    aspect = width / height;
    baseFov = aspect < 0.8 ? 50 : aspect < 1.1 ? 42 : BASE_FOV;
    const tanV = Math.tan(THREE.MathUtils.degToRad(baseFov / 2));
    const tanH = tanV * aspect;
    // Keep the ~10×7 hero box in frame: height-fit, and width-fit into the ~64 % free space beside the text.
    const freeFrac = aspect < 1.1 ? 0.92 : 0.64;
    dist = clamp(Math.max(DEFAULT_CAMERA_OFFSET[2] + 0.6, 4.1 / tanV, 5.0 / (tanH * freeFrac)), 12, 24);
    shiftScale = aspect < 1.1 ? 0 : 1;
    fog.near = dist + 3.5;
    fog.far = dist + 30;
    camera.aspect = aspect;
    renderer.setSize(width, height, false);
    starMat.uniforms.uScale.value = renderer.getPixelRatio();
    placePortals();
    dirty = true;
  };

  // --- rail ----------------------------------------------------------------------------------------------------
  const pa = makePose(), pb = makePose(), pose = makePose(), probe = makePose();
  function holdPose(i: number, u: number, out: Pose) {
    const o = origins[i];
    const side = i % 2 === 0 ? 1 : -1;
    const uc = clamp(u, 0, 1);
    // Phase 5 pacing: the hold keeps travelling (deeper dolly + wider orbit + lift), so no stretch of the pin reads as frozen.
    let d = dist * (1.1 - 0.17 * uc);
    if (u < 0) d += dist * 0.85 * -u; // entry approach (first scene)
    if (u > 1) d += dist * 0.8 * (u - 1); // exit pull-back (last scene; phase 5: stronger, so the last hold keeps moving)
    const yaw = side * (0.16 - 0.32 * uc) + (u < 0 ? side * 0.35 * u : 0);
    const y = DEFAULT_CAMERA_OFFSET[1] + 0.95 * (1 - uc) + (u < 0 ? -1.6 * u : 0);
    out.pos.set(o.x + Math.sin(yaw) * d, o.y + y, o.z + Math.cos(yaw) * d);
    out.tgt.set(o.x, o.y + 0.05, o.z);
    out.shift = side * SHIFT * shiftScale;
    out.fov = baseFov;
    out.roll = u < 0 ? side * 0.05 * u : 0;
    out.flight = 0;
    out.gap = -1;
  }
  function railPose(s: number, out: Pose) {
    const x = s - FLIGHT / 2;
    const i = Math.floor(x);
    const within = x - i;
    if (i < 0) { holdPose(0, x / HOLD, out); return; }
    if (i >= n - 1) { holdPose(n - 1, (x - (n - 1)) / HOLD, out); return; }
    if (within <= HOLD) { holdPose(i, within / HOLD, out); return; }
    const t = (within - HOLD) / FLIGHT;
    holdPose(i, 1, pa);
    holdPose(i + 1, 0, pb);
    const e = easeInOutCubic(t);
    const el = easeInOutCubic(clamp01(t * 1.12));
    const bell = Math.sin(Math.PI * e);
    const side = i % 2 === 0 ? 1 : -1;
    out.pos.lerpVectors(pa.pos, pb.pos, e);
    // Up-and-over diagonal pass: clear the current hero box (±5 × ±3.5) while crossing its plane.
    out.pos.x += bell * SWING_X * -side;
    out.pos.y += bell * SWING_Y;
    out.tgt.lerpVectors(pa.tgt, pb.tgt, el);
    out.tgt.x += bell * SWING_X * 0.35 * -side;
    out.tgt.y += bell * SWING_Y * 0.3;
    out.shift = THREE.MathUtils.lerp(pa.shift, pb.shift, e);
    out.fov = baseFov + 10 * bell;
    out.roll = side * 0.09 * Math.sin(Math.PI * t);
    out.flight = bell;
    out.gap = i;
  }
  const lookAhead = new THREE.Vector3();
  function placePortals() {
    for (const p of portals) {
      railPose(p.at, probe);
      p.group.position.copy(probe.pos);
      railPose(p.at + 0.02, probe);
      lookAhead.copy(probe.pos);
      railPose(p.at - 0.02, probe);
      lookAhead.sub(probe.pos).normalize().add(p.group.position);
      p.group.lookAt(lookAhead);
    }
  }

  measure();
  const ro = new ResizeObserver(measure);
  ro.observe(track); ro.observe(canvas); ro.observe(document.documentElement);
  window.addEventListener('resize', measure, { passive: true });

  // --- input ---------------------------------------------------------------------------------------------------
  const pointer = { x: 0, y: 0 }, pointerTarget = { x: 0, y: 0 };
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let lastInput = performance.now();
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerTarget.y = -((e.clientY / window.innerHeight) * 2 - 1);
    lastInput = performance.now();
    wake();
  };
  const onLeave = (e: MouseEvent) => { if (!e.relatedTarget) { pointerTarget.x = 0; pointerTarget.y = 0; wake(); } };
  if (fine) {
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('mouseout', onLeave, { passive: true });
  }
  const onScroll = () => { lastInput = performance.now(); wake(); };
  window.addEventListener('scroll', onScroll, { passive: true });

  // --- visibility / lifecycle ----------------------------------------------------------------------------------
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); }, { rootMargin: '10% 0px' });
  io.observe(track);
  const onVisibility = () => { if (!document.hidden) wake(); };
  document.addEventListener('visibilitychange', onVisibility);

  function fallback(reason: 'context-lost' | 'slow') {
    if (failed || disposed) return;
    failed = true;
    cancelAnimationFrame(frame); frame = 0;
    track.dataset.sw3d = 'off';
    console.warn(`[software 3D] falling back to 2D (${reason})`);
    onFallback?.(reason);
  }
  const onContextLost = (e: Event) => { e.preventDefault(); if (!disposed) fallback('context-lost'); };
  canvas.addEventListener('webglcontextlost', onContextLost);

  // --- debug overlay -------------------------------------------------------------------------------------------
  let debugEl: HTMLDivElement | null = null;
  const stats = { fps: 0, frameMs: 0, calls: 0, triangles: 0, lines: 0, project: '', local: 0, seg: 0, dpr: DPR_LEVELS[0], quality: 0, idle: false, workMs: 0, workMax: 0 };
  if (debug) {
    debugEl = document.createElement('div');
    debugEl.setAttribute('aria-hidden', 'true');
    debugEl.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9999;pointer-events:none;font:11px/1.45 ui-monospace,Menlo,monospace;color:#fff;background:rgba(10,12,14,.86);padding:8px 10px;white-space:pre;border-radius:2px';
    document.body.appendChild(debugEl);
    (window as unknown as { __sw3d?: typeof stats }).__sw3d = stats;
  }

  // --- warm-up: compile every program once (all groups visible) so the first fly-through never stalls ---------
  try {
    railPose(0.5, pose);
    camera.position.copy(pose.pos); camera.lookAt(pose.tgt); camera.updateProjectionMatrix();
    for (const p of portals) p.group.visible = true;
    await renderer.compileAsync(scene, camera);
  } catch { /* compile lazily */ }
  for (const p of portals) p.group.visible = false;

  // --- frame loop ----------------------------------------------------------------------------------------------
  const clock = new THREE.Clock();
  const state: FrameState = { time: 0, dt: 0, local: 0, presence: 0, pointer, aspect: 1 };
  const camTarget = new THREE.Vector3();
  // adaptive quality sampling

  function wake() {
    if (!ready || frame || !visible || disposed || failed || document.hidden) return;
    frame = requestAnimationFrame(tick);
  }

  function readSeg() {
    const y = window.scrollY;
    const span = Math.max(1, trackHeight - vh);
    if (y < trackTop) return -ENTER_SPAN * clamp01((trackTop - y) / vh); // stage sliding in from below
    if (y > trackTop + span) return n + EXIT_SPAN * clamp01((y - trackTop - span) / vh); // sliding out
    return ((y - trackTop) / span) * n;
  }

  function adapt(now: number) {
    const gap = lastStamp ? now - lastStamp : 0;
    lastStamp = now;
    if (!gap || gap > 120) return; // tab switch, long pause – not a frame-time sample
    fpsAcc += gap; fpsFrames++;
    if (sampleSkip > 0) { sampleSkip--; return; }
    if (!adaptive || quality >= DPR_LEVELS.length) return;
    sampleSum += gap; sampleCount++;
    if (sampleSum < 2000) return;
    const avg = sampleSum / sampleCount;
    sampleSum = 0; sampleCount = 0; sampleSkip = 20;
    if (avg <= 20) { quality = DPR_LEVELS.length; return; } // good enough → stop measuring
    if (quality < DPR_LEVELS.length - 1) {
      quality++;
      renderer.setPixelRatio(Math.min(DPR_LEVELS[0], DPR_LEVELS[quality]));
      renderer.setSize(width, height, false);
      starMat.uniforms.uScale.value = renderer.getPixelRatio();
      lowFx = true;
    } else if (avg > 45) {
      fallback('slow');
    } else {
      quality = DPR_LEVELS.length;
    }
  }
  function tick(now: number) {
    frame = 0;
    if (!visible || document.hidden || disposed || failed) { lastStamp = 0; return; }
    frame = requestAnimationFrame(tick);
    const t0 = debug ? performance.now() : 0;
    adapt(now);
    const dt = Math.min(clock.getDelta(), 0.05);
    time += dt;

    const seg = readSeg();
    if (first) { smoothSeg = seg; first = false; }
    smoothSeg = damp(smoothSeg, seg, 7, dt);
    if (Math.abs(seg - smoothSeg) < 1e-5) smoothSeg = seg;
    pointer.x = damp(pointer.x, pointerTarget.x, 3.5, dt);
    pointer.y = damp(pointer.y, pointerTarget.y, 3.5, dt);

    // Idle → render at half rate (scenes still animate from time, just at 30 fps). Any input resumes full rate.
    const settled = Math.abs(seg - smoothSeg) < 1e-4 && Math.abs(pointer.x - pointerTarget.x) < 1e-3 && Math.abs(pointer.y - pointerTarget.y) < 1e-3;
    const idle = settled && now - lastInput > 1500 && !dirty;
    odd = !odd;
    if (idle && odd) return;
    dirty = false;

    // Camera rail + pointer parallax.
    railPose(smoothSeg, pose);
    const calm = 1 - pose.flight * 0.6;
    camera.position.copy(pose.pos);
    camera.position.x += pointer.x * 0.55 * calm;
    camera.position.y += pointer.y * 0.32 * calm;
    camTarget.copy(pose.tgt);
    camTarget.x += pointer.x * 0.18 * calm;
    camTarget.y += pointer.y * 0.12 * calm;
    camera.lookAt(camTarget);
    if (pose.roll) camera.rotateZ(pose.roll);
    camera.fov = pose.fov;
    camera.updateProjectionMatrix();
    // lens shift: x_ndc += shift (origin at 62 % / 38 % of the width)
    camera.projectionMatrix.elements[8] = -pose.shift;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

    // Connective tissue.
    tunnelMat.opacity = 0.035 + 0.22 * pose.flight;
    starMat.uniforms.uTime.value = time;
    starMat.uniforms.uFlight.value = pose.flight;
    for (let g = 0; g < portals.length; g++) {
      const p = portals[g];
      const dpos = smoothSeg - p.at;
      const near = 1 - clamp01(Math.abs(dpos) / (FLIGHT * 0.5 + 0.12));
      p.group.visible = near > 0.001;
      if (!p.group.visible) continue;
      const k = near * near * (3 - 2 * near);
      p.spin.rotation.z = dpos * 1.4;
      p.spin.visible = !lowFx || k > 0.2;
      (p.label.material as THREE.MeshBasicMaterial).opacity = k * 0.9;
      if (g === pose.gap || pose.gap < 0) { portalMat.opacity = 0.55 * k; shardMat.uniforms.uOpacity.value = 0.9 * k; }
    }
    shardMat.uniforms.uTime.value = time;

    // Scenes.
    state.time = time; state.dt = dt; state.aspect = aspect;
    let active = 0;
    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      if (!sc) continue;
      const local = smoothSeg - i;
      const on = local > -0.5 && local < 1.5;
      sc.group.visible = on;
      if (!on) continue;
      state.local = local;
      state.presence = clamp01(Math.min((local + 0.35) / 0.5, (1.35 - local) / 0.5));
      sc.update(state);
      if (local >= 0) active = i;
    }

    renderer.render(scene, camera);

    if (debugEl) {
      if (syncGpu) renderer.getContext().finish();
      const work = performance.now() - t0;
      workAcc += work; workFrames++; stats.workMax = Math.max(stats.workMax, work);
      fpsT += dt;
      if (fpsT > 0.25) {
        stats.frameMs = fpsFrames ? fpsAcc / fpsFrames : 0;
        stats.fps = stats.frameMs ? 1000 / stats.frameMs : 0;
        fpsAcc = 0; fpsFrames = 0; fpsT = 0;
        stats.workMs = workFrames ? workAcc / workFrames : 0;
        workAcc = 0; workFrames = 0;
        stats.calls = renderer.info.render.calls;
        stats.triangles = renderer.info.render.triangles;
        stats.lines = renderer.info.render.lines;
        stats.project = projects[active]?.slug ?? '';
        stats.local = clamp(smoothSeg - active, -1, 2);
        stats.seg = smoothSeg;
        stats.dpr = renderer.getPixelRatio();
        stats.quality = quality;
        stats.idle = idle;
        debugEl.textContent =
          `sw3d  ${stats.fps.toFixed(0)} fps  (${stats.frameMs.toFixed(1)} ms)${idle ? '  idle ½' : ''}\n` +
          `work ${stats.workMs.toFixed(2)} ms${syncGpu ? ' cpu+gpu' : ' cpu'}   max ${stats.workMax.toFixed(1)}\n` +
          `calls ${stats.calls}   tris ${stats.triangles}   lines ${stats.lines}\n` +
          `${projects[active]?.index} ${stats.project}   local ${stats.local.toFixed(3)}   seg ${smoothSeg.toFixed(3)}\n` +
          `dpr ${stats.dpr}   quality ${quality}${adaptive ? '' : ' fixed'}${lowFx ? ' lowFx' : ''}   flight ${pose.flight.toFixed(2)}`;
      }
    } else {
      fpsFrames = 0; fpsAcc = 0;
    }
  }
  ready = true;
  wake();

  return {
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame); frame = 0; visible = false;
      io.disconnect(); ro.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('mouseout', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      scenes.forEach((sc) => { if (sc) { try { sc.dispose(); } catch { /* ignore */ } disposeTree(sc.group); } });
      disposeTree(world);
      portalRingGeo.dispose(); portalMat.dispose(); shardGeo.dispose(); shardMat.dispose();
      portals.forEach((p) => { const sh = p.spin.children[0] as THREE.InstancedMesh; sh.dispose(); });
      textures.forEach((p) => p.then((t) => t.dispose()));
      envTarget?.dispose();
      debugEl?.remove();
      if (debug) delete (window as unknown as { __sw3d?: unknown }).__sw3d;
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.removeEventListener('webglcontextlost', onContextLost);
    },
  };
}
