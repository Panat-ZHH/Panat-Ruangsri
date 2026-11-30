// Scene 01 – WendApply: "application cockpit" (phase 3, part p3-scene-a).
// Composition (order 0 → text column on the LEFT, hero leans into the free space on the right):
//   z −8   blueprint grid (lab paper)
//   z −6   giant outlined "01", wiped in left → right, may sit behind the text column
//   z −2.6 dashboard (dark mode, demo data) on a deeper browser plane, tilted
//   z  0   landing page on the main floating browser frame
//   z ±2.4 iridescent "status card" shards orbiting the cockpit (the ONE iridescent element)
//   z  2   phone in front
// plus hairline rulers / guides / leader lines, crosshairs, mono labels and one accent dot (the logo dot).
// Everything animates only from FrameState; no per-frame allocations.
import * as THREE from 'three';
import type { SceneFactory, FrameState } from '../types';
import {
  makeDevice, makeOutlinedText, makeBlueprintGrid, makeCrosshair, makeHairlines, makeMonoLabel,
  makeIridescentMaterial, ramp, clamp01,
} from '../shared';

const FALLBACK_ACCENT = '#3b5bfc'; // the blue dot of the WendApply logo

const easeOut = (t: number) => 1 - (1 - t) * (1 - t) * (1 - t);

/** Replace the material of a makeOutlinedText plane with a left→right wipe (keeps the canvas texture). */
function wipeMaterial(mesh: THREE.Mesh, ink: THREE.Color) {
  const src = mesh.material as THREE.MeshBasicMaterial;
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { map: { value: src.map }, uReveal: { value: 0 }, uOpacity: { value: 1 }, uInk: { value: ink } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `uniform sampler2D map; uniform float uReveal; uniform float uOpacity; uniform vec3 uInk; varying vec2 vUv;
      void main(){ vec4 c = texture2D(map, vUv);
        float m = 1.0 - smoothstep(uReveal - 0.015, uReveal, vUv.x);
        float scan = (1.0 - smoothstep(0.0, 0.004, abs(vUv.x - uReveal))) * step(0.001, uReveal) * step(uReveal, 0.999) * 0.55;
        gl_FragColor = vec4(mix(c.rgb, uInk, scan), max(c.a * m, scan) * uOpacity);
        #include <colorspace_fragment>
      }`,
  });
  mesh.material = mat;
  return mat;
}

function roundedSlab(w: number, h: number, d: number, r: number, seg: number) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: seg });
  g.translate(0, 0, -d / 2);
  return g;
}

const create: SceneFactory = async (ctx) => {
  const { project, lowPower } = ctx;
  const accent = ctx.accent.r > 0.98 && ctx.accent.g > 0.98 && ctx.accent.b > 0.98 ? new THREE.Color(FALLBACK_ACCENT) : ctx.accent.clone();
  // Mirror toward the free side: order 0,2,4 → text left, hero right (+x).
  const sx = ctx.order % 2 === 0 ? 1 : -1;
  const own: { dispose: () => void }[] = [];

  const [shotTex, altTex, phoneTex] = await Promise.all([
    ctx.loadTexture(project.shot.src),
    project.alt ? ctx.loadTexture(project.alt.src) : Promise.resolve(null),
    project.phone ? ctx.loadTexture(project.phone.src) : Promise.resolve(null),
  ]);

  const group = new THREE.Group();
  const rig = new THREE.Group(); // pointer tilt
  group.add(rig);

  // ── back layers ────────────────────────────────────────────────────────────
  const grid = makeBlueprintGrid({ width: 34, height: 20, cell: 0.5 });
  grid.position.set(sx * 0.5, 0, -8);
  group.add(grid); // grid does not tilt: it is the "paper"
  const gridMat = grid.material as THREE.ShaderMaterial;

  const num = makeOutlinedText(project.index, { width: 10.5, stroke: 'rgba(233,235,238,.5)', lineWidth: 2.5, weight: 500 });
  num.position.set(-sx * 2.6, 0.5, -6);
  const numMat = wipeMaterial(num, new THREE.Color('#e9ebee'));
  own.push(numMat);
  rig.add(num);

  // ── devices ────────────────────────────────────────────────────────────────
  const main = makeDevice('browser', shotTex, { width: 6, aspect: project.shot.width / project.shot.height, lowPower });
  const mainHome = new THREE.Vector3(-sx * 0.25, -0.15, 0);
  rig.add(main);

  let dash: THREE.Group | null = null;
  const dashHome = new THREE.Vector3(sx * 2.25, 1.85, -2.6);
  if (altTex && project.alt) {
    dash = makeDevice('browser', altTex, { width: 4.1, aspect: project.alt.width / project.alt.height, lowPower, body: '#1a1f27' });
    rig.add(dash);
  }

  let phone: THREE.Group | null = null;
  const phoneHome = new THREE.Vector3(sx * 2.65, -1.3, 2.0);
  if (phoneTex && project.phone) {
    phone = makeDevice('phone', phoneTex, { width: 1.2, aspect: project.phone.width / project.phone.height, lowPower });
    rig.add(phone);
  }

  // ── accent: the logo dot ───────────────────────────────────────────────────
  const dotGeo = new THREE.SphereGeometry(0.2, lowPower ? 16 : 28, lowPower ? 12 : 20);
  const dotMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.35, metalness: 0.1, emissive: accent, emissiveIntensity: 0.25 });
  own.push(dotGeo, dotMat);
  const dot = new THREE.Mesh(dotGeo, dotMat);
  const dotHome = new THREE.Vector3(sx * 3.45, 2.2, 0.7);
  rig.add(dot);

  // ── iridescent status shards (one material, shared geometry) ───────────────
  const shardCount = lowPower ? 4 : 6;
  const shardGeo = roundedSlab(0.78, 0.46, 0.035, 0.09, lowPower ? 3 : 6);
  const shardMat = makeIridescentMaterial({ opacity: 0.92, scale: 1.6 });
  own.push(shardGeo, shardMat);
  const shards: THREE.Mesh[] = [];
  for (let i = 0; i < shardCount; i++) {
    const m = new THREE.Mesh(shardGeo, shardMat);
    m.renderOrder = 2;
    shards.push(m); rig.add(m);
  }

  // ── hairlines (one draw call, drawn on with setDrawRange) ──────────────────
  const segs: number[][] = [];
  const x0 = sx > 0 ? -3.45 : -4.2, x1 = sx > 0 ? 4.2 : 3.45;
  // bottom ruler + ticks
  segs.push([x0, -3.25, 0, x1, -3.25, 0]);
  for (let i = 0; i <= 40; i++) {
    const x = x0 + (i / 40) * (x1 - x0);
    const long = i % 5 === 0;
    segs.push([x, -3.25, 0, x, long ? -3.45 : -3.34, 0]);
  }
  // browser edge guides (like the quote guides)
  const mw = 3.1, mh = 6 / (project.shot.width / project.shot.height) / 2 + 0.12;
  segs.push([mainHome.x - mw, -3.6, 0, mainHome.x - mw, 3.6, 0]);
  segs.push([mainHome.x + mw, -3.6, 0, mainHome.x + mw, 3.6, 0]);
  segs.push([x0 - 0.6, mainHome.y + mh + 0.02, 0, x1 + 0.4, mainHome.y + mh + 0.02, 0]);
  // dimension line above the browser
  const dy = mainHome.y + mh + 0.42;
  segs.push([mainHome.x - mw, dy, 0.01, mainHome.x + mw, dy, 0.01]);
  segs.push([mainHome.x - mw, dy - 0.1, 0.01, mainHome.x - mw, dy + 0.1, 0.01]);
  segs.push([mainHome.x + mw, dy - 0.1, 0.01, mainHome.x + mw, dy + 0.1, 0.01]);
  // leader lines to labels
  segs.push([phoneHome.x, phoneHome.y - 1.42, 2.0, phoneHome.x + sx * 0.9, -2.95, 2.0]);
  segs.push([dashHome.x + sx * 1.2, dashHome.y + 1.75, -2.6, dashHome.x + sx * 1.9, dashHome.y + 2.15, -2.6]);
  const lines = makeHairlines(segs, '#e9ebee', 0.32);
  const lineCount = lines.geometry.getAttribute('position').count;
  rig.add(lines);
  const linesMat = lines.material as THREE.LineBasicMaterial;

  // ── crosshairs ─────────────────────────────────────────────────────────────
  const crossA = makeCrosshair(0.55, '#e9ebee', 0.7); crossA.position.set(mainHome.x - mw, dy, 0.02);
  const crossB = makeCrosshair(0.4, '#e9ebee', 0.55); crossB.position.set(x1, -3.25, 0.02);
  const crossC = makeCrosshair(0.7, '#e9ebee', 0.35); crossC.position.set(-sx * 4.6, -3.4, -6);
  [crossA, crossB, crossC].forEach((c) => rig.add(c));

  // ── mono labels ────────────────────────────────────────────────────────────
  type Label = { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; delay: number };
  const labels: Label[] = [];
  const addLabel = (text: string, x: number, y: number, z: number, h: number, delay: number, opts: { color?: string; background?: string } = {}) => {
    const mesh = makeMonoLabel(text, { height: h, ...opts });
    const w = (mesh.geometry as THREE.PlaneGeometry).parameters.width;
    mesh.position.set(x + w / 2, y, z); // anchor left
    rig.add(mesh);
    labels.push({ mesh, mat: mesh.material as THREE.MeshBasicMaterial, delay });
    return mesh;
  };
  addLabel(`— ${project.index} / ${project.name}`, mainHome.x - mw, dy + 0.38, 0, 0.26, 0, { color: '#07080b', background: '#e9ebee' });
  addLabel('fig. 01 — landing · wendapply.ch', mainHome.x - mw, -3.72, 0, 0.17, 0.05);
  addLabel('fig. 01b — dashboard · demo data', dashHome.x + sx * 1.95 - (sx < 0 ? 3.1 : 0), dashHome.y + 2.15, -2.6, 0.2, 0.1);
  addLabel('fig. 01c — mobile', phoneHome.x + sx * 0.95 - (sx < 0 ? 1.7 : 0), -2.98, 2.0, 0.15, 0.14);

  // ── animation ──────────────────────────────────────────────────────────────
  const tmp = { x: 0, y: 0, z: 0 };
  const layerIn = (local: number, i: number) => easeOut(ramp(local, -0.35 + i * 0.07, 0.22 + i * 0.07));
  const layerOut = (local: number, i: number) => ramp(local, 0.66 + i * 0.03, 1.12 + i * 0.03);

  function placeDevice(obj: THREE.Object3D, home: THREE.Vector3, kin: number, kout: number, depth: number, s: FrameState, baseRy: number, baseRx: number, idle: number, part: number) {
    // enter: fly in from deep z with a twist. exit: the cockpit parts like a curtain (part = −1 left / +1 right)
    // so the camera rail can fly through the gap toward the next project.
    const ko = kout;
    tmp.x = home.x + s.pointer.x * depth * 0.06 + ko * part * 7.5;
    tmp.y = home.y + s.pointer.y * depth * 0.04 + (0.5 - clamp01(s.local)) * depth * 0.25 + Math.sin(s.time * 0.7 + idle) * 0.04 + ko * (home.y > 0 ? 2.5 : -2.5);
    tmp.z = home.z - (1 - kin) * (12 + depth * 2) - ko * 2;
    obj.position.set(tmp.x, tmp.y, tmp.z);
    obj.rotation.set(baseRx + (1 - kin) * 0.5, baseRy + (1 - kin) * -sx * 0.9 + ko * part * -0.7, (1 - kin) * 0.12 * sx + ko * part * 0.1);
    obj.scale.setScalar((0.7 + 0.3 * kin) * (1 - 0.35 * ko));
  }

  return {
    group,
    update(s) {
      const { local, time } = s;
      // pointer tilt of the whole cockpit (max ±0.12 rad), grid stays as paper
      rig.rotation.y = s.pointer.x * 0.12 + (0.5 - clamp01(local)) * 0.1 * sx;
      rig.rotation.x = -s.pointer.y * 0.07;
      const fit = s.aspect < 1.25 ? 0.82 : 1;
      rig.scale.setScalar(fit);

      const vis = s.presence;
      gridMat.uniforms.uOpacity.value = 0.35 + 0.65 * vis;

      // giant number wipes in, fades on exit
      numMat.uniforms.uReveal.value = 1.04 * ramp(local, -0.3, 0.35);
      numMat.uniforms.uOpacity.value = 1 - ramp(local, 0.62, 0.98);
      num.position.z = -6 - ramp(local, 0.8, 1.35) * 3;

      placeDevice(main, mainHome, layerIn(local, 1), layerOut(local, 1), 0, s, -sx * 0.12, 0.02, 0, -sx);
      if (dash) placeDevice(dash, dashHome, layerIn(local, 0), layerOut(local, 0), -2.6, s, -sx * 0.28, 0.04, 1.3, sx);
      if (phone) placeDevice(phone, phoneHome, layerIn(local, 2.5), layerOut(local, 2.5), 2, s, -sx * 0.32, -0.05, 2.1, sx);

      const kd = layerIn(local, 3);
      dot.position.set(dotHome.x + s.pointer.x * 0.1, dotHome.y + Math.sin(time * 1.1) * 0.06 + (1 - kd) * 2, dotHome.z);
      dot.scale.setScalar(Math.max(0.001, kd * (1 - layerOut(local, 1))));

      // shards: assemble from a wide scattered cloud into a tight orbit, scatter again on exit
      const kin = layerIn(local, 1.5), kout = layerOut(local, 0);
      shardMat.uniforms.uTime.value = time;
      shardMat.uniforms.uOpacity.value = 0.92 * clamp01(kin * 1.4) * (1 - kout);
      const spread = 1 + (1 - kin) * 2.2 + kout * 1.6;
      for (let i = 0; i < shards.length; i++) {
        const m = shards[i];
        const a = (i / shards.length) * Math.PI * 2 + local * 1.5 + time * 0.07;
                const ring = i % 2 === 0 ? 1 : -1;
        const sa = Math.sin(a), ca = Math.cos(a);
        m.position.set(
          mainHome.x + 0.3 * sx + ca * 3.9 * spread,
          0.1 + ring * (sa * 2.35 + 0.15) + Math.sin(time * 0.6 + i) * 0.05,
          -0.5 + sa * 2.3 * spread - (1 - kin) * 4,
        );
        m.rotation.set(0.3 * ring * ca, -a * 0.5 + 0.3 * sx + (1 - kin) * 2.4, 0.18 * Math.cos(a * 0.7 + i));
        m.scale.setScalar(0.75 + 0.25 * kin);
      }

      // hairlines draw on, crosshairs spin in
      const kl = ramp(local, -0.2, 0.45) * (1 - ramp(local, 0.72, 1.1));
      lines.geometry.setDrawRange(0, Math.floor((lineCount * kl) / 2) * 2);
      linesMat.opacity = 0.32 * vis;
      crossA.rotation.z = (1 - kl) * Math.PI; crossA.scale.setScalar(Math.max(0.001, kl));
      crossB.rotation.z = (1 - kl) * -Math.PI; crossB.scale.setScalar(Math.max(0.001, kl));
      crossC.rotation.z = time * 0.1; crossC.scale.setScalar(Math.max(0.001, vis));

      for (let i = 0; i < labels.length; i++) {
        const l = labels[i];
        const k = ramp(local, -0.15 + l.delay, 0.3 + l.delay) * (1 - ramp(local, 0.7, 1.05));
        l.mat.opacity = k;
        l.mesh.scale.y = 0.4 + 0.6 * k;
      }
    },
    dispose() {
      own.forEach((d) => d.dispose());
    },
  };
};

export default create;
